import {api} from './auth-client.js';
const form=document.querySelector('#account-form');
const password=form.elements.password;
const message=document.querySelector('#auth-message');
const submit=document.querySelector('#submit');
const toggle=document.querySelector('#switch-mode');
const pages=['library.html','create.html','agent.html','resources.html','help.html'];
const requested=new URLSearchParams(location.search).get('next');
let register=false;
const passwordPolicy='新密码至少 8 位，必须同时包含英文字母和数字，可加英文键盘符号。';
message.textContent=sessionStorage.getItem('amost-login-notice')||'';
sessionStorage.removeItem('amost-login-notice');
toggle.onclick=()=>{
  register=!register;
  password.value='';
  password.autocomplete=register?'new-password':'current-password';
  document.querySelector('#auth-title').textContent=register?'创建账号':'登录你的沙盒';
  toggle.textContent=register?'已有账号，返回登录':'注册新账号';
  submit.textContent=register?'创建并登录':'登录';
  message.textContent=register?passwordPolicy:'';
};
form.onsubmit=async event=>{
  event.preventDefault();
  const value=password.value;
  if(register && !(/^[!-~]{8,256}$/.test(value) && /[A-Za-z]/.test(value) && /[0-9]/.test(value))){
    message.textContent=passwordPolicy;
    password.focus();
    return;
  }
  submit.disabled=true;toggle.disabled=true;message.textContent='';
  try{
    await api(register?'register':'login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({account:form.elements.account.value.trim(),password:password.value})});
    password.value=''; location.replace(pages.includes(requested)?requested:'library.html');
  }catch(error){message.textContent=error.message;}finally{submit.disabled=false;toggle.disabled=false;}
};
