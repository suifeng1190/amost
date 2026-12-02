/* ── 隨風 Skill Orbit · 认证服务（Cloudflare Worker，零依赖） ──────────────
   一个文件提供：邮箱/手机验证码、密码登录、Google 登录、Apple 登录、会话校验。
   存储用 KV，密钥全部走环境变量，浏览器永远看不到。

   环境变量（Settings → Variables and Secrets）：
     ALLOWED_ORIGINS   逗号分隔，默认含 github.io 与本机预览
     RESEND_API_KEY    Resend 发信密钥（邮箱验证码）
     MAIL_FROM         例如 "隨風 Orbit <no-reply@yourdomain.com>"
     TWILIO_SID / TWILIO_TOKEN / TWILIO_FROM   手机短信（可选）
     GOOGLE_CLIENT_ID  Google OAuth Web Client ID
     APPLE_CLIENT_ID   Apple Services ID（可选）
     DEV_ECHO          "1" 时把验证码回显在响应里（仅本地调试，勿开）

   KV 绑定：CODES（验证码与限流）、SESSIONS（会话）
   ------------------------------------------------------------------ */

const SESSION_TTL = 60 * 60 * 24 * 90;
const CODE_TTL = 60 * 5;
const MAX_TRIES = 5;
const DEFAULT_ORIGINS = 'https://suifeng1190.github.io,http://localhost:8123,http://127.0.0.1:8123';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const cors = corsHeaders(origin, env);
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});

    try {
      if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/api/health')) {
        return json(health(env), 200, cors);
      }
      if (url.pathname === '/api/me') return await me(request, env, cors);
      if (request.method !== 'POST') return json({error: 'method_not_allowed'}, 405, cors);

      const body = await readJson(request);
      const route = `${url.pathname}`;

      if (route === '/api/code/send') return await sendCode(body, request, env, cors);
      if (route === '/api/code/verify') return await verifyCode(body, request, env, cors);
      if (route === '/api/password/login') return await passwordLogin(body, env, cors);
      if (route === '/api/password/reset') return await resetPassword(body, env, cors);
      if (route === '/api/google') return await oauthLogin(body, env, cors, 'google');
      if (route === '/api/apple') return await oauthLogin(body, env, cors, 'apple');
      if (route === '/api/logout') return await logout(request, env, cors);

      return json({error: 'not_found'}, 404, cors);
    } catch (error) {
      const status = error.status || 500;
      return json({error: error.code || 'server_error', message: error.message || '服务暂时不可用'}, status, cors);
    }
  }
};

/* ── 响应与 CORS ─────────────────────────────────────────── */

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra}
  });
}

function corsHeaders(origin, env) {
  const allowed = String(env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
  const headers = {
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-max-age': '86400',
    vary: 'origin'
  };
  if (origin && allowed.some(item => item === origin || item === '*')) {
    headers['access-control-allow-origin'] = origin;
  }
  return headers;
}

function fail(code, message, status = 400) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  throw error;
}

async function readJson(request) {
  try {
    const raw = await request.text();
    return raw ? JSON.parse(raw) : {};
  } catch {
    fail('bad_json', '请求格式不正确', 400);
  }
}

function health(env) {
  return {
    ok: true,
    service: 'orbit-auth',
    providers: {
      email: Boolean(env.RESEND_API_KEY && env.MAIL_FROM),
      sms: Boolean(env.TWILIO_SID && env.TWILIO_TOKEN && env.TWILIO_FROM),
      google: Boolean(env.GOOGLE_CLIENT_ID),
      apple: Boolean(env.APPLE_CLIENT_ID)
    }
  };
}

/* ── 基础工具 ─────────────────────────────────────────────── */

function normalizeAccount(channel, value) {
  const account = String(value || '').trim();
  if (channel === 'phone') {
    const digits = account.replace(/[^\d]/g, '').replace(/^86(?=\d{11}$)/, '');
    if (!/^1[3-9]\d{9}$/.test(digits)) fail('bad_account', '手机号格式不正确');
    return digits;
  }
  const email = account.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) fail('bad_account', '邮箱格式不正确');
  return email;
}

