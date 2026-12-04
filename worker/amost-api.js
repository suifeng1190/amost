/* ── 隨風 Skill Orbit · Cloudflare Worker 版账号与文件服务 ─────────────
   与 site/auth-client.js 的 /api/* 契约完全对齐（cookie 会话）。
   所有数据存在 KV：账号、会话、偏好、文件元数据、文件内容。
   不依赖任何本机服务。
   ------------------------------------------------------------------ */

const COOKIE = 'amost_session_v3';
const SESSION_TTL = 365 * 24 * 60 * 60;
const CODE_TTL = 300;
const CODE_COOLDOWN = 60;
const CODE_ATTEMPTS = 5;

const MAX_FILE = 8 * 1024 * 1024;
const MAX_EXPANDED = 24 * 1024 * 1024;
const MAX_ENTRIES = 512;
const MAX_PREF_BYTES = 512 * 1024;
const MAX_PREFS = 48;
const MAX_FILES = 500;
const MAX_BYTES = 128 * 1024 * 1024;

const ACCOUNT_RE = /^[\w.@+-]{3,64}$/;
const NAME_RE = /^[^<>:"/\\|?*\x00-\x1f]{1,128}$/;
const UPLOAD_ID_RE = /^[a-f0-9-]{32,36}$/i;
const PASSWORD_POLICY = '新密码至少 8 位，必须同时包含英文字母和数字，可加英文键盘符号。';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/* Cloudflare 限制 PBKDF2 迭代 ≤ 100000 ── */

/* ── 基础工具 ───────────────────────────────────────────────────── */

const json = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra}
  });

const fail = (status, message, extra = {}) => json(status, {message, ...extra});

const hex = buffer =>
  [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('');

async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

async function hmac(keyText, text) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(keyText), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, encoder.encode(text)));
}

async function pbkdf2(password, saltHex, iterations = 100000) {
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map(b => parseInt(b, 16)));
  const base = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', salt, iterations, hash: 'SHA-256'}, base, 256);
  return hex(bits);
}

const randomHex = (bytes = 16) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
const randomToken = () => randomHex(32);

function b64encode(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function b64decode(text) {
  const binary = atob(text);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return '';
}

/* ── KV 存取 ────────────────────────────────────────────────────── */

const row2user = row => (row ? {...row, tag: row.account} : null);

const getUserByTag = async (env, account) => {
  const exact=await env.DB.prepare('SELECT * FROM users WHERE account = ?').bind(account).first();if(exact)return row2user(exact);
  if(env.LEGACY_ACCOUNTS){
    const raw=await env.LEGACY_ACCOUNTS.get('acct:'+account);
    if(raw){
      const legacy=JSON.parse(raw);
      if(legacy.account===account&&/^[a-f0-9]{32}$/i.test(legacy.salt||'')&&/^[a-f0-9]{64}$/i.test(legacy.hash||'')&&(legacy.iterations||100000)===100000)
        return {...legacy,id:null,email:legacy.channel==='email'?account:'',warnings:Number(legacy.warnings)||0,created:legacy.createdAt||Date.now(),legacy:true};
    }
  }
  if(!account.includes('@'))return null;
  const rows=(await env.DB.prepare('SELECT * FROM users WHERE email = ? LIMIT 2').bind(account).all()).results||[];
  if(rows.length>1)throw Object.assign(new Error('该邮箱关联多个账号，请使用账号名登录'),{status:409});
  return row2user(rows[0]);
};

const getUserById = async (env, id) =>
  row2user(await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first());

const saveUser = async (env, user) => {
  await env.DB.prepare('UPDATE users SET warnings = ? WHERE id = ?').bind(user.warnings || 0, user.id).run();
};

async function currentUser(request, env) {
  const token = readCookie(request, COOKIE);
  if (!token || token.length > 200) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare('SELECT uid, exp FROM sessions WHERE token = ?').bind(tokenHash).first();
  if (!row) return null;
  if (row.exp < Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(tokenHash).run();
    return null;
  }
  const user = await getUserById(env, row.uid);
  return user ? {user, token} : null;
}

/* ── 限流（KV 近似计数） ───────────────────────────────────────── */

async function throttle(env, bucket, limit, seconds) {
  const now = Date.now();
  const record = await env.DB.prepare('SELECT hits, start FROM attempts WHERE bucket = ?').bind(bucket).first();
  if (record && now - record.start < seconds * 1000) {
    if (record.hits >= limit) return false;
    await env.DB.prepare('UPDATE attempts SET hits = hits + 1 WHERE bucket = ?').bind(bucket).run();
  } else {
    await env.DB.prepare('INSERT OR REPLACE INTO attempts VALUES(?,?,?)').bind(bucket, 1, now).run();
  }
  return true;
}

/* ── 邮件 ──────────────────────────────────────────────────────── */

async function sendMail(env, email, code, purpose = "register") {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return false;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {'Authorization': 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json'},
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [email],
      subject: purpose === 'reset' ? '随风 密码重置验证码' : 'TMY Skill Orbit 注册验证码',
      text: `你的${purpose === 'reset' ? '密码重置' : '注册'}验证码为 ${code}，5 分钟内有效。若非本人操作，请忽略这封邮件。`
    })
  });
  return response.ok;
}

