// Static deployments use the deployed authentication Worker.
export const cloudAuth = !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const sameSite = location.origin === 'https://withwind.cn';
const AUTH_BASE = sameSite ? '/_session/' : 'https://auth.withwind.cn/api/';
const FILE_API_ORIGIN = 'https://files.withwind.cn';
const SESSION_KEY = 'amost-cloud-session';
let accountId = '';
export function bindAccount(id) { accountId = id || ''; }

function cloudSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if(session?.token && session.expiresAt > Date.now())return session;
  } catch {}
  return null;
}

function connectionError(service, cause) {
  const reason = cause.name === 'TimeoutError' ? '连接超时' : '连接中断';
  return new Error(service + reason + '，请检查网络或代理设置后重试');
}

// Older browsers may support fetch but not AbortSignal.timeout or AbortSignal.any.
function deadline(ms, parent) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, ms);
  if (parent?.aborted) abort();
  else parent?.addEventListener('abort', abort, {once:true});
  return {signal:controller.signal, close() {
    clearTimeout(timer);
    parent?.removeEventListener('abort', abort);
  }};
}

async function workerRequest(route, payload, token) {
  const timeout = deadline(15000);
  const options = {
    method: payload === undefined ? 'GET' : 'POST',
    signal: timeout.signal,
    credentials:'include',
    cache:'no-store',
    headers:{
      'X-Amost-Request':'1',
      ...(payload !== undefined ? {'Content-Type':'application/json'} : {}),
      ...(token ? {Authorization:'Bearer ' + token} : {}),
    },
    body:payload === undefined ? undefined : JSON.stringify(payload),
  };
  // A lost response does not mean a password, code or registration was not processed.
  let response, data;
  try {
    response = await fetch(AUTH_BASE + route, options);
    data = await response.json();
  } catch (error) {
    if (timeout.signal.aborted) throw new Error('账号认证服务连接超时，请稍后重试');
    if (!response || error.name !== 'SyntaxError') throw connectionError('账号认证服务', error);
  } finally {
    timeout.close();
  }
  if (!data || (response.ok && typeof data.ok !== 'boolean')) {
    throw new Error('账号认证服务返回异常（HTTP ' + response.status + '），请稍后重试');
  }
  if(!response.ok || data.ok === false){
    const error = new Error(data.message || '认证服务暂不可用');
    error.status = response.status;
    error.retryAfter = data.retryAfter || (data.error === 'too_frequent' ? 60 : undefined);
    throw error;
  }
  return data;
}

async function vaultRequest(route, {method='GET',body,headers={},binary=false,signal,keepalive=false}={},token) {
  let response;
  try {
    const entry = ['me','status','files','public-files'].includes(route) ||
      route.startsWith('member-catalog/') || route.startsWith('pref/');
    const base = sameSite && entry ? '/_session/' : FILE_API_ORIGIN + '/api/';
    response = await fetch(base + route, {
      method, body, signal, keepalive, credentials:'include', cache:'no-store',
      headers:{
        'X-Amost-Request':'1',
        ...(token?{Authorization:'Bearer '+token}:{}),
        ...(accountId?{'X-Amost-Account':accountId}:{}),
        ...headers,
      },
    });
  } catch(error) {
    if(signal?.aborted||error.name==='AbortError')throw error;
    throw new Error('文件服务暂时离线，请稍后重试');
  }
  if(response.ok && binary)return response.blob();
  const result=await response.json().catch(()=>null);
  if(!response.ok || !result){
    const error=new Error(result?.message || '文件服务暂时不可用');
    error.status=response.status;
    throw error;
  }
  return result;
}

async function migratePreferences(identity,token) {
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity.account));
  const oldId=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  let previous;
  try {previous=JSON.parse(localStorage.getItem('amost.cloud.prefs.'+oldId)||'null');}catch{}
  if(!previous || typeof previous!=='object' || Array.isArray(previous))return;
  for(const [key,value] of Object.entries(previous)){
    if(!/^[\w.-]{1,64}$/.test(key) || Object.hasOwn(identity.prefs,key))continue;
    await vaultRequest('pref/'+encodeURIComponent(key),{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value),
    },token);
    identity.prefs[key]=value;
  }
}

