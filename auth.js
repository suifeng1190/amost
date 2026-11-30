import {api} from './auth-client.js';
const form=document.querySelector('#account-form');
const {password,confirmPassword,email,code}=form.elements;
const message=document.querySelector('#auth-message');
const codeStatus=document.querySelector('#code-status');
const registrationFields=document.querySelector('#registration-fields');
const sendCode=document.querySelector('#send-code');
const submit=document.querySelector('#submit');
const toggle=document.querySelector('#switch-mode');
const pages=['library.html','create.html','agent.html','resources.html','help.html'];
const requested=new URLSearchParams(location.search).get('next');
let register=false;
let sending=false;
let cooldownEnd=0;
let cooldownTimer;
const cooldownKey='amost-register-code-cooldown';
try { cooldownEnd=Number(sessionStorage.getItem(cooldownKey)) || 0; } catch {}
const passwordPolicy='新密码至少 8 位，必须同时包含英文字母和数字，可加英文键盘符号。';
message.textContent=sessionStorage.getItem('amost-login-notice')||'';
sessionStorage.removeItem('amost-login-notice');

function post(route, data) {
  return api(route, {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(data),
  });
}

function updateCountdown() {
  clearTimeout(cooldownTimer);
  const seconds=Math.max(0,Math.ceil((cooldownEnd-Date.now())/1000));
  sendCode.disabled=sending || submit.disabled || seconds>0;
  sendCode.textContent=sending?'发送中…':seconds>0?`${seconds} 秒后重发`:'发送验证码';
  if(register && seconds>0) cooldownTimer=setTimeout(updateCountdown,250);
}

function startCountdown(seconds) {
  if(!Number.isFinite(seconds) || seconds<=0)return;
  cooldownEnd=Date.now()+seconds*1000;
  try { sessionStorage.setItem(cooldownKey,String(cooldownEnd)); } catch {}
}

toggle.onclick=()=>{
  register=!register;
  password.value='';
  confirmPassword.value='';
  code.value='';
  codeStatus.textContent='';
  registrationFields.hidden=!register;
  registrationFields.disabled=!register;
  password.autocomplete=register?'new-password':'current-password';
  document.querySelector('#auth-title').textContent=register?'创建账号':'登录你的沙盒';
  toggle.textContent=register?'已有账号，返回登录':'注册新账号';
  submit.textContent=register?'创建并登录':'登录';
  message.textContent='';
  updateCountdown();
};

const EYE_OPEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.2 12S5.7 5.6 12 5.6 21.8 12 21.8 12 18.3 18.4 12 18.4 2.2 12 2.2 12Z"/><circle cx="12" cy="12" r="2.6"/></svg>';
const EYE_CLOSED='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.6c2.6 3.6 5.6 5.4 9 5.4s6.4-1.8 9-5.4"/><path d="M6.3 14.6 5 17M12 16v2.6M17.7 14.6 19 17"/></svg>';

form.addEventListener('click',event=>{
  const button=event.target.closest('.eye-button');
  if(!button)return;
  event.preventDefault();
  const input=document.getElementById(button.dataset.target);
  if(!input)return;
  const showing=input.getAttribute('type')==='text';
  input.setAttribute('type',showing?'password':'text');
  button.innerHTML=showing?EYE_OPEN:EYE_CLOSED;
  button.setAttribute('aria-label',showing?'显示密码':'隐藏密码');
  input.focus();
});

function passwordInvalid(value){
  return !(/^[!-~]{8,256}$/.test(value) && /[A-Za-z]/.test(value) && /[0-9]/.test(value));
}

password.addEventListener('input',()=>{
  if(register && message.textContent===passwordPolicy && password.value && !passwordInvalid(password.value))message.textContent='';
});
password.addEventListener('blur',()=>{
  if(register && password.value && passwordInvalid(password.value))message.textContent=passwordPolicy;
});

email.addEventListener('input',()=>{
  code.value='';
  codeStatus.textContent='';
});

sendCode.onclick=async()=>{
  if(!register || sending || Date.now()<cooldownEnd)return;
  if(!email.reportValidity())return;
  sending=true;
  toggle.disabled=true;
  submit.disabled=true;
  email.readOnly=true;
  codeStatus.textContent='';
  code.value='';
  updateCountdown();
  try {
    const address=email.value.trim();
    const result=await post('register-code',{account:address,email:address});
    startCountdown(result.retryAfter);
    codeStatus.textContent='验证码已发到邮箱，5 分钟内有效。';
    code.focus();
  } catch(error){
    startCountdown(error.retryAfter);
    codeStatus.textContent=error.message;
  } finally {
    sending=false;
    toggle.disabled=submit.disabled=false;
    email.readOnly=false;
    updateCountdown();
  }
};

form.onsubmit=async event=>{
  event.preventDefault();
  if(sending || submit.disabled)return;
  const value=password.value;
  if(register && (!value || passwordInvalid(value))){
    message.textContent=passwordPolicy;
    password.focus();
    return;
  }
  if(register && confirmPassword.value!==value){
    message.textContent='两次输入的密码不一致。';
    confirmPassword.focus();
    return;
  }
  const address=email.value.trim();
  const payload={account:address,password:value};
  if(register)Object.assign(payload,{
    confirmPassword:confirmPassword.value,email:address,code:code.value.trim(),
  });
  submit.disabled=true;toggle.disabled=true;message.textContent='';updateCountdown();
  try{
    await post(register?'register':'login',payload);
    password.value=confirmPassword.value=code.value='';
    location.replace(pages.includes(requested)?requested:'library.html');
  }catch(error){message.textContent=error.message;}finally{submit.disabled=false;toggle.disabled=false;updateCountdown();}
};
