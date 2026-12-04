import { AuthorizationError, CimdFetchError, OAuthProvider } from '@cloudflare/workers-oauth-provider';
import legacy, { handleMcp } from './withwind-mcp.js';
import { fingerprint } from './desk.js';

const host = 'https://mcp.withwind.cn';
const resource = host + '/mcp';
const scope = 'skills:read';
const origin = 'https://withwind.cn';
const flowPattern = /^[0-9a-f]{32}$/;
const safeHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
};
const escapeHtml = value => String(value).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const randomId = () => crypto.randomUUID().replaceAll('-', '');
const userId = async account => 'ww-user-' + await fingerprint(account);
const cookie = (request, name) => request.headers.get('Cookie')?.split(';').map(part => part.trim())
  .find(part => part.startsWith(name + '='))?.slice(name.length + 1);
const redirect = (location, incoming, status = 303) => {
  const headers = new Headers(incoming);
  Object.entries(safeHeaders).forEach(([name, value]) => headers.set(name, value));
  headers.set('Location', location);
  return new Response(null, { headers, status });
};

function page(title, body, status = 200, incoming) {
  const headers = new Headers(incoming);
  Object.entries(safeHeaders).forEach(([name, value]) => headers.set(name, value));
  for (const name of ['content-security-policy', 'x-frame-options']) {
    if (incoming?.has(name)) headers.set(name, incoming.get(name));
  }
  headers.set('Content-Type', 'text/html; charset=utf-8');
  return new Response(`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · 随风</title>
<style>
:root{color-scheme:light dark;font:16px/1.65 system-ui,sans-serif}
body{margin:8vh auto;padding:1.6rem;max-width:33rem}h1{line-height:1.2}
a{color:inherit}button{font:inherit;padding:.55rem 1.2rem;border-radius:.75rem;margin-right:.5rem}
small{overflow-wrap:anywhere}form{margin-top:1.2rem}
</style><main><h1>${title}</h1>${body}</main></html>`, { headers, status });
}

async function blocked(account, env) {
  const row = await env.ACCESS_DB.prepare('SELECT warnings FROM users WHERE account=?').bind(account).first();
  return row?.warnings >= 3;
}

async function signedIn(request, env) {
  const token = cookie(request, 'amost_session_v3');
  if (!token || token.length > 200) return null;
  const session = await env.SESSIONS.get('sess:' + token, 'json');
  if (!session?.account || typeof session.account !== 'string') return null;
  const expires = session.exp || session.at + 90 * 86400000;
  if (!Number.isFinite(expires) || expires <= Date.now()) return null;
  const account = session.account.toLowerCase();
  return await blocked(account, env) ? null : account;
}

async function beginLogin(url, env) {
  const id = randomId(), proof = randomId();
  await env.OAUTH_KV.put('withwind:resume:' + id, JSON.stringify({
    proof: await fingerprint(proof), query: url.search
  }), { expirationTtl: 900 });
  const next = '/login.html?next=' + encodeURIComponent('mcp-oauth-return.html?flow=' + id);
  const header = { 'Set-Cookie': `__Host-ww-resume-${id}=${proof}; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=900` };
  return redirect(origin + next, header);
}

async function resume(request, url, env) {
  const id = url.searchParams.get('flow') || '';
  const proof = flowPattern.test(id) && cookie(request, '__Host-ww-resume-' + id);
  if (!proof || !flowPattern.test(proof)) return page('授权已过期', '<p>请回到 AI 客户端重新发起连接。</p>', 400);
  if (!await signedIn(request, env)) return page('无法确认登录', '<p>请确认随风账号可正常登录，再从 AI 客户端重新连接。</p>', 401);
  const key = 'withwind:resume:' + id;
  const pending = await env.OAUTH_KV.get(key, 'json');
  if (!pending || pending.proof !== await fingerprint(proof) || !pending.query.startsWith('?')) {
    return page('授权已过期', '<p>请回到 AI 客户端重新发起连接。</p>', 400);
  }
  await env.OAUTH_KV.delete(key);
  return redirect(host + '/authorize' + pending.query, {
    'Set-Cookie': `__Host-ww-resume-${id}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`
  });
}

