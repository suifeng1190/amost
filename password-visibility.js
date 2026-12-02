const svg = body => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const openEye=svg('<path d="M2.2 12S5.7 5.6 12 5.6 21.8 12 21.8 12 18.3 18.4 12 18.4 2.2 12 2.2 12Z"/><circle cx="12" cy="12" r="2.6"/>');
const closedEye=svg('<path d="M3 9c2.3 3 5.3 4.5 9 4.5S18.7 12 21 9M5.5 11.6 3.8 14M9.5 13.3 8.8 16M14.5 13.3 15.2 16M18.5 11.6 20.2 14"/>');

export function mountPasswordVisibility(scope=document){
 const fields=[];
 for(const input of scope.querySelectorAll('input[type="password"]')){
  if(input.dataset.visibilityMounted)continue;
  input.dataset.visibilityMounted='true';
  let wrap=input.closest('.password-wrap');
  if(!wrap){wrap=document.createElement('div');wrap.className='password-wrap';input.before(wrap);wrap.append(input);}
  let button=[...wrap.querySelectorAll('.eye-button')].find(b=>b.dataset.target===input.id);
  if(!button){button=document.createElement('button');button.type='button';button.className='eye-button';button.dataset.target=input.id;wrap.append(button);}
  button.type='button';button.setAttribute('aria-controls',input.id);
  const render=()=>{const visible=input.type==='text';button.innerHTML=visible?openEye:closedEye;button.dataset.state=visible?'open':'closed';button.setAttribute('aria-pressed',String(visible));button.setAttribute('aria-label',visible?'隐藏密码':'显示密码');button.title=visible?'隐藏密码':'显示密码';button.classList.toggle('is-visible',visible);button.disabled=input.disabled;};
  const reset=()=>{input.type='password';render();};
  button.addEventListener('click',event=>{event.preventDefault();const start=input.selectionStart,end=input.selectionEnd;input.type=input.type==='password'?'text':'password';render();input.focus({preventScroll:true});try{input.setSelectionRange(start,end);}catch{}});
  const observer=new MutationObserver(()=>{if(input.disabled&&input.type!=='password')input.type='password';render();});observer.observe(input,{attributes:true,attributeFilter:['type','disabled']});
  fields.push({reset,observer});render();
 }
 window.addEventListener('pagehide',()=>fields.forEach(f=>f.reset()));
 return {reset(){fields.forEach(f=>f.reset());},dispose(){fields.forEach(f=>f.observer.disconnect());}};
}
mountPasswordVisibility();
