import JSZip from './vendor/zip.js';
import {mountChatModelPicker} from './chat-model-picker.js?v=20261202-ai26';
import {listFiles,fileBlob} from './auth-client.js?v=20261202-workspace23';
import {toast} from './nav.js?v=20261202-workspace23';
import {connectionLabel} from './chat-model.js?v=20261202-workspace23';
import {sandbox} from './sandbox.js?v=20261202-workspace23';

const TEXT=/\.(txt|md|mdx|csv|tsv|json|jsonl|ya?ml|xml|html?|css|scss|less|[cm]?jsx?|tsx?|py|ipynb|java|c|cpp|h|hpp|cs|go|rs|sh|ps1|sql|toml|ini|log|vue|svelte|svg)$/i;
const LIMIT=50000,MAX_FILE=8*1024*1024;
function bounded(text){return text.length>LIMIT?{text:text.slice(0,LIMIT)+'\n[附件过长，以下内容未载入]',excerpt:true}:{text,excerpt:false};}
function zipCheck(bytes){
  const v=new DataView(bytes);let end=-1;
  for(let i=v.byteLength-22;i>=Math.max(0,v.byteLength-65558);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break;}
  if(end<0)throw Error('ZIP 结构有误');const count=v.getUint16(end+10,true);if(count>512)throw Error('压缩包最多 512 项');
  let p=v.getUint32(end+16,true),sum=0;
  for(let i=0;i<count;i++){if(p+46>v.byteLength||v.getUint32(p,true)!==0x02014b50)throw Error('ZIP 目录损坏');if(v.getUint16(p+8,true)&1)throw Error('不支持加密 ZIP');sum+=v.getUint32(p+24,true);if(sum>8*1024*1024)throw Error('压缩包展开后不能超过 8 MiB');p+=46+v.getUint16(p+28,true)+v.getUint16(p+30,true)+v.getUint16(p+32,true);}
}
async function readArchive(file){
  const bytes=await file.arrayBuffer();zipCheck(bytes);const zip=await JSZip.loadAsync(bytes);
  if(/\.docx$/i.test(file.name)){
    const entry=zip.file('word/document.xml');if(!entry)throw Error('Word 文档结构有误');
    const xml=new DOMParser().parseFromString(await entry.async('string'),'application/xml');
    return bounded([...xml.getElementsByTagName('w:p')].map(p=>[...p.getElementsByTagName('w:t')].map(n=>n.textContent).join('')).join('\n'));
  }
  const entries=Object.values(zip.files).filter(e=>!e.dir&&TEXT.test(e.name)).sort((a,b)=>{
    const rank=n=>/SKILL\.md$/i.test(n)?0:/用途|使用示例|参数|README/i.test(n)?1:2;return rank(a.name)-rank(b.name);
  });
  if(!entries.length)throw Error('ZIP 中没有可读取的代码或技能说明');
  let text='',used=0;
  for(const e of entries){if(e.name.includes('..')||e.name.startsWith('/'))throw Error('ZIP 路径不安全');const s=await e.async('string');text+=`\n--- ${e.name} ---\n`+s;used++;if(text.length>LIMIT)break;}
  const result=bounded(text);result.excerpt||=used<entries.length;if(result.excerpt)result.text+=`\n[共 ${entries.length} 个文本文件，载入前 ${used} 个，长内容已节选]`;return result;
}
async function readImage(file){
  const bitmap=await createImageBitmap(file);const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  let image=canvas.toDataURL('image/jpeg',0.75);if(image.length>350000)image=canvas.toDataURL('image/jpeg',0.4);if(image.length>350000)throw Error('图片内容过大，请选择较小图片');return {image};
}
export async function readAttachment(file){
  if(!file.size||file.size>MAX_FILE)throw Error('请选择非空且不超过 8 MiB 的文件');
  const name=file.name||'attachment.txt';let data;
  if(/\.(png|jpe?g|webp|gif)$/i.test(name))data=await readImage(file);
  else if(/\.(zip|docx)$/i.test(name))data=await readArchive(file);
  else if(TEXT.test(name)||file.type.startsWith('text/')){const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());if(text.includes('\0'))throw Error('这是二进制文件，无法作为文本读取');data=bounded(text);}
  else throw Error('支持代码、TXT、Markdown、JSON、CSV、DOCX、技能 ZIP 和图片；PDF 请先转为文本');
  return {id:crypto.randomUUID(),name,...data};
}

