import {mountPublicBrand} from './brand.js?v=20261202-workspace23';
mountPublicBrand();
import {api} from './auth-client.js?v=20261202-workspace23';
import {mountCodeSlots} from './code-slots.js?v=20261202-workspace23';
import {REGISTER_KEY,destination,passwordInvalid,passwordPolicy,post,readCooldown,setCooldown} from './auth-flow.js?v=20261202-workspace23';
const $=selector=>document.querySelector(selector),form=$('#verification-form'),message=$('#verify-message'),resend=$('#resend-code'),submit=$('#verify-submit');
let pending;try{pending=JSON.parse(sessionStorage.getItem(REGISTER_KEY)||'null');}catch{}
if(!pending||typeof pending.email!=='string'||!/^\S+@\S+\.\S+$/.test(pending.email)||typeof pending.at!=='number'||Date.now()-pending.at>30*60*1000){sessionStorage.removeItem(REGISTER_KEY);location.replace('login.html?mode=register');}
else init(pending);
function init(registration){
  const email=registration.email;$('#verify-email').textContent=email;const next=destination(registration.next);$('#verify-back').href='login.html?mode=register&next='+encodeURIComponent(next);
  let busy=false,sending=false,end=readCooldown(email),timer;
  const slots=mountCodeSlots($('#verification-slots'),{onChange:()=>{message.textContent='';}});
  function countdown(){clearTimeout(timer);const seconds=Math.max(0,Math.ceil((end-Date.now())/1000));resend.disabled=busy||sending||seconds>0;resend.textContent=sending?'正在发送…':seconds?seconds+' 秒后重发':'重新发送';if(seconds)timer=setTimeout(countdown,250);}
  resend.onclick=async()=>{
    if(busy||sending||Date.now()<end)return;sending=true;message.textContent='';countdown();
    try{const r=await post(api,'register-code',{account:email,email});end=setCooldown(email,r.retryAfter);registration.at=Date.now();sessionStorage.setItem(REGISTER_KEY,JSON.stringify(registration));slots.reset();slots.status('idle');$('#resend-status').textContent='已发送新验证码';slots.input.focus();}
    catch(error){if(error.retryAfter)end=setCooldown(email,error.retryAfter);message.textContent=error.message;}
    finally{sending=false;countdown();}
  };
  form.onsubmit=async event=>{
    event.preventDefault();if(busy||sending)return;
    if(!$('#accept-terms').checked){message.textContent='请先阅读并确认服务条款与隐私政策';$('#accept-terms').focus();return;}
    if(!/^\d{6}$/.test(slots.value)){slots.status('error');message.textContent='请输入完整的 6 位验证码';slots.input.focus();return;}
    const password=$('#new-password').value,confirmPassword=$('#confirm-password').value;
    if(passwordInvalid(password)){message.textContent=passwordPolicy;$('#new-password').focus();return;}
    if(password!==confirmPassword){message.textContent='两次输入的密码不一致';$('#confirm-password').focus();return;}
    busy=true;submit.disabled=true;submit.textContent='正在验证…';slots.disabled=true;message.textContent='';countdown();
    try{await post(api,'register',{account:email,email,password,confirmPassword,code:slots.value});slots.status('success');$('#new-password').value=$('#confirm-password').value='';sessionStorage.removeItem(REGISTER_KEY);sessionStorage.removeItem('amost-code-cooldown.'+email);location.replace(next);}
    catch(error){slots.status('error');message.textContent=error.message;slots.input.focus();}
    finally{busy=false;submit.disabled=false;submit.textContent='创建并登录';slots.disabled=false;countdown();if(slots.input.getAttribute('aria-invalid')==='true')slots.input.focus();}
  };
  countdown();slots.input.focus();
}