/* ── ZIP 解析（只读，用于校验与提取 SKILL.md） ─────────────────── */

function zipEntries(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let eocd = -1;
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65558); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return null;
  const count = view.getUint16(eocd + 10, true);
  let pointer = view.getUint32(eocd + 16, true);
  const entries = [];
  for (let i = 0; i < count; i += 1) {
    if (pointer + 46 > buffer.byteLength || view.getUint32(pointer, true) !== 0x02014b50) break;
    const flags = view.getUint16(pointer + 8, true);
    const method = view.getUint16(pointer + 10, true);
    const compressed = view.getUint32(pointer + 20, true);
    const uncompressed = view.getUint32(pointer + 24, true);
    const nameLength = view.getUint16(pointer + 28, true);
    const extraLength = view.getUint16(pointer + 30, true);
    const commentLength = view.getUint16(pointer + 32, true);
    const external = view.getUint32(pointer + 38, true);
    const localOffset = view.getUint32(pointer + 42, true);
    const name = decoder.decode(bytes.subarray(pointer + 46, pointer + 46 + nameLength));
    entries.push({name, flags, method, compressed, uncompressed, external, localOffset});
    pointer += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function readZipEntry(buffer, entry) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const offset = entry.localOffset;
  if (offset + 30 > buffer.byteLength || view.getUint32(offset, true) !== 0x04034b50) {
    throw new Error('ZIP 结构损坏');
  }
  const nameLength = view.getUint16(offset + 26, true);
  const extraLength = view.getUint16(offset + 28, true);
  const start = offset + 30 + nameLength + extraLength;
  const raw = bytes.subarray(start, start + entry.compressed);
  if (entry.method === 0) return raw;
  if (entry.method !== 8) throw new Error('不支持的压缩方式');
  const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/* ── 上传审查（云端启发式，替代本机 AMSI） ──────────────────────── */

const DANGEROUS_EXT = /\.(exe|dll|scr|com|pif|bat|cmd|ps1|vbs|vbe|jse|wsf|wsh|msi|hta|cpl|jar|apk|lnk|reg)$/i;
const NESTED_EXT = /\.(zip|7z|rar|tar|gz|bz2|xz)$/i;

function magicHit(bytes) {
  const head = bytes.subarray(0, 4);
  if (head[0] === 0x4d && head[1] === 0x5a) return 'PE 可执行文件';
  if (head[0] === 0x7f && head[1] === 0x45 && head[2] === 0x4c && head[3] === 0x46) return 'ELF 可执行文件';
  const be = (head[0] << 24) | (head[1] << 16) | (head[2] << 8) | head[3];
  if ([0xfeedface, 0xcefaedfe, 0xcafebabe, 0xfeedfacf].includes(be >>> 0)) return 'Mach-O 可执行文件';
  return '';
}

function inspectText(name, bytes) {
  const text = decoder.decode(bytes);
  const notes = [];
  if (/\.json$/i.test(name)) {
    try {
      JSON.parse(text);
    } catch {
      throw new Error(`${name} 不是有效的 JSON。`);
    }
  }
  if (/\.(js|mjs|cjs)$/i.test(name)) {
    notes.push(`${name} 已完成特征检查；云端未做 JS 语法解析`);
  }
  return notes;
}

async function reviewFile(name, bytes, skill) {
  if (!bytes.length) throw Object.assign(new Error('文件为空，请重新导出。'), {status: 400});
  if (bytes.length > MAX_FILE) throw Object.assign(new Error('单个文件上限为 8 MiB。'), {status: 413});

  const hit = magicHit(bytes);
  if (hit) throw Object.assign(new Error(`检测到 ${hit}，已拦截。`), {status: 422, detected: true});
  if (DANGEROUS_EXT.test(name)) throw Object.assign(new Error('该类型文件不允许上传。'), {status: 422});

  const entries = zipEntries(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  if (!entries) {
    if (skill) throw Object.assign(new Error('技能请提供含 SKILL.md 的 ZIP。'), {status: 422});
    return {notes: inspectText(name, bytes), meta: null};
  }

  if (!entries.length || entries.length > MAX_ENTRIES) {
    throw Object.assign(new Error('ZIP 为空或条目过多，请拆成较小的包。'), {status: 422});
  }
  const total = entries.reduce((sum, e) => sum + e.uncompressed, 0);
  if (total > MAX_EXPANDED) throw Object.assign(new Error('ZIP 展开后超过 24 MiB。'), {status: 422});

  const notes = [];
  const seen = new Set();
  let manifest = null;
  for (const entry of entries) {
    const path = entry.name;
    const isDir = path.endsWith('/');
    if (path.length > 240 || path.startsWith('/') || path.includes('..') || path.includes('\\') ||
        path.includes(':') || (entry.flags & 1) || ((entry.external >>> 16) & 0xf000) === 0xa000) {
      throw Object.assign(new Error('ZIP 包含重复、加密或不安全的路径。'), {status: 422});
    }
    const lower = path.toLowerCase();
    if (seen.has(lower)) throw Object.assign(new Error('ZIP 包含重复路径。'), {status: 422});
    seen.add(lower);
    if (isDir) continue;
    if (entry.uncompressed > MAX_FILE) throw Object.assign(new Error('压缩包内的单文件超过 8 MiB。'), {status: 422});
    if (DANGEROUS_EXT.test(path)) throw Object.assign(new Error(`${path} 的类型不允许上传。`), {status: 422});
    if (NESTED_EXT.test(path)) throw Object.assign(new Error('请展开嵌套压缩包后再上传。'), {status: 422});
    if (skill && lower.endsWith('skill.md')) {
      const data = await readZipEntry(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), entry);
      if (manifest !== null || data.length > 512 * 1024) {
        throw Object.assign(new Error('每个技能包需要一份不超过 512 KiB 的 SKILL.md。'), {status: 422});
      }
      manifest = decoder.decode(data);
    }
  }

  let meta = null;
  if (skill) {
    if (!manifest) throw Object.assign(new Error('技能包缺少 SKILL.md。'), {status: 422});
    const title = /^name:\s*["']?([A-Za-z0-9_-]{1,80})["']?\s*$/m.exec(manifest);
    if (!title) throw Object.assign(new Error('SKILL.md 需要 name 字段（1–80 位字母、数字、下划线或短横线）。'), {status: 422});
    const desc = /^description:[ \t]*(.+)$/m.exec(manifest);
    meta = {
      name: title[1],
      callName: title[1],
      description: desc ? desc[1].slice(0, 500) : title[1],
      body: manifest,
      files: entries.filter(e => !e.name.endsWith('/')).length,
      categoryId: 'local',
      category: '我的新技能',
      tags: ['导入'],
      local: true,
      parts: []
    };
  }
  notes.push(`云端启发式扫描通过（${entries.length} 个条目）`);
  return {notes, meta};
}

/* ── 路由 ──────────────────────────────────────────────────────── */

function allowedOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  const list = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  return list.includes(origin) ? origin : (list.includes('*') ? origin : '');
}

function corsHeaders(origin) {
  if (!origin) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Amost-Request, X-Amost-Account, X-Upload-ID',
    'Access-Control-Expose-Headers': 'Content-Disposition',
    'Vary': 'Origin'
  };
}