export function mountComposer({form,input,onSubmit,getConnection,getConnections=()=>sandbox.read('agent.connections',[]),onSelectConnection,fixedModelLabel='',onManage}){
  let attachments=[],reading=0,busy=false,controller=null;
  const draftKey=form.id==='composer'?'agent.input-draft':'create.input-draft';
  const savedInput=sandbox.read(draftKey,'');if(typeof savedInput==='string')input.value=savedInput;
  const rememberInput=()=>sandbox.write(draftKey,input.value);
  const send=form.querySelector('[type=submit]');form.classList.add('gpt-composer');
  input.placeholder='发送消息，或添加文件与技能';
  const tray=document.createElement('div');tray.className='chat-attachments';tray.setAttribute('aria-live','polite');
  const tools=document.createElement('div');tools.className='chat-composer-tools';
  const plus=document.createElement('button');plus.type='button';plus.className='chat-add';plus.textContent='+';plus.setAttribute('aria-label','添加文件或技能');plus.setAttribute('aria-expanded','false');
  const model=document.createElement('span');model.className='chat-model-label chat-model-picker-host';let modelPicker=null;
  const status=document.createElement('span');status.className='chat-composer-status';status.setAttribute('role','status');
  const stop=document.createElement('button');stop.type='button';stop.className='chat-stop';stop.setAttribute('aria-label','停止生成');stop.title='停止生成';stop.innerHTML='<span></span>';stop.hidden=true;
  send.className='chat-send';send.setAttribute('aria-label','发送');send.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>';
  const menu=document.createElement('div');menu.className='chat-add-menu';menu.hidden=true;
  for(const [label,action]of [['上传文件','local'],['添加技能','skill'],['个人文件','vault']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.attachAction=action;menu.append(b);}
  const picker=document.createElement('input');picker.type='file';picker.multiple=true;picker.hidden=true;picker.setAttribute('aria-label','聊天附件');
  tools.append(plus,status,model,send,stop);form.prepend(tray);form.append(tools,menu,picker);
  const options=()=>[{value:'none',label:'接入你的 AI',tag:'需配置'},...getConnections().filter(c=>c&&typeof c.id==='string').filter((c,i,all)=>all.findIndex(x=>x.id===c.id)===i).map(c=>({value:'connection:'+c.id,label:connectionLabel(c),tag:c.authMethod==='oauth'?'授权':c.mode==='plugin'?'插件':'API'})),{value:'action:manage',label:'接入 / 管理 AI ↗',tag:'设置'}];
  if(fixedModelLabel)model.textContent=fixedModelLabel;else modelPicker=mountChatModelPicker(model,{getOptions:options,getValue:()=>getConnection()?'connection:'+getConnection().id:'none',onChange:value=>{if(busy||!onSelectConnection)return;onSelectConnection(value.startsWith('connection:')?value.slice(11):'');render();},onManage:()=>{if(!busy)(onManage?onManage():window.open('./model-connect.html','_blank','noopener'));}});
  function render(){
    tray.replaceChildren();for(const item of attachments){const chip=document.createElement('span');chip.className='chat-attachment';chip.title=item.excerpt?'内容已节选':item.name;if(item.image){const img=document.createElement('img');img.src=item.image;img.alt='';chip.append(img);}const name=document.createElement('span');name.textContent=item.name+(item.excerpt?' · 已节选':'');const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','移除 '+item.name);remove.onclick=()=>{attachments=attachments.filter(a=>a!==item);render();};chip.append(name,remove);tray.append(chip);}
    status.textContent=reading?'正在读取附件…':busy?'正在生成…':'';model.title=connectionLabel(getConnection());modelPicker?.refresh(busy);
    send.hidden=busy;stop.hidden=!busy;send.disabled=reading>0;plus.disabled=busy;input.disabled=false;
  }
  async function add(file){if(attachments.length>=5)throw Error('每条消息最多 5 个附件');const item=await readAttachment(file);if(attachments.length>=5)throw Error('每条消息最多 5 个附件');if(attachments.filter(a=>a.image).length+(item.image?1:0)>2)throw Error('每条消息最多 2 张图片');if(attachments.reduce((s,a)=>s+(a.text?.length||0),0)+(item.text?.length||0)>65000)throw Error('附件文本总计不能超过 65000 字符，请拆成多次发送');attachments.push(item);render();}
  async function addMany(files){reading++;render();try{for(const file of files)try{await add(file);}catch(e){toast(file.name+'：'+e.message);}}finally{reading--;render();}}
  picker.onchange=async()=>{await addMany([...picker.files]);picker.value='';};
  plus.onclick=()=>{menu.hidden=!menu.hidden;plus.setAttribute('aria-expanded',String(!menu.hidden));};
  document.addEventListener('click',e=>{if(!menu.contains(e.target)&&e.target!==plus){menu.hidden=true;plus.setAttribute('aria-expanded','false');}});
  menu.onclick=e=>{const b=e.target.closest('[data-attach-action]');if(!b)return;menu.hidden=true;plus.setAttribute('aria-expanded','false');if(b.dataset.attachAction==='local')picker.click();else showLibrary(b.dataset.attachAction);};
  async function showLibrary(kind){
    const dialog=document.createElement('dialog');dialog.className='chat-attach-dialog';dialog.innerHTML='<div class="chat-attach-heading"><h2></h2><button type="button" aria-label="关闭">×</button></div><input type="search" placeholder="搜索中文名称、英文调用名或文件名" aria-label="搜索附件"><p class="attach-help"></p><div class="chat-attach-list">正在读取…</div>';
    dialog.querySelector('h2').textContent=kind==='skill'?'添加技能':'个人文件';dialog.querySelector('.attach-help').textContent='所选内容会随消息发送给当前模型，仅作为上下文，不自动执行';document.body.append(dialog);dialog.showModal();dialog.onclose=()=>dialog.remove();dialog.querySelector('button').onclick=()=>dialog.close();
    try{
      const catalog=kind==='skill'?await fetch('./catalog.json').then(r=>{if(!r.ok)throw Error('技能目录读取失败');return r.json();}):null;
      const rows=kind==='skill'?catalog.skills:await listFiles();const list=dialog.querySelector('.chat-attach-list'),search=dialog.querySelector('input');
      const renderRows=()=>{list.replaceChildren();const query=search.value.toLowerCase();const matches=rows.filter(r=>JSON.stringify([r.zhName,r.name,r.callName,r.filename,r.description]).toLowerCase().includes(query));for(const row of matches.slice(0,80)){const b=document.createElement('button');b.type='button';b.textContent=kind==='skill'?`${row.zhName||row.name} · $${row.callName||row.id}`:row.filename;b.onclick=async()=>{
        list.querySelectorAll('button').forEach(n=>n.disabled=true);reading++;render();try{
          let blob,name;
          if(kind==='skill'){
            name=(row.callName||row.id)+'.zip';
            if(row.id.startsWith('react-bits-')){const {reactBitsBlob}=await import('./react-bits-download.js?v=20261202-workspace23');blob=await reactBitsBlob(row);}
            else{const response=await fetch('https://files.withwind.cn/api/public-skill/'+encodeURIComponent(row.id));if(!response.ok)throw Error('技能原件加载失败');blob=await response.blob();}
          }else{name=row.filename;blob=await fileBlob(row.id);}
          await add(new File([blob],name,{type:blob.type}));dialog.close();
        }catch(e){dialog.querySelector('.attach-help').textContent=e.message;list.querySelectorAll('button').forEach(n=>n.disabled=false);}finally{reading--;render();}
      };list.append(b);}if(!matches.length)list.textContent='没有找到匹配内容';};search.oninput=renderRows;renderRows();
    }catch(e){dialog.querySelector('.chat-attach-list').textContent=e.message;}
  }
  form.addEventListener('dragover',e=>{e.preventDefault();form.classList.add('is-dragging');});form.addEventListener('dragleave',()=>form.classList.remove('is-dragging'));form.addEventListener('drop',e=>{e.preventDefault();form.classList.remove('is-dragging');if(!busy)addMany([...e.dataTransfer.files]);});
  input.addEventListener('paste',e=>{const files=[...e.clipboardData.files];if(files.length){e.preventDefault();if(!busy)addMany(files);}});
  input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,150)+'px';rememberInput();});
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();form.requestSubmit();}});
  form.onsubmit=e=>{e.preventDefault();if(!busy&&!reading&&(input.value.trim()||attachments.length))onSubmit(input.value.trim());};
  stop.onclick=()=>{controller?.abort();};render();
  return {
    refresh:render,
    get attachments(){return attachments;},
    consume(){const items=attachments;attachments=[];input.value='';input.style.height='auto';rememberInput();render();return items;},
    restore(items,text){attachments=[...items,...attachments].slice(0,5);if(!input.value&&typeof text==='string')input.value=text;rememberInput();render();},
    async run(task){if(busy)return;busy=true;controller=new AbortController();render();try{return await task(controller.signal);}finally{busy=false;controller=null;render();}},
    cancel(){controller?.abort();},
    get busy(){return busy;}
  };
}
