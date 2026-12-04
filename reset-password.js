import {mountPublicBrand} from './brand.js?v=20261202-workspace23';
import {api} from './auth-client.js?v=forgot1';
import {destination,passwordInvalid,passwordPolicy,post,readCooldown,setCooldown} from './auth-flow.js?v=20261202-workspace23';

mountPublicBrand();
const form=document.querySelector('#reset-form');
const email=form.elements.email;
const account=form.elements.account;
const code=form.elements.code;
const password=form.elements.password;
const confirmPassword=form.elements.confirmPassword;
const message=document.querySelector('#reset-message');
const send=document.querySelector('#send-reset-code');
const submit=document.querySelector('#reset-submit');
const next=destination(new URLSearchParams(location.search).get('next'));
const loginURL='login.html?next='+encodeURIComponent(next);
document.querySelectorAll('[data-login]').forEach(link=>link.href=loginURL);
let busy=false;
let complete=false;
let timer;

function identity(){
  return {email:email.value.trim().toLowerCase(),account:account.value.trim().toLowerCase()};
}
function cooldownKey(){
  const value=identity();
  return 'reset:'+value.account+':'+value.email;
}
function render(){
  clearTimeout(timer);
  const seconds=Math.max(0,Math.ceil((readCooldown(cooldownKey())-Date.now())/1000));
  send.disabled=busy||complete||seconds>0;
  send.textContent=seconds?seconds+' 秒后重发':'发送验证码';
  submit.disabled=busy||complete;
  submit.textContent=busy?'正在处理…':'重置密码';
  for(const field of [email,account,code,password,confirmPassword])field.disabled=busy||complete;
  if(seconds&&!complete)timer=setTimeout(render,500);
}
for(const field of [email,account])field.addEventListener('input',()=>{
  message.textContent='';
  code.value='';
  render();
});
send.onclick=async()=>{
  if(busy||complete||!email.reportValidity()||!account.reportValidity())return;
  busy=true;
  message.textContent='';
  message.dataset.tone='error';
  render();
  try{
    const response=await post(api,'password-reset-code',identity());
    setCooldown(cooldownKey(),response.retryAfter);
    message.textContent=response.message;
    message.dataset.tone='info';
  }catch(error){
    if(error.retryAfter)setCooldown(cooldownKey(),error.retryAfter);
    message.textContent=error.message;
  }finally{
    busy=false;
    render();
    if(message.dataset.tone==='info')code.focus();
  }
};
form.onsubmit=async event=>{
  event.preventDefault();
  if(busy||complete)return;
  if(passwordInvalid(password.value)){
    message.textContent=passwordPolicy;
    password.focus();
    return;
  }
  if(password.value!==confirmPassword.value){
    message.textContent='两次输入的新密码不一致';
    confirmPassword.focus();
    return;
  }
  busy=true;
  message.textContent='';
  render();
  try{
    await post(api,'password-reset',{
      ...identity(),code:code.value.trim(),password:password.value,confirmPassword:confirmPassword.value
    });
    complete=true;
    clearTimeout(timer);
    form.reset();
    form.hidden=true;
    document.querySelector('#reset-success').hidden=false;
    document.querySelector('#reset-title').textContent='密码已重置';
    document.querySelector('#reset-success a').focus();
  }catch(error){message.textContent=error.message;}
  finally{busy=false;render();}
};
render();