function requireUser(context, request) {
  const {user} = context;
  if (!user) throw Object.assign(new Error('请登录账号。'), {status: 401});
  if (user.warnings >= 3) throw Object.assign(new Error('账号已封禁，数据已冻结。'), {status: 423});
  const expected = request.headers.get('X-Amost-Account');
  if (expected && expected !== user.id) throw Object.assign(new Error('账号已切换，请重新打开此页。'), {status: 409});
  return user;
}

/* 注册验证码 */
async function registerCode(request, env, url) {
  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') throw Object.assign(new Error('请输入账号和邮箱。'), {status: 400});
  const raw = typeof payload.account === 'string' ? payload.account.trim().toLowerCase() : '';
  if (!ACCOUNT_RE.test(raw)) throw Object.assign(new Error('请先输入 3–64 位有效账号。'), {status: 400});
  const email = String(payload.email || '').trim().toLowerCase();
  if (!/^[^@\s]{1,64}@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) || email.length > 254) {
    throw Object.assign(new Error('请输入有效的邮箱地址。'), {status: 400});
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (!(await throttle(env, 'rc:' + ip, 20, 600))) {
    throw Object.assign(new Error('操作过于频繁，请稍后重试。'), {status: 429});
  }

  const emailTag = await hmac(env.CODE_SECRET, 'email:' + email);
  const previous = await env.DB.prepare('SELECT sent_at FROM codes WHERE email_tag = ?').bind(emailTag).first();
  if (previous && Date.now() - previous.sent_at < CODE_COOLDOWN * 1000) {
    const wait = Math.ceil((previous.sent_at + CODE_COOLDOWN * 1000 - Date.now()) / 1000);
    throw Object.assign(new Error('发送过于频繁，请等待倒计时。'), {status: 429, retryAfter: wait});
  }

  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  const accountTag = await hmac(env.CODE_SECRET, 'account:' + raw);
  const digest = await hmac(env.CODE_SECRET, `code:${accountTag}:${emailTag}:${code}`);
  await env.DB.prepare('INSERT OR REPLACE INTO codes VALUES(?,?,?,?,?,?)')
    .bind(emailTag, digest, accountTag, Date.now(), Date.now() + CODE_TTL * 1000, CODE_ATTEMPTS).run();

  const delivered = await sendMail(env, email, code);
  if (!delivered) {
    await env.DB.prepare('DELETE FROM codes WHERE email_tag = ?').bind(emailTag).run();
    throw Object.assign(new Error('验证码发送失败，请稍后重试。'), {status: 503, retryAfter: CODE_COOLDOWN});
  }
  return json(200, {ok: true, retryAfter: CODE_COOLDOWN});
}

