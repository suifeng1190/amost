import {deskRoute,countEvent} from './desk.js';
import {selfhostProxy} from './selfhost-proxy.js';
import {skillResponse} from './skill-store.js';
import {modelProxy} from './model-proxy.js';
import {siteAIChat,siteAIStatus} from './site-ai.js';
import {draftboxResponse} from './draftbox-store.js';
/* ── 隨風 Skill Orbit · 文件服务（Cloudflare Worker） ─────────────────
   files.withwind.cn 的云端实现，契约与 site/auth-client.js 一致：
     GET  /api/files            → {files:[{id,filename,skill,notes}]}
     POST /api/upload?name&kind → {id,filename,skill,notes}
     GET  /api/file/:id         → 二进制
   鉴权：复用 orbit-auth 写入 SESSIONS KV 的 `sess:<token>`。
   元数据存 D1（强一致），文件字节存 KV（base64，单文件上限 8 MiB）。
   ------------------------------------------------------------------ */

const COOKIE_NAME = 'amost_session_v3';
const MAX_FILE = 8 * 1024 * 1024;
const MAX_EXPANDED = 24 * 1024 * 1024;
const MAX_ENTRIES = 512;
const MAX_FILES = 500;
const MAX_BYTES = 128 * 1024 * 1024;
const NAME_RE = /^[^<>:"/\\|?*\x00-\x1f]{1,128}$/;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const json = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra}
  });

const fail = (status, message) => json(status, {message});

const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('');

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

function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const list = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!list.includes(origin)) return null;
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Amost-Request, X-Amost-Account, X-Upload-ID',
    'Access-Control-Expose-Headers': 'Content-Disposition',
    'Vary': 'Origin'
  };
}

/* ── 鉴权：读 orbit-auth 的会话 ─────────────────────────────────── */

async function sessionAccount(request, env) {
  const header = request.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : (request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('amost_session_v3='))?.slice('amost_session_v3='.length)||'';
  if (!token || token.length > 200) return '';
  const raw = await env.SESSIONS.get(`sess:${token}`);
  if (!raw) return '';
  try {
    const session = JSON.parse(raw);
    if(session.exp&&session.exp<=Date.now())return '';
    if(!session.exp&&session.at&&session.at+90*24*60*60*1000<=Date.now())return '';
    return typeof session.account === 'string' ? session.account.toLowerCase() : '';
  } catch {
    return '';
  }
}

/* 与前端约定的稳定账号 ID（64 位十六进制） */
async function accountIdFor(account) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode('amost-account:' + account));
  return hex(digest);
}

/* ── ZIP 结构校验与 SKILL.md 提取 ──────────────────────────────── */

function zipEntries(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let eocd = -1;
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65558); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return null;
  const count = view.getUint16(eocd + 10, true);
  let pointer = view.getUint32(eocd + 16, true);
  const entries = [];
  for (let i = 0; i < count; i += 1) {
    if (pointer + 46 > buffer.byteLength || view.getUint32(pointer, true) !== 0x02014b50) break;
    entries.push({
      flags: view.getUint16(pointer + 8, true),
      method: view.getUint16(pointer + 10, true),
      compressed: view.getUint32(pointer + 20, true),
      uncompressed: view.getUint32(pointer + 24, true),
      nameLength: view.getUint16(pointer + 28, true),
      extraLength: view.getUint16(pointer + 30, true),
      commentLength: view.getUint16(pointer + 32, true),
      external: view.getUint32(pointer + 38, true),
      localOffset: view.getUint32(pointer + 42, true),
      name: decoder.decode(bytes.subarray(pointer + 46, pointer + 46 + view.getUint16(pointer + 28, true)))
    });
    pointer += 46 + view.getUint16(pointer + 28, true) + view.getUint16(pointer + 30, true) + view.getUint16(pointer + 32, true);
  }
  return entries;
}

