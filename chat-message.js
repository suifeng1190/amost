import {escapeHTML,toast} from './nav.js?v=20261202-workspace23';
export function renderChatText(text){
  const fragment=document.createDocumentFragment(),pattern=/```([^\n`]*)\n([\s\S]*?)```/g;let start=0;
  const plain=value=>{const span=document.createElement('span');span.innerHTML=escapeHTML(value).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`\n]+)`/g,'<code>$1</code>');fragment.append(span);};
  for(const match of String(text).matchAll(pattern)){
    plain(text.slice(start,match.index));const box=document.createElement('div');box.className='chat-code';const head=document.createElement('div');head.className='chat-code-head';const label=document.createElement('span');label.textContent=match[1].trim()||'代码';const copy=document.createElement('button');copy.type='button';copy.textContent='复制';copy.onclick=async()=>{try{await navigator.clipboard.writeText(match[2]);copy.textContent='已复制';setTimeout(()=>copy.textContent='复制',1500);}catch{toast('复制失败，请选择代码后复制');}};head.append(label,copy);const pre=document.createElement('pre'),code=document.createElement('code');code.textContent=match[2];pre.append(code);box.append(head,pre);fragment.append(box);start=match.index+match[0].length;
  }
  plain(text.slice(start));return fragment;
}