function resetIdentity(payload) {
  const email = String(payload?.email || '').trim().toLowerCase();
  const account = String(payload?.account || '').trim().toLowerCase();
  if (!/^[^@\s]{1,64}@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) || email.length > 254)
    throw Object.assign(new Error('请输入有效的绑定邮箱。'), {status: 400});
  if (account && !ACCOUNT_RE.test(account))
    throw Object.assign(new Error('请输入有效的账号，或留空后使用邮箱找回。'), {status: 400});
  return {email, account};
}

async function passwordResetCode(request, env) {
  const identity = resetIdentity(await request.json().catch(() => null));
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (!await throttle(env, 'password-reset-code:' + ip, 20, 600))
    throw Object.assign(new Error('操作过于频繁，请稍后重试。'), {status: 429});
  const requestTag = await hmac(env.CODE_SECRET, 'password-reset:' + identity.account + ':' + identity.email);
  let user;
  try { user = await getUserByTag(env, identity.account || identity.email); }
  catch (error) { if (error.status !== 409) throw error; }
  const matches = user && user.email?.toLowerCase() === identity.email && user.warnings < 3;
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  const digest = await hmac(env.CODE_SECRET, `password-reset-code:${requestTag}:${code}`);
  const now = Date.now();
  await env.DB.prepare('DELETE FROM password_resets WHERE expires < ?').bind(now - 86400000).run();
  const claimed = await env.DB.prepare(`INSERT INTO password_resets
    (request_tag,account,digest,credential_hash,sent_at,expires,remaining) VALUES(?,?,?,?,?,?,?)
    ON CONFLICT(request_tag) DO UPDATE SET account=excluded.account,digest=excluded.digest,
    credential_hash=excluded.credential_hash,sent_at=excluded.sent_at,expires=excluded.expires,remaining=excluded.remaining
    WHERE password_resets.sent_at <= ?`)
    .bind(requestTag, matches ? user.account : '', digest, matches ? user.hash : '',
      now, now + CODE_TTL * 1000, CODE_ATTEMPTS, now - CODE_COOLDOWN * 1000).run();
  if (!claimed.meta.changes)
    throw Object.assign(new Error('发送过于频繁，请稍后重试。'), {status: 429, retryAfter: CODE_COOLDOWN});
  if (matches) {
    let delivered = false;
    try { delivered = await sendMail(env, identity.email, code, 'reset'); } catch {}
    if (!delivered)
      await env.DB.prepare('UPDATE password_resets SET remaining=0 WHERE request_tag=? AND digest=?').bind(requestTag, digest).run();
  }
  return json(200, {ok: true, retryAfter: CODE_COOLDOWN,
    message: '如果邮箱与账号匹配，重置验证码将发送到该邮箱。请检查收件箱和垃圾邮件。'});
}