async function readZipEntry(buffer, entry) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  if (view.getUint32(entry.localOffset, true) !== 0x04034b50) throw new Error('ZIP 结构损坏');
  const nameLength = view.getUint16(entry.localOffset + 26, true);
  const extraLength = view.getUint16(entry.localOffset + 28, true);
  const start = entry.localOffset + 30 + nameLength + extraLength;
  const raw = bytes.subarray(start, start + entry.compressed);
  if (entry.method === 0) return raw;
  if (entry.method !== 8) throw new Error('不支持的压缩方式');
  const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const DANGEROUS = /\.(exe|dll|scr|com|pif|bat|cmd|ps1|vbs|vbe|jse|wsf|wsh|msi|hta|cpl|jar|apk|lnk|reg)$/i;
const NESTED = /\.(zip|7z|rar|tar|gz|bz2|xz)$/i;

function magicHit(bytes) {
  const h = bytes.subarray(0, 4);
  if (h[0] === 0x4d && h[1] === 0x5a) return 'PE 可执行文件';
  if (h[0] === 0x7f && h[1] === 0x45 && h[2] === 0x4c && h[3] === 0x46) return 'ELF 可执行文件';
  return '';
}

async function review(name, bytes, skill) {
  if (!bytes.length) throw Object.assign(new Error('文件为空，请重新导出。'), {status: 400});
  if (bytes.length > MAX_FILE) throw Object.assign(new Error('单个文件上限为 8 MiB。'), {status: 413});
  const hit = magicHit(bytes);
  if (hit) throw Object.assign(new Error(`检测到 ${hit}，已拦截。`), {status: 422});
  if (DANGEROUS.test(name)) throw Object.assign(new Error('该类型文件不允许上传。'), {status: 422});

  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const entries = zipEntries(buffer);
  if (!entries) {
    if (skill) throw Object.assign(new Error('技能请提供含 SKILL.md 的 ZIP。'), {status: 422});
    return {notes: [], meta: null};
  }
  if (!entries.length || entries.length > MAX_ENTRIES) throw Object.assign(new Error('ZIP 为空或条目过多。'), {status: 422});
  if (entries.reduce((s, e) => s + e.uncompressed, 0) > MAX_EXPANDED) {
    throw Object.assign(new Error('ZIP 展开后超过 24 MiB。'), {status: 422});
  }

  const seen = new Set();
  let manifest = null;
  for (const entry of entries) {
    const path = entry.name;
    if (path.length > 240 || path.startsWith('/') || path.includes('..') || path.includes('\\') ||
        path.includes(':') || (entry.flags & 1) || ((entry.external >>> 16) & 0xf000) === 0xa000) {
      throw Object.assign(new Error('ZIP 包含重复、加密或不安全的路径。'), {status: 422});
    }
    const lower = path.toLowerCase();
    if (seen.has(lower)) throw Object.assign(new Error('ZIP 包含重复路径。'), {status: 422});
    seen.add(lower);
    if (path.endsWith('/')) continue;
    if (entry.uncompressed > MAX_FILE) throw Object.assign(new Error('压缩包内的单文件超过 8 MiB。'), {status: 422});
    if (DANGEROUS.test(path)) throw Object.assign(new Error(`${path} 的类型不允许上传。`), {status: 422});
    if (NESTED.test(path)) throw Object.assign(new Error('请展开嵌套压缩包后再上传。'), {status: 422});
    if (skill && lower.endsWith('skill.md')) {
      const data = await readZipEntry(buffer, entry);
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
    if (!title) throw Object.assign(new Error('SKILL.md 需要 name 字段。'), {status: 422});
    const desc = /^description:[ \t]*(.+)$/m.exec(manifest);
    meta = {
      name: title[1], callName: title[1],
      description: desc ? desc[1].slice(0, 500) : title[1],
      body: manifest,
      files: entries.filter(e => !e.name.endsWith('/')).length,
      categoryId: 'local', category: '我的新技能', tags: ['导入'], local: true, parts: []
    };
  }
  return {notes: [`云端结构校验通过（${entries.length} 个条目）`], meta};
}

/* ── 主入口 ───────────────────────────────────────────────────── */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const track=kind=>{if(ctx?.waitUntil)ctx.waitUntil(countEvent(env.DB,kind).catch(()=>{}));};
    const cors = corsHeaders(request, env);
    const sharedHeaders=cors||{'Access-Control-Allow-Origin':'*'};
    if(path==='/api/public-files'&&request.method==='GET'){
      const signed=await sessionAccount(request,env);
      const rows=await env.DB.prepare("SELECT f.id,f.name,f.meta,f.notes FROM files f LEFT JOIN users u ON u.account=f.account WHERE f.visibility='public' AND (?=1 OR f.meta IS NULL) AND coalesce(u.warnings,0)<3 ORDER BY f.at DESC LIMIT 500").bind(signed?1:0).all();
      return json(200,{files:rows.results.map(r=>({id:r.id,filename:r.name,skill:r.meta?{...JSON.parse(r.meta),publicFile:true}:null,visibility:'public',notes:JSON.parse(r.notes||'[]')}))},sharedHeaders);
    }
    if(path.startsWith('/api/public-file/')&&request.method==='GET'){
      const id=path.slice('/api/public-file/'.length);const row=await env.DB.prepare("SELECT f.account,f.name,f.meta FROM files f LEFT JOIN users u ON u.account=f.account WHERE f.id=? AND f.visibility='public' AND coalesce(u.warnings,0)<3").bind(id).first();
      if(!row)return json(404,{message:'文件未公开或不存在'});
      if(row.meta&&!await sessionAccount(request,env))return json(401,{message:'请登录后下载技能'},sharedHeaders);
      const b=await env.DATA.get('d:'+row.account+':'+id);if(!b)return json(404,{message:'文件暂不可用'});
      return new Response(b64decode(b),{headers:{'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(row.name),'X-Content-Type-Options':'nosniff','Cache-Control':'no-store',...sharedHeaders}});
    }
    if(path.startsWith('/api/public-skill/')&&request.method==='GET'){
      const member=await sessionAccount(request,env);
      if(!member)return json(401,{message:'请登录后下载完整技能'},sharedHeaders);
      const flags=await env.DB.prepare('SELECT warnings FROM users WHERE account=?').bind(member).first();
      if(flags?.warnings>=3)return json(423,{message:'账号已冻结'},sharedHeaders);
      return skillResponse(env,path.slice('/api/public-skill/'.length),sharedHeaders);
    }

    if (request.method === 'OPTIONS') {
      return new Response('', {status: cors ? 204 : 403, headers: cors || {}});
    }
    if (!cors) return fail(403, '来源不被允许。');
    if (!path.startsWith('/api/')) return new Response('Not found', {status: 404, headers: cors});

    if (path === '/api/health') {
      return json(200, {ok: true, service: 'amost-files'}, cors);
    }
    if (request.method !== 'GET' && request.headers.get('X-Amost-Request') !== '1') {
      return json(403, {message: '请求被拒绝。'}, cors);
    }

    try {
      const account = await sessionAccount(request, env);
      if (!account) return json(401, {message: '登录已失效，请重新登录'}, cors);

      const accountId = await accountIdFor(account);
      const hinted = request.headers.get('X-Amost-Account');
      if (hinted && hinted !== accountId) return json(409, {message: '账号已切换，请重新打开此页。'}, cors);

      const guard=await env.DB.prepare('SELECT warnings FROM users WHERE account = ?').bind(account).first();
      if(guard?.warnings>=3)return json(423,{message:'账号已封禁，数据已冻结'},cors);
      if(path.startsWith('/api/member-catalog/') && request.method==='GET'){
        const file=path.slice('/api/member-catalog/'.length);
        if(!/^(catalog\.json|skill-collections\.json|react-bits-sources\.json|assets\/catalog\/oc-[0-9a-f]{12}\.json)$/.test(file))return json(404,{message:'未知资料'},cors);
        const upstream=await fetch('https://raw.githubusercontent.com/suifeng1190/amost/main/'+file,{redirect:'error',cf:{cacheTtl:180,cacheEverything:true}});
        if(!upstream.ok)return json(502,{message:'目录来源暂不可用'},cors);
        return new Response(upstream.body,{headers:{...cors,'Content-Type':'application/json','Cache-Control':'private,no-store'}});
      }
      if(path==='/api/mcp-key'||path==='/api/feedback'||path.startsWith('/api/desk/')){
        const result=await deskRoute(path,request,env,account,json,cors);
        if(path.startsWith('/api/member-catalog/') && request.method==='GET'){
        const file=path.slice('/api/member-catalog/'.length);
        if(!/^(catalog\.json|skill-collections\.json|react-bits-sources\.json|assets\/catalog\/oc-[0-9a-f]{12}\.json)$/.test(file))return json(404,{message:'未知资料'},cors);
        const upstream=await fetch('https://raw.githubusercontent.com/suifeng1190/amost/main/'+file,{redirect:'error',cf:{cacheTtl:180,cacheEverything:true}});
        if(!upstream.ok)return json(502,{message:'目录来源暂不可用'},cors);
        return new Response(upstream.body,{headers:{...cors,'Content-Type':'application/json','Cache-Control':'private,no-store'}});
      }
      if(path==='/api/mcp-key'&&result.status===201)track('mcp_issue');return result;
      }
      if(path==='/api/library-visit'&&request.method==='POST'){track('library');return json(200,{ok:true},cors);}
      if(path==='/api/draftbox'){
        const response=await draftboxResponse(request,env,account);
        return new Response(response.body,{status:response.status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
      }
      if(path.startsWith('/api/skill/')&&request.method==='GET'){
        track('download');return skillResponse(env,path.slice('/api/skill/'.length),cors,account===env.SKILL_OWNER);
      }
      if(path==='/api/site-ai/status'&&request.method==='GET'||path==='/api/site-ai/chat'&&request.method==='POST'){const response=path.endsWith('/status')?siteAIStatus(env):await siteAIChat(request,env,account);if(!response.ok && path.endsWith('/chat'))track('model_error');return new Response(response.body,{status:response.status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});}
      if(path.startsWith('/api/agent/')){const response=await selfhostProxy(request,env,account);return new Response(response.body,{status:response.status,headers:{...cors,...Object.fromEntries(response.headers)}});}
      if(path==='/api/model/chat'&&request.method==='POST'){
        const response=await modelProxy(request,env,account);
        return new Response(response.body,{status:response.status,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store'}});
      }
      if (path === '/api/status' && request.method === 'GET') {
        const row = await env.DB.prepare('SELECT warnings FROM users WHERE account = ?').bind(account).first();
        return json(200, {ok: true, accountId, warnings: (row && row.warnings) || 0}, cors);
      }

      if (path === '/api/me' && request.method === 'GET') {
        const row = await env.DB.prepare('SELECT warnings FROM users WHERE account = ?').bind(account).first();
        const rows = await env.DB.prepare('SELECT key, value FROM prefs WHERE account = ?').bind(account).all();
        const prefs = {};
        for (const item of rows.results || []) {
          try { prefs[item.key] = JSON.parse(item.value); } catch { /* 跳过损坏项 */ }
        }
        return json(200, {
          ok: true,
          account,
          accountId,
          method: 'password',
          warnings: (row && row.warnings) || 0,
          prefs
          ,privateCatalogEnabled:account===env.SKILL_OWNER
        }, cors);
      }

      if (path.startsWith('/api/pref/') && request.method === 'POST') {
        const key = decodeURIComponent(path.slice('/api/pref/'.length));
        if (!/^[\w.-]{1,64}$/.test(key)) return json(400, {message: '设置名称有误。'}, cors);
        const raw = await request.text();
        if (raw.length > 512 * 1024) return json(400, {message: '设置过大。'}, cors);
        try { JSON.parse(raw); } catch { return json(400, {message: '设置不是有效 JSON。'}, cors); }
        const exists = await env.DB.prepare('SELECT 1 AS ok FROM prefs WHERE account = ? AND key = ?').bind(account, key).first();
        if (!exists) {
          const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM prefs WHERE account = ?').bind(account).first();
          if ((count.n || 0) >= 48) return json(413, {message: '沙盒设置已满。'}, cors);
        }
        await env.DB.prepare('INSERT OR REPLACE INTO prefs(account,key,value) VALUES(?,?,?)').bind(account, key, raw).run();
        return json(200, {ok: true}, cors);
      }

      if (path === '/api/files' && request.method === 'GET') {
        const rows = await env.DB.prepare('SELECT id, name, meta, notes, visibility FROM files WHERE account = ? ORDER BY at DESC').bind(account).all();
        const files = (rows.results || []).map(row => ({
          id: row.id,
          filename: row.name,visibility:row.visibility,
          skill: row.meta ? JSON.parse(row.meta) : null,
          notes: row.notes ? JSON.parse(row.notes) : []
        }));
        return json(200, {files}, cors);
      }

      if (path === '/api/upload' && request.method === 'POST') {
        const name = url.searchParams.get('name') || '';
        const kind = url.searchParams.get('kind') || 'file';
        if (!NAME_RE.test(name)) return json(400, {message: '文件名有误。'}, cors);

        const buffer = await request.arrayBuffer();
        if (buffer.byteLength > MAX_FILE) return json(413, {message: '单个文件上限为 8 MiB。'}, cors);
        const bytes = new Uint8Array(buffer);

        let reviewed;
        try {
          reviewed = await review(name, bytes, kind === 'skill');
        } catch (error) {
          track('upload_rejected');return json(error.status || 422, {message: error.message}, cors);
        }

        const stats = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(size),0) AS bytes FROM files WHERE account = ?').bind(account).first();
        if ((stats.n || 0) >= MAX_FILES || (stats.bytes || 0) + bytes.length > MAX_BYTES) {
          return json(413, {message: '已达到个人文件额度。'}, cors);
        }

        const id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
        const visibility=kind==='draft'||name.endsWith('.amost-draft.json')?'private':account===env.SKILL_OWNER||url.searchParams.get('visibility')==='public'?'public':'private';
        const meta = reviewed.meta ? {...reviewed.meta, id, bytes: bytes.length, owner: account} : null;
        await env.DB.prepare('INSERT INTO files(id,account,name,meta,notes,size,at,visibility) VALUES(?,?,?,?,?,?,?,?)')
          .bind(id, account, name, meta ? JSON.stringify(meta) : null, JSON.stringify(reviewed.notes), bytes.length, Date.now(),visibility).run();
        await env.DATA.put(`d:${account}:${id}`, b64encode(bytes));
        return json(201, {id, filename: name, visibility, skill: meta, notes: reviewed.notes}, cors);
      }

      if (path.startsWith('/api/file/') && request.method === 'GET') {
        const id = decodeURIComponent(path.slice('/api/file/'.length));
        const row = await env.DB.prepare('SELECT name FROM files WHERE id = ? AND account = ?').bind(id, account).first();
        const stored = await env.DATA.get(`d:${account}:${id}`);
        if (!row || stored == null) return json(404, {message: '资源不存在或暂不可用'}, cors);
        return new Response(b64decode(stored), {
          status: 200,
          headers: {
            ...cors,
            'Content-Type': 'application/octet-stream',
            'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(row.name)}`,
            'Cache-Control': 'no-store'
          }
        });
      }

      return json(404, {message: '资源不存在或暂不可用'}, cors);
    } catch (error) {
      return json(500, {message: '文件服务暂时不可用', detail: env.DEBUG === '1' ? String(error && error.message) : undefined}, cors);
    }
  }
};