// Only retry idempotent session reads. Never replay login or other writes.
async function readSession(route, options, token, afterAuth = false) {
  if (options.method && options.method !== 'GET') return vaultRequest(route, options, token);
  for (let attempt = 0; ; attempt++) {
    const timeout = deadline(8000, options.signal);
    try {
      return await vaultRequest(route, {...options, signal:timeout.signal}, token);
    } catch (error) {
      if (options.signal?.aborted) throw error;
      const transient = !error.status || error.status === 200 || error.status >= 500;
      if (!attempt && (transient || (afterAuth && error.status === 401))) {
        await new Promise(resolve => setTimeout(resolve, 500));
        continue;
      }
      if (afterAuth && (transient || error.status === 401)) {
        throw new Error('账号已验证，但未能确认登录状态。请检查网络、代理和 Cookie 设置后重新进入网站');
      }
      if (timeout.signal.aborted) throw new Error('会话服务连接超时，请稍后重试');
      throw error;
    } finally {
      timeout.close();
    }
  }
}

async function cloudRequest(route, options) {
  const {body}=options;
  const payload = typeof body === 'string' ? JSON.parse(body) : undefined;
  const session = cloudSession();
  if(['password-reset-code','password-reset'].includes(route))return workerRequest(route,payload);
  if(['login','register','register-code'].includes(route)){
    const result=await workerRequest(route,payload);
    if(route==='register-code')return {ok:true,retryAfter:60};
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
    await readSession('status', {}, undefined, true);
    return result;
  }
  if(route==='logout'){
    await workerRequest('logout',{});
    if(session?.token)await workerRequest('logout',{},session?.token).catch(()=>{});
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
    return {ok:true};
  }
  if(route === 'me' || route === 'status'){
    const identity=await readSession(route,options,session?.token);
    if(route==='me')await migratePreferences(identity,session?.token);
    return identity;
  }
  return vaultRequest(route,options,session?.token);
}

export async function api(route, {method='GET',body,headers={},binary=false,signal,keepalive=false}={}) {
  try {
    if(cloudAuth)return await cloudRequest(route,{method,body,headers,binary,signal,keepalive});
    const response=await fetch('/api/'+route,{
      method,body,signal,keepalive,credentials:'include',cache:'no-store',
      headers:{'X-Amost-Request':'1',...(accountId?{'X-Amost-Account':accountId}:{}),...headers},
    });
    if(response.ok && binary)return response.blob();
    const data=await response.json().catch(()=>null);
    if(!data || !response.ok){
      const error=new Error(data?.message || '账号服务未连接，请确认站点服务地址');
      error.status=response.status;error.retryAfter=data?.retryAfter;
      throw error;
    }
    return data;
  } catch(error){
    if(accountId && [401,423,409].includes(error.status) && route!=='register'){
      sessionStorage.setItem('amost-login-notice',error.message);
      location.replace('./login.html');
    }
    throw error;
  }
}
export const logout=()=>api('logout',{method:'POST'});
export const listFiles=async()=>(await api('files')).files;
export const fileBlob=id=>api('file/'+encodeURIComponent(id),{binary:true});
export function uploadFile(file,name,kind='file',visibility='private'){
  if(file.size>8*1024*1024)throw new Error('单个文件上限为 8 MiB');
  return api('upload?'+new URLSearchParams({name,kind,visibility}),{
    method:'POST',body:file,headers:{'Content-Type':'application/octet-stream','X-Upload-ID':crypto.randomUUID()},
  });
}


export async function publicFiles(){
  if(sameSite)return (await vaultRequest('public-files')).files;
  const r=await fetch(FILE_API_ORIGIN+'/api/public-files',{credentials:'include'});
  if(!r.ok)throw new Error('公开目录暂不可用');
  return (await r.json()).files;
}