async function passwordReset(request, env) {
  const payload = await request.json().catch(() => null);
  const identity = resetIdentity(payload);
  const code = String(payload?.code || '');
  const password = typeof payload?.password === 'string' ? payload.password : '';
  if (!/^\d{6}$/.test(code)) throw Object.assign(new Error('请输入 6 位邮箱验证码。'), {status: 400});
  if (!/^[!-~]{8,256}$/.test(password) || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password))
    throw Object.assign(new Error(PASSWORD_POLICY), {status: 400});
  if (password !== payload.confirmPassword)
    throw Object.assign(new Error('两次输入的新密码不一致。'), {status: 400});
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (!await throttle(env, 'password-reset:' + ip, 30, 600))
    throw Object.assign(new Error('操作过于频繁，请稍后重试。'), {status: 429});
  const requestTag = await hmac(env.CODE_SECRET, 'password-reset:' + identity.account + ':' + identity.email);
  const record = await env.DB.prepare('SELECT * FROM password_resets WHERE request_tag=?').bind(requestTag).first();
  const invalid = () => Object.assign(new Error('验证码无效或已过期，请重新发送。'), {status: 400});
  if (!record || !record.account || record.expires <= Date.now() || record.remaining <= 0) throw invalid();
  const digest = await hmac(env.CODE_SECRET, `password-reset-code:${requestTag}:${code}`);
  if (digest !== record.digest) {
    await env.DB.prepare('UPDATE password_resets SET remaining=remaining-1 WHERE request_tag=? AND digest=? AND remaining>0')
      .bind(requestTag, record.digest).run();
    throw invalid();
  }
  const user = await getUserByTag(env, record.account);
  if (!user || user.hash !== record.credential_hash || user.email?.toLowerCase() !== identity.email || user.warnings >= 3)
    throw invalid();
  if (user.legacy) {
    await env.DB.prepare('INSERT OR IGNORE INTO users(id,account,email,salt,hash,warnings,created) VALUES(?,?,?,?,?,?,?)')
      .bind(randomHex(16), user.account, user.email, user.salt, user.hash, user.warnings, user.created).run();
  }
  const salt = randomHex(16);
  const hash = await pbkdf2(password, salt);
  const result = await env.DB.batch([
    env.DB.prepare(`UPDATE users SET salt=?,hash=?,credential_version=credential_version+1 WHERE account=? AND hash=? AND EXISTS
      (SELECT 1 FROM password_resets WHERE request_tag=? AND digest=? AND remaining>0 AND expires>?)`)
      .bind(salt, hash, user.account, record.credential_hash, requestTag, digest, Date.now()),
    env.DB.prepare(`UPDATE password_resets SET remaining=0 WHERE request_tag=? AND digest=? AND EXISTS
      (SELECT 1 FROM users WHERE account=? AND hash=?)`).bind(requestTag, digest, user.account, hash),
    env.DB.prepare(`DELETE FROM sessions WHERE uid IN (SELECT id FROM users WHERE account=? AND hash=?)`)
      .bind(user.account, hash)
  ]);
  if (!result[0].meta.changes) throw invalid();
  return json(200, {ok: true, message: '密码已重置，请使用新密码登录。'}, {
    'Set-Cookie': `${COOKIE}=; Domain=withwind.cn; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`
  });
}

