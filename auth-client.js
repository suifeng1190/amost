// For a separately hosted static site, set this in source to your own HTTPS API origin.
// Never accept an API endpoint from a visitor's URL or browser storage.
const API_ORIGIN = 'https://auth.withwind.cn';
let accountId = '';
export function bindAccount(id) { accountId = id || ''; }

export async function api(route, {method='GET', body, headers={}, binary=false}={}) {
  const response = await fetch(API_ORIGIN + '/api/' + route, {
    method, body, credentials:'include', cache:'no-store',
    headers:{'X-Amost-Request':'1', ...(accountId?{'X-Amost-Account':accountId}:{}), ...headers}
  });
  if (response.ok && binary) return response.blob();
  const data = await response.json().catch(()=>null);
  if (!data || !response.ok) {
    const error = new Error(data?.message || '账号服务未连接。请使用本机服务地址，或由站长配置同源 HTTPS 后端。');
    error.status=response.status;
    error.retryAfter=data?.retryAfter;
    if(accountId && [401,423,409].includes(response.status) && route!=='register'){
      sessionStorage.setItem('amost-login-notice',error.message);
      location.replace('./login.html');
    }
    throw error;
  }
  return data;
}
export const logout = () => api('logout',{method:'POST'});
export const listFiles = async () => (await api('files')).files;
export const fileBlob = id => api('file/'+encodeURIComponent(id),{binary:true});
export function uploadFile(file,name,kind='file') {
  if(file.size>8*1024*1024)throw new Error('单个文件上限为 8 MiB。');
  return api('upload?'+new URLSearchParams({name,kind}),{
    method:'POST',body:file,headers:{'Content-Type':'application/octet-stream','X-Upload-ID':crypto.randomUUID()}
  });
}