async function authorize(request, url, env) {
  const oauth = env.OAUTH_PROVIDER;
  if (request.method === 'GET') {
    const authorization = await oauth.parseAuthRequest(request);
    if (!authorization.codeChallenge || authorization.codeChallengeMethod !== 'S256') {
      return page('客户端需要 PKCE', '<p>请更新客户端，再用支持 S256 的远程 MCP 方式连接。</p>', 400);
    }
    const account = await signedIn(request, env);
    if (!account) return beginLogin(url, env);
    const info = await oauth.describeConsent(authorization);
    const consent = await oauth.beginConsent(authorization);
    const subject = await userId(account);
    await env.OAUTH_KV.put('withwind:consent:' + await fingerprint(consent.handle), subject, { expirationTtl: 600 });
    return page('授权读取随风技能', `<p>客户端 <strong>${escapeHtml(info.clientName)}</strong> 请求访问随风技能库。</p>
<p>登录账号 <small>${escapeHtml(account)}</small></p>
<p>回调地址所属主机 <small>${escapeHtml(info.redirectHost)}</small></p>
${info.clientDomain ? '<p>客户端域名 <small>' + escapeHtml(info.clientDomain) + '</small></p>' : '<p>客户端名称由注册方提供。请核对回调主机和你刚刚操作的客户端。</p>'}
${info.redirectIsLoopback ? '<p>授权将返回本机应用。请确认你刚刚在该应用发起了连接。</p>' : ''}
<p>权限为只读，可搜索技能和读取说明。</p>
<form method="post"><input type="hidden" name="handle" value="${escapeHtml(consent.handle)}">
<button name="decision" value="approve">允许接入</button><button name="decision" value="deny">拒绝</button></form>`, 200, consent.headers);
  }
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: safeHeaders });
  const account = await signedIn(request, env);
  if (!account) return page('登录已失效', '<p>请返回客户端重新发起连接并登录。</p>', 401);
  const form = await request.formData();
  const handle = String(form.get('handle') || '');
  if (!handle || handle.length > 256) return page('授权页面无效', '<p>请从客户端重新发起连接。</p>', 400);
  const subject = await userId(account);
  if (await env.OAUTH_KV.get('withwind:consent:' + await fingerprint(handle)) !== subject) {
    return page('账号已切换或授权已过期', '<p>请从客户端重新发起连接。</p>', 400);
  }
  if (form.get('decision') !== 'approve') {
    const result = await oauth.denyConsent(request, handle);
    return new Response(null, { status: 303, headers: result.headers });
  }
  const approved = await oauth.approveConsent(request, handle, { scope: [scope] });
  const { redirectTo } = await oauth.completeAuthorization({
    request: approved.request, userId: subject, metadata: {}, scope: [scope], props: { account }
  });
  return redirect(redirectTo, approved.headers);
}

async function connections(request, env) {
  const account = await signedIn(request, env);
  if (!account) return page('登录后管理授权', `<a href="${origin}/login.html?next=mcp.html">前往随风登录</a>`, 401);
  const oauth = env.OAUTH_PROVIDER;
  const subject = await userId(account);
  if (request.method === 'POST') {
    if (request.headers.get('Origin') !== host) return new Response(null, { status: 403, headers: safeHeaders });
    const grant = String((await request.formData()).get('grant') || '');
    if (!/^[0-9A-Za-z_-]{1,128}$/.test(grant)) return new Response(null, { status: 400, headers: safeHeaders });
    await oauth.revokeGrant(grant, subject);
    return redirect(host + '/connections');
  }
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: safeHeaders });
  const grants = await oauth.listUserGrants(subject);
  const items = await Promise.all(grants.items.map(async grant => {
    const label = (await oauth.lookupClient(grant.clientId).catch(() => null))?.clientName || grant.clientId;
    return `<form method="post"><input type="hidden" name="grant" value="${escapeHtml(grant.id)}">
<p><small>${escapeHtml(label)}</small></p><button>撤销授权</button></form>`;
  }));
  return page('随风 MCP 授权', items.length ? items.join('') : '<p>当前账号没有 OAuth 连接。</p>');
}

const oauth = new OAuthProvider({
  apiRoute: '/mcp',
  apiHandler: { async fetch(request, env, ctx) {
    const account = ctx.props?.account;
    if (typeof account !== 'string' || !ctx.auth?.scope.includes(scope) || await blocked(account, env)) {
      return Response.json({ error: 'insufficient_scope' }, { status: 403, headers: safeHeaders });
    }
    return handleMcp(request, env, true);
  } },
  defaultHandler: { async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/authorize') return await authorize(request, url, env);
      if (url.pathname === '/oauth/resume' && request.method === 'GET') return await resume(request, url, env);
      if (url.pathname === '/connections') return await connections(request, env);
      return legacy.fetch(request, env);
    } catch (error) {
      if (error instanceof AuthorizationError && error.redirectTo) return redirect(error.redirectTo);
      if (error instanceof AuthorizationError || error instanceof CimdFetchError) {
        return page('无法继续授权', '<p>请从客户端重新开始连接并核对服务器地址。</p>', 400);
      }
      console.error('Withwind OAuth request failed', error.name);
      return page('授权服务暂时不可用', '<p>请稍后从客户端重试。</p>', 503);
    }
  } },
  authorizeEndpoint: '/authorize',
  tokenEndpoint: '/oauth/token',
  clientRegistrationEndpoint: '/oauth/register',
  clientIdMetadataDocumentEnabled: true,
  allowPrivateUseRedirectUris: true,
  scopesSupported: [scope],
  requiredScopes: [scope],
  resourceMetadata: { resource, authorization_servers: [host] },
  accessTokenTTL: 3600,
  refreshTokenTTL: 90 * 86400
});

export default { fetch(request, env, ctx) {
  const url = new URL(request.url);
  if (url.origin !== host) return new Response('Not found', { status: 404 });
  if (url.pathname === '/mcp' && /^Bearer ww_/i.test(request.headers.get('Authorization') || '')) {
    return legacy.fetch(request, env);
  }
  return oauth.fetch(request, env, ctx);
} };