function maskAccount(channel, account) {
  if (channel === 'phone') return `${account.slice(0, 3)}****${account.slice(-4)}`;
  const [name, domain] = account.split('@');
  const head = name.slice(0, 2);
  return `${head}${'*'.repeat(Math.max(name.length - 2, 1))}@${domain}`;
}

function randomCode() {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return String(100000 + (buffer[0] % 900000));
}

function randomToken() {
  const buffer = new Uint8Array(32);
  crypto.getRandomValues(buffer);
  return [...buffer].map(b => b.toString(16).padStart(2, '0')).join('');
}

function encoder() {
  return new TextEncoder();
}

function toHex(bytes) {
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function sha256(text) {
  const digest = await crypto.subtle.digest('SHA-256', encoder().encode(text));
  return toHex(digest);
}

const PASSWORD_ITERATIONS = 100000;
async function hashPassword(password, saltHex, iterations = PASSWORD_ITERATIONS) {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', encoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', salt, iterations, hash: 'SHA-256'}, key, 256);
  return {salt: toHex(salt), hash: toHex(bits), iterations};
}

function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < 8) return '密码至少 8 位';
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return '密码需要同时包含字母和数字';
  return '';
}

function sameHash(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* ── 限流 ─────────────────────────────────────────────────── */

async function bump(env, key, ttl) {
  const current = Number((await env.CODES.get(key)) || 0);
  await env.CODES.put(key, String(current + 1), {expirationTtl: ttl});
  return current + 1;
}

async function limit(env, account, ip) {
  const minute = await env.CODES.get(`rl:min:${account}`);
  if (minute) fail('too_frequent', '发送太频繁，请 60 秒后再试', 429);
  const hourly = Number((await env.CODES.get(`rl:hour:${account}`)) || 0);
  if (hourly >= 5) fail('too_many', '这个账号今天收到的验证码有点多了，请稍后再试', 429);
  const fromIp = Number((await env.CODES.get(`rl:ip:${ip}`)) || 0);
  if (fromIp >= 25) fail('too_many_ip', '当前网络请求过多，请稍后再试', 429);
  await env.CODES.put(`rl:min:${account}`, '1', {expirationTtl: 60});
  await bump(env, `rl:hour:${account}`, 3600);
  await bump(env, `rl:ip:${ip}`, 3600);
}

/* ── 发码 ─────────────────────────────────────────────────── */

async function sendCode(body, request, env, cors) {
  const purpose = ['login', 'register', 'reset'].includes(body.purpose) ? body.purpose : 'login';
  const channel = body.channel === 'phone' ? 'phone' : 'email';
  const account = normalizeAccount(channel, body.account);
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';

  await limit(env, account, ip);

  const code = randomCode();
  const record = {hash: await sha256(`${purpose}:${account}:${code}`), tries: 0, channel, at: Date.now()};
  await env.CODES.put(`code:${purpose}:${account}`, JSON.stringify(record), {expirationTtl: CODE_TTL});

  const delivered = channel === 'email' ? await sendEmail(env, account, code) : await sendSms(env, account, code);
  const echo = env.DEV_ECHO === '1' ? {devCode: code} : {};

  return json({
    ok: true,
    channel,
    masked: maskAccount(channel, account),
    ttl: CODE_TTL,
    delivered,
    ...echo
  }, 200, cors);
}

async function sendEmail(env, account, code) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) {
    fail('provider_missing', '发信服务还没配置，先在 Worker 里填 RESEND_API_KEY 与 MAIL_FROM', 503);
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json'},
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [account],
      subject: `${code} 是你的登录验证码`,
      html: emailHTML(code),
      text: `你的 隨風 Skill Orbit 验证码是 ${code}，5 分钟内有效。不是本人操作请忽略这封邮件。`
    })
  });
  if (!response.ok) {
    const detail = await response.text();
    fail('mail_failed', `邮件发送失败：${detail.slice(0, 160)}`, 502);
  }
  return true;
}

