export const REGISTER_KEY='amost.registration.v1';
export const PAGES=['library.html','create.html','agent.html','resources.html','help.html','desk.html','feedback.html','mcp.html','model-connect.html','college-english-vocab.html','xigai-review.html'];
export const destination=value=>(PAGES.includes(value)||/^mcp-oauth-return\.html\?flow=[0-9a-f]{32}$/.test(value))?value:'library.html';
export const passwordInvalid=value=>!(/^[!-~]{8,256}$/.test(value)&&/[A-Za-z]/.test(value)&&/[0-9]/.test(value));
export const passwordPolicy='密码至少 8 位，必须同时包含英文字母和数字，可添加英文键盘符号';
export const post=(api,route,payload)=>api(route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
export const cooldownKey=account=>'amost-code-cooldown.'+account;
export function readCooldown(account){try{return Number(sessionStorage.getItem(cooldownKey(account)))||0;}catch{return 0;}}
export function setCooldown(account,seconds=60){const end=Date.now()+Math.max(60,Number(seconds)||60)*1000;sessionStorage.setItem(cooldownKey(account),String(end));return end;}