/* 注册 / 登录 */
async function loginOrRegister(request, env, action) {
  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload !== 'object') throw Object.assign(new Error('请输入账号和密码。'), {status: 400});
  const name = typeof payload.account === 'string' ? payload.account.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  if (!ACCOUNT_RE.test(name) || !password || password.length > 256) {
    throw Object.assign(new Error('账号需要 3–64 位字母、数字或 . @ + - _，密码最长 256 位。'), {status: 400});
  }
  if (action === 'register') {
    if (!/^[!-~]{8,256}$/.test(password) || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      throw Object.assign(new Error(PASSWORD_POLICY), {status: 400});
    }
    if (payload.confirmPassword !== password) throw Object.assign(new Error('两次输入的密码不一致。'), {status: 400});
  }

  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  if (!(await throttle(env, `${action}:ip:${ip}`, action === 'register' ? 10 : 60, 600))) {
    throw Object.assign(new Error('操作过于频繁，请稍后重试。'), {status: 429});
  }
  const tag = await hmac(env.CODE_SECRET, 'account:' + name);
  if (!(await throttle(env, `${action}:tag:${tag}`, 10, 300))) {
    throw Object.assign(new Error('操作过于频繁，请稍后重试。'), {status: 429});
  }

  let user;
  if (action === 'register') {
    const email = String(payload.email || '').trim().toLowerCase();
    const code = String(payload.code || '');
    if (!/^[0-9]{6}$/.test(code)) throw Object.assign(new Error('请输入 6 位邮箱验证码。'), {status: 400});
    const emailTag = await hmac(env.CODE_SECRET, 'email:' + email);
    const record = await env.DB.prepare('SELECT digest, expires, remaining FROM codes WHERE email_tag = ?').bind(emailTag).first();
    if (!record || record.expires < Date.now() || record.remaining <= 0) {
      throw Object.assign(new Error('验证码已用完或过期，请重新发送。'), {status: 400});
    }
    const digest = await hmac(env.CODE_SECRET, `code:${tag}:${emailTag}:${code}`);
    if (digest !== record.digest) {
      await env.DB.prepare('UPDATE codes SET remaining = remaining - 1 WHERE email_tag = ?').bind(emailTag).run();
      throw Object.assign(new Error('验证码不匹配，请核对账号、邮箱和验证码。'), {status: 400});
    }
    if (await getUserByTag(env, name)) throw Object.assign(new Error('这个账号名已被使用。'), {status: 409});
    const salt = randomHex(16);
    user = {
      id: randomHex(16),
      tag,
      account: name,
      email,
      salt,
      hash: await pbkdf2(password, salt),
      warnings: 0,
      created: Date.now()
    };
    try {
      await env.DB.prepare('INSERT INTO users(id,account,email,salt,hash,warnings,created) VALUES(?,?,?,?,?,?,?)')
        .bind(user.id, user.account, user.email, user.salt, user.hash, 0, user.created).run();
    } catch {
      throw Object.assign(new Error('这个账号名已被使用。'), {status: 409});
    }
    await env.DB.prepare('UPDATE codes SET remaining = 0 WHERE email_tag = ?').bind(emailTag).run();
  } else {
    const record = await getUserByTag(env, name);
    const salt = record ? record.salt : '00'.repeat(16);
    const expected = record ? record.hash : '00'.repeat(32);
    const actual = await pbkdf2(password, salt);
    if (!record || actual !== expected) throw Object.assign(new Error('账号或密码有误。'), {status: 401});
    if (record.warnings >= 3) throw Object.assign(new Error('账号已封禁，数据已冻结。'), {status: 423});
    user = record;
    // Promote only after a verified password; never replace an existing credential.
    if(record.legacy){
      await env.DB.prepare('INSERT OR IGNORE INTO users(id,account,email,salt,hash,warnings,created) VALUES(?,?,?,?,?,?,?)')
        .bind(randomHex(16),record.account,record.email,record.salt,record.hash,record.warnings,record.created).run();
      user=row2user(await env.DB.prepare('SELECT * FROM users WHERE account = ?').bind(record.account).first());
      if(!user||await pbkdf2(password,user.salt)!==user.hash)throw Object.assign(new Error('账号记录已更新，请重新登录。'),{status:409});
    }
  }

  const token = randomToken();
  const tokenHash = await sha256(token);
  await env.DB.prepare('DELETE FROM sessions WHERE exp < ?').bind(Date.now()).run();
  const issued = await env.DB.prepare('INSERT INTO sessions(token,uid,exp) SELECT ?,id,? FROM users WHERE id=? AND hash=? AND COALESCE(warnings,0)<3')
    .bind(tokenHash, Date.now() + SESSION_TTL * 1000, user.id, user.hash).run();
  if (!issued.meta.changes) throw Object.assign(new Error('账号凭据已更新，请重新登录。'), {status: 409});
  await env.SESSIONS.put('sess:'+token,JSON.stringify({account:user.account,at:Date.now(),exp:Date.now()+SESSION_TTL*1000,credentialVersion:Number(user.credential_version)||0}),{expirationTtl:SESSION_TTL});
  return json(200, {ok: true}, {
    'Set-Cookie': `${COOKIE}=${token}; Domain=withwind.cn; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL}`
  });
}

