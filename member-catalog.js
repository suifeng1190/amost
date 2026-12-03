import {api,cloudAuth} from './auth-client.js?v=20261202-workspace23';
export async function memberCatalog(path) {
  const key=path.replace(/^\.\//,'').split('?')[0];
  if(cloudAuth)return api('member-catalog/'+key);
  const r=await fetch('./'+key);
  if(!r.ok)throw Error('技能目录读取失败');
  return r.json();
}
