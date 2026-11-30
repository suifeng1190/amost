// Static deployments use the deployed authentication Worker.
export const cloudAuth = !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const API_ORIGIN = cloudAuth ? 'https://auth.withwind.cn' : '';
const SESSION_KEY = 'amost-cloud-session';
let accountId = '';
let activeCloudSession = null;
export function bindAccount(id) { accountId = id || ''; }

function cloudSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
    if(session?.token && session.expiresAt > Date.now())return session;
  } catch {}
  return null;
}

async function workerRequest(route, payload, token) {
  const response = await fetch(API_ORIGIN + '/api/' + route, {
    method: payload === undefined ? 'GET' : 'POST',
    credentials:'omit',
    cache:'no-store',
    headers:{
      ...(payload !== undefined ? {'Content-Type':'application/json'} : {}),
      ...(token ? {Authorization:'Bearer ' + token} : {}),
    },
    body:payload === undefined ? undefined : JSON.stringify(payload),
  });
  const data = await response.json();
  if(!response.ok || data.ok === false){
    const error = new Error(data.message || '认证服务暂不可用');
    error.status = response.status;
    error.retryAfter = data.error === 'too_frequent' ? 60 : undefined;
    throw error;
  }
  return data;
}

function preferenceKey() {
  if(!activeCloudSession)throw new Error('请先登录');
  return 'amost.cloud.prefs.' + activeCloudSession.accountId;
}

async function cloudRequest(route, body) {
  const payload = typeof body === 'string' ? JSON.parse(body) : undefined;
  const session = cloudSession();
  if(['login','register','register-code'].includes(route)){
    const email = String(payload.account || '').trim().toLowerCase();
    if(route === 'register-code'){
      await workerRequest('code/send', {purpose:'register',channel:'email',account:email});
      return {ok:true,retryAfter:60};
    }
    if(route === 'register' && payload.password !== payload.confirmPassword){
      throw new Error('两次输入的密码不一致');
    }
    const result = await workerRequest(route === 'login' ? 'password/login' : 'code/verify', {
      purpose:'register',channel:'email',account:email,password:payload.password,code:payload.code,
    });
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      token:result.token,expiresAt:Math.min(result.expiresAt,Date.now()+12*60*60*1000),
    }));
    return {ok:true};
  }
  if(route === 'logout'){
    if(session)await workerRequest('logout', {}, session.token);
    sessionStorage.removeItem(SESSION_KEY);
    activeCloudSession=null;
    return {ok:true};
  }
  if(!session){
    const error = new Error('请登录账号');
    error.status=401;
    throw error;
  }
  if(route === 'me' || route === 'status'){
    const result = await workerRequest('me', undefined, session.token);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(result.session.account));
    const id = Array.from(new Uint8Array(digest), b=>b.toString(16).padStart(2,'0')).join('');
    activeCloudSession = {...result.session,accountId:id,warnings:0};
    let prefs={};
    try { prefs=JSON.parse(localStorage.getItem(preferenceKey()) || '{}'); } catch {}
    return {...activeCloudSession,prefs};
  }
  if(route.startsWith('pref/')){
    const key=decodeURIComponent(route.slice(5));
    const prefs=JSON.parse(localStorage.getItem(preferenceKey()) || '{}');
    // Keep externally supplied API keys in this tab's memory.
    if(key !== 'agent.connections'){
      prefs[key]=payload;
      localStorage.setItem(preferenceKey(),JSON.stringify(prefs));
    }
    return {ok:true};
  }
  if(route === 'files')return {files:[],available:false};
  throw new Error('正式站的文件扫描与存储服务尚未接入，请使用本机账号版管理文件');
}

export async function api(route, {method='GET',body,headers={},binary=false}={}) {
  try {
    if(cloudAuth)return await cloudRequest(route,body);
    const response=await fetch('/api/'+route,{
      method,body,credentials:'include',cache:'no-store',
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
export function uploadFile(file,name,kind='file'){
  if(file.size>8*1024*1024)throw new Error('单个文件上限为 8 MiB');
  return api('upload?'+new URLSearchParams({name,kind}),{
    method:'POST',body:file,headers:{'Content-Type':'application/octet-stream','X-Upload-ID':crypto.randomUUID()},
  });
}

