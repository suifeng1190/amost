// withwind.cn/_session/* — only the account and session endpoints used at sign-in.
// Service bindings: AUTH -> orbit-auth, FILES -> amost-files.
const origin = 'https://withwind.cn';
const writes = new Set(['login', 'logout', 'register', 'register-code', 'password-reset', 'password-reset-code']);
const reads = new Set(['status', 'me', 'files', 'public-files']);
const catalog = /^member-catalog\/(catalog\.json|skill-collections\.json|react-bits-sources\.json|assets\/catalog\/oc-[0-9a-f]{12}\.json)$/;
const fail = (status, message) => Response.json({message}, {status, headers:{'Cache-Control':'no-store'}});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const route = /^\/_session\/(.+)$/.exec(url.pathname)?.[1];
    const auth = writes.has(route);
    const write = auth || /^pref\/[\w.-]{1,64}$/.test(route);
    if (url.origin !== origin || (!write && !reads.has(route) && !catalog.test(route))) return fail(404, '未知接口');
    if (request.method !== (write ? 'POST' : 'GET')) return fail(405, '不支持的请求方式');
    const headers = request.headers;
    const site = headers.get('Sec-Fetch-Site');
    const source = headers.get('Origin');
    // Same-origin GETs typically have no Origin. Never accept a cross-site caller.
    if (headers.get('X-Amost-Request') !== '1' || (site && site !== 'same-origin') ||
        ((write || source !== null) && source !== origin)) return fail(403, '请求来源不匹配');
    if (write && !/^application\/json(?:;|$)/i.test(headers.get('Content-Type') || '')) {
      return fail(415, '需要 JSON 格式');
    }
    const forward = new Headers({'Origin':origin, 'X-Amost-Request':'1'});
    for (const name of ['Content-Type','CF-Connecting-IP','Authorization','X-Amost-Account']) {
      if (headers.has(name)) forward.set(name, headers.get(name));
    }
    const session = (headers.get('Cookie') || '').split(';').find(v=>v.trim().startsWith('amost_session_v3='));
    if (session) forward.set('Cookie',session.trim());
    const service = auth ? env.AUTH : env.FILES;
    const host = auth ? 'auth.withwind.cn' : 'files.withwind.cn';
    try {
      const response = await service.fetch('https://' + host + '/api/' + route, {
        method:request.method, headers:forward, body:request.body, redirect:'manual'
      });
      const out = new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',
        'X-Content-Type-Options':'nosniff'});
      for (const name of ['Set-Cookie','Retry-After']) {
        if (response.headers.has(name)) out.set(name, response.headers.get(name));
      }
      return new Response(response.body, {status:response.status, headers:out});
    } catch {
      return fail(503, '账号服务暂时无法连接，请稍后重试');
    }
  }
};