/* 偏好 */
async function savePref(request, env, context, key) {
  if (!/^[\w.-]{1,64}$/.test(key)) throw Object.assign(new Error('设置过大或名称有误。'), {status: 400});
  const raw = await request.text();
  if (raw.length > MAX_PREF_BYTES) throw Object.assign(new Error('设置过大或名称有误。'), {status: 400});
  try {
    JSON.parse(raw);
  } catch {
    throw Object.assign(new Error('设置不是有效 JSON。'), {status: 400});
  }
  const user = requireUser(context, request);
  const exists = await env.DB.prepare('SELECT 1 AS ok FROM prefs WHERE uid = ? AND key = ?').bind(user.id, key).first();
  if (!exists) {
    const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM prefs WHERE uid = ?').bind(user.id).first();
    if ((count.n || 0) >= MAX_PREFS) throw Object.assign(new Error('沙盒设置已满。'), {status: 413});
  }
  await env.DB.prepare('INSERT OR REPLACE INTO prefs VALUES(?,?,?)').bind(user.id, key, raw).run();
  return json(200, {ok: true});
}

/* 上传 */
async function upload(request, env, context, url) {
  const user = requireUser(context, request);
  const nonce = request.headers.get('X-Upload-ID') || '';
  const name = url.searchParams.get('name') || '';
  const skill = url.searchParams.get('kind') === 'skill';
  if (!UPLOAD_ID_RE.test(nonce) || !NAME_RE.test(name)) {
    throw Object.assign(new Error('文件名或上传编号有误。'), {status: 400});
  }
  const cacheKey = `ac:${user.id}:${nonce}`;
  const cached = JSON.parse(await env.DATA.get(cacheKey) || 'null');
  if (cached) return json(cached.status, cached.body);

  if (!(await throttle(env, 'up:' + user.id, 60, 600))) {
    throw Object.assign(new Error('操作过于频繁，请稍后重试。'), {status: 429});
  }

  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > MAX_FILE) throw Object.assign(new Error('单个文件上限为 8 MiB。'), {status: 413});
  const bytes = new Uint8Array(buffer);

  let reviewed;
  try {
    reviewed = await reviewFile(name, bytes, skill);
  } catch (error) {
    if (error.detected) {
      const warnings = (user.warnings || 0) + 1;
      user.warnings = warnings;
      await saveUser(env, user);
      const banned = warnings >= 3;
      const body = {message: `扫描命中风险内容，已拦截。第 ${warnings} 次警告。${banned ? '账号已封禁，数据已冻结。' : ''}`, warnings};
      await env.DATA.put(cacheKey, JSON.stringify({status: banned ? 423 : 422, body}), {expirationTtl: 600});
      return json(banned ? 423 : 422, body);
    }
    throw Object.assign(new Error(error.message), {status: error.status || 422});
  }

  const stats = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(size),0) AS bytes FROM files WHERE uid = ?').bind(user.id).first();
  if ((stats.n || 0) >= MAX_FILES || (stats.bytes || 0) + bytes.length > MAX_BYTES) {
    throw Object.assign(new Error('已达到个人文件额度。'), {status: 413});
  }

  const id = randomHex(16);
  const meta = reviewed.meta ? {...reviewed.meta, id, bytes: bytes.length, owner: user.id} : null;
  await env.DB.prepare('INSERT INTO files(id,uid,name,meta,notes,size,at) VALUES(?,?,?,?,?,?,?)')
    .bind(id, user.id, name, meta ? JSON.stringify(meta) : null, JSON.stringify(reviewed.notes), bytes.length, Date.now()).run();
  await env.DATA.put(`d:${user.id}:${id}`, b64encode(bytes));

  const body = {id, filename: name, skill: meta, notes: reviewed.notes};
  await env.DATA.put(cacheKey, JSON.stringify({status: 201, body}), {expirationTtl: 600});
  return json(201, body);
}

