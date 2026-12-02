import {api,bindAccount,listFiles} from './auth-client.js?v=20261202-workspace23';
import {PreferenceSync} from './pref-sync.js?v=20261202-workspace23';

let user=null,sync=null,syncState={state:'saved',pending:0,error:''},badge=null;
function notify(status){syncState=status;renderBadge();window.dispatchEvent(new CustomEvent('amost:sync',{detail:status}));}
function renderBadge(){
  if(!user)return;
  const host=document.querySelector('.header-actions');if(!host)return;
  if(!badge?.isConnected){badge=document.createElement('button');badge.type='button';badge.className='cloud-sync-status';badge.setAttribute('aria-live','polite');badge.onclick=async()=>{if(syncState.pending)await sync.flush();else badge.title=syncState.error||'收藏、对话与设置已保存在当前账号的云端';};host.prepend(badge);}
  const label=syncState.state==='saved'?'已同步云端':syncState.state==='syncing'?'正在同步':syncState.state==='error'?'保存失败':'未同步 · 重试';
  if(badge.dataset.state!==syncState.state)badge.dataset.state=syncState.state;
  if(badge.textContent!==label)badge.textContent=label;
  badge.title=syncState.error||(syncState.pending?'正在保存 '+syncState.pending+' 项更改':'收藏、对话与设置已保存在当前账号的云端');
}
try{
  const {prefs:stored,...identity}=await api('me');
  if(!identity.account||!identity.accountId||!stored||typeof stored!=='object'||Array.isArray(stored))throw Error('云端个人数据格式有误');
  user=identity;bindAccount(user.accountId);
  let storage;try{storage=localStorage;}catch{storage={length:0,key:()=>null,getItem:()=>null,setItem:()=>{throw Error('storage unavailable');}};}
  sync=new PreferenceSync({accountId:user.accountId,initial:stored,storage,onStatus:notify,send:(name,body)=>api('pref/'+encodeURIComponent(name),{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:new Blob([body]).size<60000,signal:AbortSignal.timeout(12000)})});
  // The constructor restores interrupted writes before defaults are read; retry in the background.
  if(sync.pending.size)void sync.flush();
}catch(error){
  user=null;bindAccount('');
  if(error.status!==401)try{sessionStorage.setItem('amost-login-notice','个人云端数据读取失败，请重试；已有数据不会被重置');}catch{}
}
export const getSession=()=>user;
export const isLoggedIn=()=>Boolean(user);
export const displayName=account=>String(account||'创作者').split('@')[0];
export const clearSession=()=>{sync?.dispose();sync=null;user=null;bindAccount('');badge?.remove();badge=null;};
export const sandbox={
  get id(){return user?.accountId||'';},
  read:(key,fallback=null)=>sync?sync.read(key,fallback):fallback,
  write:(key,value)=>sync?.write(key,value)||false,
  flush:()=>sync?.flush()||Promise.resolve(true),
  get pending(){return sync?.pending.size||0;},
  stats:()=>({id:user?.accountId,keys:Object.keys(sync?.prefs||{}).length,kb:Math.round(new Blob([JSON.stringify(sync?.prefs||{})]).size/1024)}),
  dump:()=>({format:'amost-sandbox/2',accountId:user?.accountId,data:Object.fromEntries(Object.entries(sync?.prefs||{}).filter(([key])=>key!=='agent.connections'))})
};
export const vaultAll=async()=>(await listFiles()).flatMap(row=>row.skill?[row.skill]:[]);
if(user){
  const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('./sync-status.css?v=20261201-sync3',import.meta.url).href;document.head.append(style);
  new MutationObserver(renderBadge).observe(document.body||document.documentElement,{childList:true,subtree:true});renderBadge();
}
async function refresh(){
  if(!user)return;
  try{const current=await api('status');user.warnings=current.warnings;if(current.accountId!==user.accountId){location.reload();return;}await sandbox.flush();}catch{}
}
window.addEventListener('online',()=>{void sandbox.flush();});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();else void sandbox.flush();});
window.addEventListener('pagehide',()=>{void sandbox.flush();});
window.addEventListener('beforeunload',event=>{if(sandbox.pending){void sandbox.flush();event.preventDefault();event.returnValue='';}});
document.addEventListener('click',async event=>{
  if(!sandbox.pending||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest?.('a[href]');if(!link||link.target==='_blank'||link.hasAttribute('download'))return;
  const target=new URL(link.href,location.href);if(target.origin!==location.origin||!target.pathname.endsWith('.html')||target.href===location.href)return;
  event.preventDefault();event.stopImmediatePropagation();
  if(await sandbox.flush())link.click();
},true);
setInterval(()=>{if(!document.hidden)void refresh();},30000);
