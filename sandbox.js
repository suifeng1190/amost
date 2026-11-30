import {api,bindAccount,listFiles} from './auth-client.js';

let user=null;
let prefs=Object.create(null);
try {
  const {prefs:stored,...identity}=await api('me');
  user=identity; bindAccount(user.accountId); Object.assign(prefs,stored);
} catch { /* The landing page is public. Protected pages open the login form. */ }
export const getSession=()=>user;
export const isLoggedIn=()=>Boolean(user);
export const displayName=account=>String(account||'创作者').split('@')[0];
export const clearSession=()=>{user=null; prefs=Object.create(null); bindAccount('');};
let saving=Promise.resolve();
function write(name,value) {
  if(!user)return false;
  const body=JSON.stringify(value);
  prefs[name]=value;
  saving=saving.then(()=>api('pref/'+encodeURIComponent(name),{method:'POST',headers:{'Content-Type':'application/json'},body})).catch(error=>{
    const toast=document.querySelector('#toast');
    if(toast){toast.textContent='设置保存失败 · '+error.message;toast.classList.add('show');}
  });
  return true;
}
export const sandbox={
  get id(){return user?.accountId||'';},
  read:(key,fallback=null)=>prefs[key]??fallback, write,
  stats:()=>({id:user?.accountId,keys:Object.keys(prefs).length,kb:Math.round(new Blob([JSON.stringify(prefs)]).size/1024)}),
  dump:()=>({format:'amost-sandbox/2',accountId:user?.accountId,data:Object.fromEntries(Object.entries(prefs).filter(([key])=>key!=='agent.connections'))})
};
export const vaultAll=async()=>(await listFiles()).flatMap(row=>row.skill?[row.skill]:[]);
// Recheck suspended tabs and evict stale private views after session changes.
async function refresh(){
  if(!user)return;
  try{const current=await api('status'); user.warnings=current.warnings; if(current.accountId!==user.accountId)location.reload();}catch{}
}
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
setInterval(()=>{if(!document.hidden)refresh();},30000);