/* ── 主入口 ───────────────────────────────────────────────────── */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const origin = allowedOrigin(request, env);

    if (!path.startsWith('/api/')) return new Response('Not found', {status: 404});

    if (request.method === 'OPTIONS') {
      if (!origin) return new Response('', {status: 403});
      return new Response('', {status: 204, headers: corsHeaders(origin)});
    }

    try {
      if (path === '/api/health') {
        return json(200, {
          ok: true,
          service: 'amost-api',
          providers: {email: Boolean(env.RESEND_API_KEY && env.MAIL_FROM), sms: false, google: false, apple: false}
        }, corsHeaders(origin));
      }

      if (request.method !== 'GET' && request.headers.get('X-Amost-Request') !== '1') {
        return json(403, {message: '请求被拒绝。'}, corsHeaders(origin));
      }
      if (!origin) {
        return json(403, {message: '来源不被允许。'}, {});
      }

      const context = {user: null};
      const session = await currentUser(request, env);
      if (session) context.user = session.user;

      let response;
      if (path === '/api/password-reset-code' && request.method === 'POST') {
        response = await passwordResetCode(request, env);
      } else if (path === '/api/password-reset' && request.method === 'POST') {
        response = await passwordReset(request, env);
      } else if (path === '/api/register-code' && request.method === 'POST') {
        response = await registerCode(request, env, url);
      } else if ((path === '/api/login' || path === '/api/register') && request.method === 'POST') {
        response = await loginOrRegister(request, env, path.slice(5));
      } else if (path === '/api/logout' && request.method === 'POST') {
        const token = readCookie(request, COOKIE)||(request.headers.get('Authorization')||'').replace(/^Bearer\s+/i,'');
        if (token) {await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await sha256(token)).run();await env.SESSIONS.delete('sess:'+token);}
        response = json(200, {ok: true}, {'Set-Cookie': `${COOKIE}=; Domain=withwind.cn; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`});
      } else if (path === '/api/me' && request.method === 'GET') {
        const user = requireUser(context, request);
        const rows = await env.DB.prepare('SELECT key, value FROM prefs WHERE uid = ?').bind(user.id).all();
        const prefs = {};
        for (const row of rows.results || []) {
          try {
            prefs[row.key] = JSON.parse(row.value);
          } catch { /* 跳过损坏项 */ }
        }
        response = json(200, {account: user.account, accountId: user.id, method: 'password', warnings: user.warnings || 0, prefs});
      } else if (path === '/api/status' && request.method === 'GET') {
        const user = requireUser(context, request);
        response = json(200, {accountId: user.id, warnings: user.warnings || 0});
      } else if (path.startsWith('/api/pref/') && request.method === 'POST') {
        response = await savePref(request, env, context, decodeURIComponent(path.slice('/api/pref/'.length)));
      } else if (path === '/api/files' && request.method === 'GET') {
        const user = requireUser(context, request);
        const rows = await env.DB.prepare('SELECT id, name, meta, notes FROM files WHERE uid = ? ORDER BY at DESC').bind(user.id).all();
        const files = (rows.results || []).map(row => ({
          id: row.id,
          filename: row.name,
          skill: row.meta ? JSON.parse(row.meta) : null,
          notes: row.notes ? JSON.parse(row.notes) : []
        }));
        response = json(200, {files});
      } else if (path === '/api/upload' && request.method === 'POST') {
        response = await upload(request, env, context, url);
      } else if (path.startsWith('/api/file/') && request.method === 'GET') {
        const user = requireUser(context, request);
        const id = decodeURIComponent(path.slice('/api/file/'.length));
        const record = await env.DB.prepare('SELECT name FROM files WHERE id = ? AND uid = ?').bind(id, user.id).first();
        const stored = await env.DATA.get(`d:${user.id}:${id}`);
        if (!record || stored == null) throw Object.assign(new Error('资源不存在或暂不可用'), {status: 404});
        response = new Response(b64decode(stored), {
          status: 200,
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(record.name)}`,
            'Cache-Control': 'no-store'
          }
        });
      } else {
        response = json(404, {message: '资源不存在或暂不可用'});
      }

      const headers = new Headers(response.headers);
      for (const [key, value] of Object.entries(corsHeaders(origin))) headers.set(key, value);
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Referrer-Policy', 'same-origin');
      return new Response(response.body, {status: response.status, headers});
    } catch (error) {
      const status = error.status || 500;
      const body = {message: error.status ? error.message : '服务暂时不可用，请稍后重试。'};
      if (!error.status && env.DEBUG === '1') body.detail = String(error && (error.stack || error.message)).slice(0, 300);
      if (error.retryAfter) body.retryAfter = error.retryAfter;
      return json(status, body, corsHeaders(origin));
    }
  }
};