async function sendSms(env, account, code) {
  if (!env.TWILIO_SID || !env.TWILIO_TOKEN || !env.TWILIO_FROM) {
    fail('provider_missing', '短信通道还没配置（TWILIO_SID / TWILIO_TOKEN / TWILIO_FROM）', 503);
  }
  const auth = btoa(`${env.TWILIO_SID}:${env.TWILIO_TOKEN}`);
  const payload = new URLSearchParams({
    To: `+86${account}`,
    From: env.TWILIO_FROM,
    Body: `【隨風 Skill Orbit】验证码 ${code}，5 分钟内有效。`
  });
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_SID}/Messages.json`, {
    method: 'POST',
    headers: {authorization: `Basic ${auth}`, 'content-type': 'application/x-www-form-urlencoded'},
    body: payload.toString()
  });
  if (!response.ok) {
    const detail = await response.text();
    fail('sms_failed', `短信发送失败：${detail.slice(0, 160)}`, 502);
  }
  return true;
}

function emailHTML(code) {
  const cells = code
    .split('')
    .map(digit => `<td style="padding:0 4px"><span style="display:inline-block;width:38px;height:52px;line-height:52px;text-align:center;background:#f1efe8;border:1px solid #dedcd3;border-radius:8px;font:500 26px ui-monospace,monospace;color:#2c2c2a">${digit}</span></td>`)
    .join('');
  return `<!doctype html><html><body style="margin:0;padding:32px 16px;background:#f4f3f0;font-family:-apple-system,'Segoe UI','Microsoft YaHei',sans-serif;color:#2c2c2a">
  <div style="max-width:520px;margin:0 auto;background:#fffefa;border:1px solid #dedcd3;border-radius:12px;padding:34px 32px">
    <p style="margin:0 0 6px;font:11px ui-monospace,monospace;letter-spacing:2px;color:#9a9f8b">隨風 / SKILL ORBIT</p>
    <h1 style="margin:0 0 18px;font-size:20px;font-weight:500">你的登录验证码</h1>
    <p style="margin:0 0 22px;font-size:13px;line-height:1.9;color:#6f7563">在页面里填入下面这 6 位数字即可完成登录。五分钟内有效，用过一次即作废。</p>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 26px"><tr>${cells}</tr></table>
    <p style="margin:0;font-size:12px;line-height:1.8;color:#9a9f8b">如果不是你本人操作，忽略这封邮件即可，账号不会有任何变化。</p>
  </div>
  <p style="max-width:520px;margin:18px auto 0;font:10px ui-monospace,monospace;color:#a8ad9c;text-align:center">一个账号一个沙盒 · suifeng1190.github.io/amost</p>
  </body></html>`;
}

/* ── 校验码 → 会话 ────────────────────────────────────────── */

async function verifyCode(body, request, env, cors) {
  const purpose = ['login', 'register', 'reset'].includes(body.purpose) ? body.purpose : 'login';
  const channel = body.channel === 'phone' ? 'phone' : 'email';
  const account = normalizeAccount(channel, body.account);
  const input = String(body.code || '').trim();
  const key = `code:${purpose}:${account}`;
  const raw = await env.CODES.get(key);

  if (!raw) fail('code_missing', '请先获取验证码', 400);
  const record = JSON.parse(raw);
  if (record.tries >= MAX_TRIES) {
    await env.CODES.delete(key);
    fail('code_locked', '尝试次数过多，请重新获取验证码', 429);
  }
  if (Date.now() - record.at > CODE_TTL * 1000) {
    await env.CODES.delete(key);
    fail('code_expired', '验证码已过期，请重新获取', 400);
  }
  const expected = await sha256(`${purpose}:${account}:${input}`);
  if (!sameHash(expected, record.hash)) {
    record.tries += 1;
    await env.CODES.put(key, JSON.stringify(record), {expirationTtl: CODE_TTL});
    fail('code_wrong', `验证码不正确，还可以再试 ${Math.max(MAX_TRIES - record.tries, 0)} 次`, 400);
  }
  if (purpose === 'login') {
    await env.CODES.delete(key);
    const existing = await env.CODES.get(`acct:${account}`);
    return json({ok: true, ...(await issueSession(env, account, channel, 'code', existing ? 'returning' : 'new'))}, 200, cors);
  }

  if (purpose === 'register') {
    const problem = passwordProblem(body.password);
    if (problem) fail('weak_password', problem, 400);
    if (await env.CODES.get(`acct:${account}`)) fail('account_exists', '这个账号已经注册过了，直接登录即可', 409);
    const {salt, hash, iterations} = await hashPassword(body.password);
    const profile = {account, channel, salt, hash, iterations, createdAt: Date.now(), lastLoginAt: Date.now()};
    await env.CODES.put(`acct:${account}`, JSON.stringify(profile));
    await env.CODES.delete(key);
    return json({ok: true, ...(await issueSession(env, account, channel, 'register'))}, 200, cors);
  }

  const problem = passwordProblem(body.password);
  if (problem) fail('weak_password', problem, 400);
  const existing = await env.CODES.get(`acct:${account}`);
  if (!existing) fail('account_missing', '这个账号还没注册过', 404);
  const profile = JSON.parse(existing);
  const {salt, hash, iterations} = await hashPassword(body.password);
  await env.CODES.put(`acct:${account}`, JSON.stringify({...profile, salt, hash, iterations, resetAt: Date.now()}));
  await env.CODES.delete(key);
  return json({ok: true}, 200, cors);
}

async function issueSession(env, account, channel, method, state = '') {
  const token = randomToken();
  const session = {account, channel, method, state, at: Date.now()};
  await env.SESSIONS.put(`sess:${token}`, JSON.stringify(session), {expirationTtl: SESSION_TTL});
  const existing = await env.CODES.get(`acct:${account}`);
  const profile = existing ? JSON.parse(existing) : {account, channel, createdAt: Date.now()};
  await env.CODES.put(`acct:${account}`, JSON.stringify({...profile, lastLoginAt: Date.now()}), {expirationTtl: 60 * 60 * 24 * 365});
  return {token, account, method, expiresAt: Date.now() + SESSION_TTL * 1000};
}

/* ── 密码登录 ─────────────────────────────────────────────── */

async function passwordLogin(body, env, cors) {
  const channel = body.channel === 'phone' ? 'phone' : 'email';
  const account = normalizeAccount(channel, body.account);
  const raw = await env.CODES.get(`acct:${account}`);
  if (!raw) fail('account_missing', '这个账号还没有注册', 404);
  const profile = JSON.parse(raw);
  if (!profile.hash) fail('no_password', '该账号还没设置密码，请用验证码登录', 400);
  const {hash} = await hashPassword(String(body.password || ''), profile.salt, profile.iterations || PASSWORD_ITERATIONS);
  if (!sameHash(hash, profile.hash)) fail('wrong_password', '密码不正确', 401);
  return json({ok: true, ...(await issueSession(env, account, channel, 'password'))}, 200, cors);
}

async function resetPassword(body, env, cors) {
  return verifyCode({...body, purpose: 'reset'}, null, env, cors);
}

/* ── Google / Apple ───────────────────────────────────────── */

async function oauthLogin(body, env, cors, provider) {
  const token = body.credential || body.id_token;
  if (!token) fail('missing_credential', '没有拿到授权凭据', 400);

  const config = provider === 'google'
    ? {jwks: 'https://www.googleapis.com/oauth2/v3/certs', audience: env.GOOGLE_CLIENT_ID, issuers: ['accounts.google.com', 'https://accounts.google.com']}
    : {jwks: 'https://appleid.apple.com/auth/keys', audience: env.APPLE_CLIENT_ID, issuers: ['https://appleid.apple.com']};

  if (!config.audience) fail('provider_missing', `${provider} 登录还没配置 Client ID`, 503);

  const claims = await verifyJwt(token, config);
  const account = String(claims.email || '').toLowerCase();
  if (!account) fail('no_email', '这个账号没有返回邮箱，换一种方式登录吧', 400);

  const raw = await env.CODES.get(`acct:${account}`);
  const profile = raw ? JSON.parse(raw) : {account, channel: provider, createdAt: Date.now()};
  await env.CODES.put(`acct:${account}`, JSON.stringify({
    ...profile,
    channel: provider,
    providerId: claims.sub || '',
    name: claims.name || profile.name || '',
    lastLoginAt: Date.now()
  }), {expirationTtl: 60 * 60 * 24 * 365});

  return json({ok: true, ...(await issueSession(env, account, provider, 'oauth'))}, 200, cors);
}

const jwksCache = new Map();

async function getJwks(url) {
  const now = Date.now();
  const cached = jwksCache.get(url);
  if (cached && now - cached.at < 60 * 60 * 1000) return cached.value;
  const response = await fetch(url, {cf: {cacheTtl: 3600}});
  if (!response.ok) fail('jwks_failed', '拿不到公钥，稍后再试', 502);
  const value = await response.json();
  jwksCache.set(url, {at: now, value});
  return value;
}

function b64urlToBytes(input) {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function b64urlJson(input) {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(input)));
}

async function verifyJwt(token, config) {
  const parts = String(token).split('.');
  if (parts.length !== 3) fail('bad_token', '授权凭据格式不对', 400);
  const [rawHeader, rawPayload, rawSignature] = parts;
  const header = b64urlJson(rawHeader);
  const claims = b64urlJson(rawPayload);

  if (claims.exp && claims.exp * 1000 < Date.now()) fail('token_expired', '授权已过期，请重新登录', 401);
  if (!config.issuers.includes(claims.iss)) fail('bad_issuer', '授权来源不对', 401);
  const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audience.includes(config.audience)) fail('bad_audience', 'Client ID 与前端不一致', 401);

  const jwks = await getJwks(config.jwks);
  const jwk = (jwks.keys || []).find(key => key.kid === header.kid) || (jwks.keys || [])[0];
  if (!jwk) fail('no_key', '找不到对应的公钥', 502);

  const key = await crypto.subtle.importKey('jwk', jwk, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify']);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    b64urlToBytes(rawSignature),
    encoder().encode(`${rawHeader}.${rawPayload}`)
  );
  if (!valid) fail('bad_signature', '签名校验没通过', 401);
  return claims;
}

/* ── 会话 ─────────────────────────────────────────────────── */

function bearer(request) {
  const header = request.headers.get('Authorization') || '';
  return header.replace(/^Bearer\s+/i, '').trim();
}

async function me(request, env, cors) {
  const token = bearer(request);
  if (!token) fail('no_token', '没有会话', 401);
  const raw = await env.SESSIONS.get(`sess:${token}`);
  if (!raw) fail('session_expired', '会话已失效，请重新登录', 401);
  const session = JSON.parse(raw);
  const accountRaw = await env.CODES.get(`acct:${session.account}`);
  const profile = accountRaw ? JSON.parse(accountRaw) : {};
  if (profile.resetAt && session.at < profile.resetAt) {
    fail('session_expired', '密码已更新，请重新登录', 401);
  }
  return json({ok: true, session: JSON.parse(raw)}, 200, cors);
}

async function logout(request, env, cors) {
  const token = bearer(request);
  if (token) await env.SESSIONS.delete(`sess:${token}`);
  return json({ok: true}, 200, cors);
}

