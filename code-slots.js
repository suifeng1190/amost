// CodeSlots skill interaction adapted for a dependency-free static page.
export function mountCodeSlots(host,{onChange=()=>{},length=6}={}){
  host.classList.add('code-slots-native');host.dataset.status='idle';
  const row=document.createElement('div');row.className='code-slots-row';row.setAttribute('aria-hidden','true');
  const digits=Array.from({length},()=>{const cell=document.createElement('span');cell.className='code-slot';row.append(cell);return cell;});
  const input=document.createElement('input');input.id='verification-code';input.name='code';input.type='text';input.inputMode='numeric';input.autocomplete='one-time-code';input.maxLength=length;input.pattern='[0-9]{'+length+'}';input.required=true;input.setAttribute('aria-label',length+' 位邮箱验证码');
  const count=document.createElement('span');count.className='sr-only';count.id='code-count';count.setAttribute('aria-live','polite');input.setAttribute('aria-describedby',count.id);host.append(row,input,count);
  let previous='';
  function render(){
    const normalized=input.value.normalize('NFKC').replace(/\D/g,'').slice(0,length);if(input.value!==normalized)input.value=normalized;
    const caret=document.activeElement===input?Math.min(input.selectionStart??normalized.length,length-1):-1;
    digits.forEach((cell,i)=>{const value=normalized[i]||'';if(cell.textContent!==value){cell.textContent=value;if(value&&!matchMedia('(prefers-reduced-motion: reduce)').matches)cell.animate([{transform:'translateY(8px) scale(.8)',opacity:0},{transform:'translateY(-2px) scale(1.04)',opacity:1},{transform:'translateY(0) scale(1)',opacity:1}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'});}cell.classList.toggle('is-active',i===caret);cell.classList.toggle('is-filled',Boolean(value));});
    count.textContent='已输入 '+normalized.length+' / '+length+' 位';
    if(previous!==normalized){previous=normalized;host.dataset.status='idle';input.setAttribute('aria-invalid','false');onChange(normalized);}
  }
  input.addEventListener('input',render);input.addEventListener('focus',render);input.addEventListener('blur',render);input.addEventListener('click',render);input.addEventListener('keyup',render);
  input.addEventListener('paste',event=>{const raw=event.clipboardData.getData('text').normalize('NFKC').replace(/\D/g,'');if(!raw)return;event.preventDefault();input.value=raw.slice(0,length);input.setSelectionRange(input.value.length,input.value.length);render();});
  host.addEventListener('pointerdown',event=>{if(event.target!==input)input.focus();});render();
  return {input,get value(){return input.value;},reset(){input.value='';render();},status(value){host.dataset.status=value;input.setAttribute('aria-invalid',String(value==='error'));input.readOnly=value==='success';},set disabled(value){input.disabled=value;host.dataset.disabled=String(value);}};
}
