import {mountPublicBrand} from './brand.js?v=20261202-workspace23';
mountPublicBrand();
import {api} from './auth-client.js?v=20261220-session2';
import {REGISTER_KEY,destination,post,readCooldown,setCooldown} from './auth-flow.js?v=20261216-vocab1';
const form=document.querySelector('#account-form'),email=form.elements.email,password=form.elements.password,message=document.querySelector('#auth-message'),submit=document.querySelector('#submit'),toggle=document.querySelector('#switch-mode'),passwordField=document.querySelector('#login-password-field'),intro=document.querySelector('#register-intro');
const params=new URLSearchParams(location.search),next=destination(params.get('next'));let register=params.get('mode')==='register',busy=false,timer;
try { message.textContent=sessionStorage.getItem('amost-login-notice')||'';sessionStorage.removeItem('amost-login-notice'); } catch {}
let previous;try{previous=JSON.parse(sessionStorage.getItem(REGISTER_KEY)||'null');}catch{}if(register&&typeof previous?.email==='string')email.value=previous.email;
document.querySelector('#forgot-password').href='reset-password.html?next='+encodeURIComponent(next);
function render(){
  document.querySelector('#forgot-password').hidden=register;
  passwordField.hidden=register;password.disabled=register;password.required=!register;intro.hidden=!register;
  document.querySelector('#auth-title').textContent=register?'创建你的账号':'登录你的账号';toggle.textContent=register?'已有账号，返回登录':'注册新账号';toggle.disabled=busy;
  const seconds=Math.max(0,Math.ceil((readCooldown(email.value.trim().toLowerCase())-Date.now())/1000));
  submit.disabled=busy;submit.textContent=busy?(register?'正在发送…':'正在登录…'):register?(seconds?'继续输入验证码':'发送验证码'):'登录';
  clearTimeout(timer);if(register&&seconds)timer=setTimeout(render,500);
}
toggle.onclick=()=>{if(busy)return;register=!register;document.querySelector('#login-accept-terms').checked=false;password.value='';message.textContent='';render();};email.oninput=()=>{message.textContent='';render();};
form.onsubmit=async event=>{
  event.preventDefault();if(busy)return;if(!document.querySelector('#login-accept-terms').checked){message.textContent='请先阅读隐私政策和服务条款，并勾选确认';document.querySelector('#login-accept-terms').focus();return;}const address=email.value.trim().toLowerCase();busy=true;message.textContent='';render();
  try{
    if(register){
      const cooldown=readCooldown(address);if(cooldown<=Date.now()){const r=await post(api,'register-code',{account:address,email:address});setCooldown(address,r.retryAfter);}
      // Only the email and destination cross pages; passwords and codes never enter storage or URLs.
      try { sessionStorage.setItem(REGISTER_KEY,JSON.stringify({email:address,next,at:Date.now()})); }
      catch { throw new Error('请允许本站使用浏览器存储后继续注册'); }
      location.assign('verify.html');
    }else{await post(api,'login',{account:address,password:password.value});password.value='';location.replace(next);}
  }catch(error){if(register&&error.retryAfter)setCooldown(address,error.retryAfter);message.textContent=error.message;}
  finally{busy=false;render();}
};
render();
