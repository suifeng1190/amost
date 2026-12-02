import {listFiles,fileBlob,uploadFile} from './auth-client.js?v=20261202-workspace23';
import {toast} from './nav.js?v=20261202-workspace23';
import {DraftboxClient,inTrash,rootSelection} from './draftbox-model.js?v=20261202-workspace23';
import {createPaperDrag,holdToConfirm} from './draftbox-motion.js?v=20261202-workspace23';
const TEXT=/\.(txt|md|mdx|json|ya?ml|csv|html?|css|jsx?|tsx?|py|java|go|rs|sql|sh|log|xml|toml|ini)$/i;
const icon='<svg viewBox="0 0 32 36" fill="none" aria-hidden="true"><path class="db-bin-lid" d="M5 8h22M12 8V4h8v4"/><path d="m7 11 2 20h14l2-20M13 15v11m6-11v11"/></svg>';
const button=(text,fn,cls='db-button')=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.className=cls;if(fn)b.onclick=fn;return b;};
const bytes=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':n>=1024?Math.round(n/1024)+' KB':n+' B';
function kind(name){const ext=name.split('.').pop().toLowerCase();return {ext:ext===name.toLowerCase()?'FILE':ext.slice(0,9).toUpperCase(),group:/\.(png|jpe?g|gif|webp|svg)$/i.test(name)?'image':/\.(mp4|webm|mov|mp3|wav|ogg|m4a)$/i.test(name)?'media':/\.(zip|7z|rar)$/i.test(name)?'archive':TEXT.test(name)?'code':/\.(pdf|docx?|pptx?|xlsx?)$/i.test(name)?'document':'other'};}
function folderVisual(count){const visual=document.createElement('div');visual.className='db-visual db-folder';visual.innerHTML='<i class="db-folder-back"></i><i class="db-folder-sheet sheet-one"></i><i class="db-folder-sheet sheet-two"></i><i class="db-folder-sheet sheet-three"></i><i class="db-folder-front"></i>';const c=document.createElement('span');c.className='db-folder-count';c.textContent=count;visual.append(c);return visual;}
function fileVisual(node){const {ext,group}=kind(node.name),v=document.createElement('div');v.className='db-visual db-paper paper-'+group;const type=document.createElement('strong');type.textContent=ext;const lines=document.createElement('i');lines.className='db-paper-lines';const symbol=document.createElement('span');symbol.className='db-paper-symbol';symbol.textContent={image:'◈',media:'▷',archive:'ZIP',code:'{ }',document:'Aa',other:'◇'}[group];v.append(type,lines,symbol);return v;}
export async function mountDraftbox(host){
  const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href=new URL('./draftbox.css?v=20261201-box6',import.meta.url).href;document.head.append(stylesheet);
  host.className='draftbox-surface';host.innerHTML='<header class="db-heading"><div class="db-title"><button type="button" id="db-back" class="db-button" aria-label="返回资源转盘">←</button><div><p>YOUR PRIVATE WORKSPACE</p><h2>我的草稿箱</h2></div></div><div class="db-main-tools"><label class="db-search"><span aria-hidden="true">⌕</span><input id="db-search" type="search" placeholder="搜索文件与文件夹" aria-label="搜索草稿箱"></label><button type="button" id="db-recycle" class="db-button">回收站</button><button type="button" id="db-bin" class="db-bin" aria-label="拖入并长按确认删除">'+icon+'<span class="db-bin-label">拖到这里</span></button></div></header><div class="db-toolbar"><div class="db-create-tools"><button type="button" id="db-new-folder" class="db-button">新建文件夹</button><button type="button" id="db-new-file" class="db-button">新建文本</button><button type="button" id="db-import" class="db-button db-primary">导入文件</button><button type="button" id="db-import-folder" class="db-button">导入文件夹</button><button type="button" id="db-vault" class="db-button">个人文件</button></div><div class="db-selection-tools"><label><input id="db-select-mode" type="checkbox"> 多选</label><button type="button" id="db-select-all" class="db-button">全选</button><button type="button" id="db-rename" class="db-button">重命名</button><button type="button" id="db-move" class="db-button">移动到</button><button type="button" id="db-download" class="db-button">下载</button><button type="button" id="db-open" class="db-button">打开</button><button type="button" id="db-restore" class="db-button" hidden>恢复</button></div></div><div class="db-location"><nav id="db-breadcrumb" aria-label="草稿箱路径"></nav><select id="db-sort" aria-label="草稿箱排序"><option value="updated">最近修改</option><option value="name">名称</option><option value="kind">类型</option></select></div><div class="db-drop-note" id="db-drop-note" role="status" aria-live="polite">正在读取云端草稿箱…</div><div id="db-grid" class="db-grid" role="listbox" aria-label="文件和文件夹" aria-multiselectable="true"></div><footer class="db-foot"><span id="db-summary"></span><span id="db-save-state" role="status" aria-live="polite"></span></footer><button type="button" id="db-cancel-delete" class="db-cancel-delete" hidden>取消删除</button><p class="sr-only" id="db-key-help">单击选择，双击或按 Enter 打开。按空格抓起所选项目，再到垃圾桶按 Enter 放下，长按空格确认；Escape 取消。</p><input id="db-file-input" type="file" multiple hidden><input id="db-folder-input" type="file" multiple webkitdirectory hidden>';
  const $=id=>host.querySelector('#'+id),grid=$('db-grid'),bin=$('db-bin'),selected=new Set();let current=null,query='',trash=false,multi=false,importing=false,loading=false,drag=null,pendingDelete=null,keyGrab=false,suppressClick=0,lastRange=null,loaded=false;
  const client=new DraftboxClient(p=>{$('db-save-state').textContent=p?'正在保存到云端…':loaded?'已同步云端':'';host.dataset.busy=String(Boolean(p));});
  const items=()=>client.document?.items||[];
  const busy=()=>Boolean(client.pending||importing||loading);
  const nodeOf=id=>items().find(n=>n.id===id);
  function status(text){$('db-drop-note').textContent=text;}
  function rows(){const q=query.toLowerCase();return items().filter(n=>trash?(n.deletedAt&&!inTrash(items(),nodeOf(n.parent))):!inTrash(items(),n)&&(q?n.name.toLowerCase().includes(q):n.parent===current)).sort((a,b)=>{
    if(a.type!==b.type)return a.type==='folder'?-1:1;
    return $('db-sort').value==='name'?a.name.localeCompare(b.name,'zh-CN'):$('db-sort').value==='kind'?kind(a.name).group.localeCompare(kind(b.name).group)||a.name.localeCompare(b.name,'zh-CN'):b.updatedAt-a.updatedAt;
  });}
  function selectedNodes(){return rows().filter(n=>selected.has(n.id));}
  function selectionChanged(){
    for(const card of grid.querySelectorAll('[data-node]')){const picked=selected.has(card.dataset.node);card.classList.toggle('is-selected',picked);card.setAttribute('aria-selected',String(picked));card.querySelector('input').checked=picked;}
    $('db-summary').textContent=rows().length+' 个项目'+(selected.size?' · 已选 '+selected.size+' 个':'');
    $('db-rename').disabled=selected.size!==1||trash;$('db-move').disabled=!selected.size||trash;$('db-download').disabled=!selected.size||trash;$('db-open').disabled=selected.size!==1||trash;$('db-restore').disabled=!selected.size;
  }
  function setSelection(id,event={}){
    if(event.shiftKey&&lastRange){const list=rows().map(n=>n.id),a=list.indexOf(lastRange),b=list.indexOf(id);if(a>=0&&b>=0)list.slice(Math.min(a,b),Math.max(a,b)+1).forEach(n=>selected.add(n));}
    else if(multi||event.ctrlKey||event.metaKey){if(selected.has(id))selected.delete(id);else selected.add(id);lastRange=id;}
    else{selected.clear();selected.add(id);lastRange=id;}selectionChanged();
  }
  function render(){
    if(current&&(!nodeOf(current)||inTrash(items(),nodeOf(current))))current=null;
    const visible=rows(),ids=new Set(visible.map(n=>n.id));for(const id of selected)if(!ids.has(id))selected.delete(id);
    host.classList.toggle('db-trash-view',trash);host.classList.toggle('db-multi',multi);$('db-restore').hidden=!trash;$('db-recycle').textContent=trash?'返回草稿箱':'回收站';
    host.querySelector('.db-create-tools').hidden=trash;
    const crumbs=$('db-breadcrumb');crumbs.replaceChildren();const root=button(trash?'回收站':'草稿箱',()=>{current=null;query='';$('db-search').value='';render();},'db-crumb');crumbs.append(root);
    if(!trash){const parents=[];let n=nodeOf(current),seen=new Set();while(n&&!seen.has(n.id)){seen.add(n.id);parents.unshift(n);n=nodeOf(n.parent);}for(const p of parents){const slash=document.createElement('span');slash.textContent='/';const b=button(p.name,()=>{current=p.id;query='';$('db-search').value='';render();},'db-crumb');crumbs.append(slash,b);}}
    grid.replaceChildren();
    for(const node of visible){
      const card=document.createElement('article');card.className='db-node';card.dataset.node=node.id;card.dataset.type=node.type;card.tabIndex=0;card.setAttribute('role','option');card.setAttribute('aria-label',node.name+(node.type==='folder'?'，文件夹':'，文件'));card.setAttribute('aria-describedby','db-key-help');
      const check=document.createElement('input');check.type='checkbox';check.className='db-item-check';check.setAttribute('aria-label','选择 '+node.name);check.onchange=()=>{if(check.checked)selected.add(node.id);else selected.delete(node.id);selectionChanged();};
      const count=items().filter(n=>n.parent===node.id&&(trash?!n.deletedAt:!inTrash(items(),n))).length;
      const visual=node.type==='folder'?folderVisual(count):fileVisual(node);const name=document.createElement('strong');name.className='db-node-name';name.textContent=node.name;const detail=document.createElement('span');detail.className='db-node-meta';detail.textContent=node.type==='folder'?count+' 个项目':bytes(node.size||0)+' · '+kind(node.name).ext;
      card.append(check,visual,name,detail);
      card.onclick=e=>{if(performance.now()<suppressClick||e.target===check)return;setSelection(node.id,e);};
      card.ondblclick=e=>{if(e.target===check||trash||busy()||pendingDelete)return;open(node);};
      card.onkeydown=e=>{if(e.target!==card)return;if(e.key==='Enter'&&!trash){e.preventDefault();open(node);}if(e.key===' '){e.preventDefault();if(!selected.has(node.id)){selected.clear();selected.add(node.id);selectionChanged();}if(!trash&&!busy()){keyGrab=true;bin.classList.add('is-expanded');bin.setAttribute('aria-label','按 Enter 放下所选项目，再长按空格确认');status('已抓起 '+selected.size+' 个项目，Tab 到垃圾桶并按 Enter 放下');}}};
      card.onpointerdown=e=>beginPointer(e,node,card);grid.append(card);
    }
    if(!visible.length){const empty=document.createElement('div');empty.className='db-empty';empty.innerHTML='<span aria-hidden="true">▱</span><p></p>';empty.querySelector('p').textContent=trash?'回收站是空的':query?'没有匹配的文件':'把文件拖进来，或新建一个文件夹';grid.append(empty);}
    selectionChanged();
  }
  async function mutation(op){if(busy())return false;try{await client.mutate(op);render();status('');return true;}catch(error){status(error.message);toast(error.message);return false;}}
  async function refresh(){
    if(loading||client.pending||importing)return;loading=true;status('正在读取云端草稿箱…');
    try{await client.load();
      // Existing create-page drafts become regular private draftbox entries.
      const files=await listFiles();for(const file of files.filter(f=>f.visibility==='private'&&f.filename.endsWith('.amost-draft.json'))){if(!items().some(n=>n.fileId===file.id))try{await client.mutate({type:'link',fileId:file.id,parent:null});}catch(error){if(!error.message.includes('已在草稿箱'))throw error;}}
      loaded=true;render();status('');$('db-save-state').textContent='已同步云端';
    }catch(error){status(error.message+' · 可点击刷新重试');$('db-save-state').textContent='读取失败';}finally{loading=false;}
  }
  function showDialog(title){const dialog=document.createElement('dialog');dialog.className='db-dialog';const head=document.createElement('h2');head.textContent=title;const content=document.createElement('div');content.className='db-dialog-content';const error=document.createElement('p');error.className='db-dialog-error';error.setAttribute('role','status');const actions=document.createElement('div');actions.className='db-dialog-actions';actions.append(button('取消',()=>dialog.close()));dialog.append(head,content,error,actions);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();return {dialog,content,error,actions};}
  async function promptName(title,value,action){if(busy())return;const ui=showDialog(title),input=document.createElement('input');input.value=value;input.maxLength=128;input.setAttribute('aria-label','名称');ui.content.append(input);const submit=button('保存',async()=>{submit.disabled=true;try{await action(input.value);ui.dialog.close();render();}catch(e){ui.error.textContent=e.message;}finally{submit.disabled=false;}},'db-button db-primary');ui.actions.append(submit);input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit.click();}};input.focus();input.select();}
  $('db-new-folder').onclick=()=>promptName('新建文件夹','新建文件夹',name=>client.mutate({type:'mkdir',name,parent:current}));
  $('db-rename').onclick=()=>{const n=selectedNodes()[0];if(n&&!trash)promptName('重命名',n.name,name=>client.mutate({type:'rename',id:n.id,name}));};
  $('db-new-file').onclick=()=>{
    if(busy()||trash)return;const ui=showDialog('新建文本文件'),name=document.createElement('input'),area=document.createElement('textarea');name.value='未命名.txt';name.maxLength=128;name.setAttribute('aria-label','文件名');area.setAttribute('aria-label','文件内容');area.placeholder='写一点想法、Markdown 或代码';ui.content.append(name,area);const save=button('保存到草稿箱',async()=>{
      if(!area.value.trim()){ui.error.textContent='请先写一点内容';return;}save.disabled=true;try{const result=await uploadFile(new Blob([area.value],{type:'text/plain'}),name.value,'draft','private');await client.mutate({type:'link',fileId:result.id,parent:current});ui.dialog.close();render();toast('已保存到云端');}catch(e){ui.error.textContent=e.message;}finally{save.disabled=false;}
    },'db-button db-primary');ui.actions.append(save);area.focus();
  };
  async function importEntries(entries){
    if(busy()||trash)return;if(entries.length>500){toast('一次最多导入 500 个文件');return;}importing=true;const failures=[],target=current,folders=new Map([['',target]]);let done=0;
    try{for(const entry of entries){const file=entry.file||entry,path=entry.path||file.webkitRelativePath||file.name,parts=path.replace(/\\/g,'/').split('/');if(parts.some(p=>p==='..'||!p)){failures.push(file.name+'：路径有误');continue;}
      try{
        let parent=target,prefix='';for(const part of parts.slice(0,-1)){prefix+=(prefix?'/':'')+part;if(folders.has(prefix)){parent=folders.get(prefix);continue;}const existing=items().find(n=>n.type==='folder'&&n.parent===parent&&n.name===part&&!inTrash(items(),n));if(existing)parent=existing.id;else{const result=await client.mutate({type:'mkdir',name:part,parent});parent=result.affected[0];}folders.set(prefix,parent);}
        status('正在导入 '+(done+1)+' / '+entries.length+' · '+file.name);const saved=await uploadFile(file,file.name,'draft','private');await client.mutate({type:'link',fileId:saved.id,parent});done++;
      }catch(e){failures.push(file.name+'：'+e.message);}
    }}finally{importing=false;render();status('已导入 '+done+' 个文件'+(failures.length?'\n'+failures.join('\n'):''));$('db-save-state').textContent='已同步云端';}
  }
  $('db-import').onclick=()=>{if(!busy()&&!trash)$('db-file-input').click();};$('db-import-folder').onclick=()=>{if(!busy()&&!trash)$('db-folder-input').click();};
  $('db-file-input').onchange=async e=>{await importEntries([...e.target.files]);e.target.value='';};$('db-folder-input').onchange=$('db-file-input').onchange;
  $('db-vault').onclick=async()=>{
    if(busy()||trash)return;const ui=showDialog('从个人文件导入'),list=document.createElement('div');list.className='db-vault-list';list.textContent='正在读取…';ui.content.append(list);try{const files=(await listFiles()).filter(f=>f.visibility==='private'&&!items().some(n=>n.fileId===f.id));list.replaceChildren();for(const file of files){const b=button(file.filename,async()=>{b.disabled=true;try{await client.mutate({type:'link',fileId:file.id,parent:current});b.remove();render();}catch(e){b.disabled=false;ui.error.textContent=e.message;}});list.append(b);}if(!files.length)list.textContent='暂无未归档的私密文件';}catch(e){ui.error.textContent=e.message;list.textContent='';}
  };
  async function moveDialog(){if(busy()||trash||!selected.size)return;const ids=rootSelection(items(),[...selected]),ui=showDialog('移动到文件夹'),list=document.createElement('div');list.className='db-vault-list';ui.content.append(list);for(const destination of [null,...items().filter(n=>n.type==='folder'&&!inTrash(items(),n))]){const b=button(destination?destination.name:'草稿箱根目录',async()=>{b.disabled=true;try{await client.mutate({type:'move',ids,parent:destination?.id||null});ui.dialog.close();render();}catch(e){ui.error.textContent=e.message;b.disabled=false;}});list.append(b);}}
  $('db-move').onclick=moveDialog;
  async function download(node){try{const blob=await fileBlob(node.fileId),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=node.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(error){toast(error.message);}}
  $('db-download').onclick=async()=>{
    const roots=rootSelection(items(),[...selected]).map(nodeOf);if(!roots.length||busy()||trash)return;if(roots.length===1&&roots[0].type==='file')return download(roots[0]);
    const downloadButton=$('db-download');downloadButton.disabled=true;status('正在打包所选项目…');
    try{
      const {default:JSZip}=await import('./vendor/zip.js');const zip=new JSZip(),used=new Set();
      function unique(path){let result=path,n=2;while(used.has(result.toLowerCase())){const dot=path.lastIndexOf('.');result=dot>path.lastIndexOf('/')?path.slice(0,dot)+' ('+(n++)+')'+path.slice(dot):path+' ('+(n++)+')';}used.add(result.toLowerCase());return result;}
      async function add(node,prefix=''){const path=unique(prefix+node.name);if(node.type==='folder'){zip.folder(path);for(const child of items().filter(n=>n.parent===node.id&&!inTrash(items(),n)))await add(child,path+'/');}else zip.file(path,await(await fileBlob(node.fileId)).arrayBuffer());}
      for(const n of roots)await add(n);const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='草稿箱-'+new Date().toISOString().slice(0,10)+'.zip';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status('已打包 '+roots.length+' 个所选项目');
    }catch(error){status('打包失败：'+error.message);}finally{selectionChanged();}
  };
  async function open(node){
    if(trash||pendingDelete||busy())return;if(node.type==='folder'){current=node.id;query='';$('db-search').value='';selected.clear();render();grid.scrollTop=0;return;}
    const ui=showDialog(node.name);ui.actions.prepend(button('下载',()=>download(node)));ui.content.textContent='正在读取…';
    try{const blob=await fileBlob(node.fileId);if(!ui.dialog.isConnected)return;ui.content.replaceChildren();
      if(node.name.endsWith('.amost-draft.json')){const link=document.createElement('a');link.className='db-button db-primary';link.href='create.html?draft='+encodeURIComponent(node.fileId);link.textContent='在创建页继续编辑';ui.actions.prepend(link);}
      if(/\.(png|jpe?g|gif|webp)$/i.test(node.name)){const img=document.createElement('img');img.alt=node.name;const url=URL.createObjectURL(blob);img.src=url;ui.content.append(img);ui.dialog.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true});}
      else if(/\.(mp4|webm|mp3|wav|ogg|m4a)$/i.test(node.name)){const media=document.createElement(/\.(mp3|wav|ogg|m4a)$/i.test(node.name)?'audio':'video');media.controls=true;const url=URL.createObjectURL(blob);media.src=url;ui.content.append(media);ui.dialog.addEventListener('close',()=>{media.pause();media.removeAttribute('src');URL.revokeObjectURL(url);},{once:true});}
      else if(TEXT.test(node.name)){const pre=document.createElement('pre');const raw=await blob.text();pre.textContent=raw.slice(0,200000)+(raw.length>200000?'\n[预览已节选，下载可获取完整文件]':'');ui.content.append(pre);}
      else{const hint=document.createElement('p');hint.textContent='此文件已保存，可下载到对应应用中打开';ui.content.append(hint);}
    }catch(error){ui.content.textContent=error.message;}
  }
  $('db-open').onclick=()=>{const n=selectedNodes()[0];if(n)open(n);};
  $('db-search').oninput=e=>{query=e.target.value;render();};$('db-sort').onchange=render;
  $('db-select-mode').onchange=e=>{multi=e.target.checked;host.classList.toggle('db-multi',multi);};$('db-select-all').onclick=()=>{const all=rows();if(all.every(n=>selected.has(n.id)))selected.clear();else all.forEach(n=>selected.add(n.id));selectionChanged();};
  $('db-recycle').onclick=()=>{cancelDelete();trash=!trash;query='';$('db-search').value='';selected.clear();render();};$('db-restore').onclick=()=>mutation({type:'restore',ids:rootSelection(items(),[...selected])});
  $('db-back').onclick=()=>{cancelDelete();window.dispatchEvent(new CustomEvent('draftbox-back'));};
  // Pointer drag keeps every selected sheet in the crumple stack, with the count visible.
  function beginPointer(event,node,card){
    if(event.button!==0||event.target.closest('input,button')||trash||busy()||pendingDelete)return;
    const origin={x:event.clientX,y:event.clientY},pointer=event.pointerId;let started=false;
    const move=e=>{
      if(e.pointerId!==pointer)return;
      if(!started&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>8){started=true;suppressClick=performance.now()+500;status('');if(!selected.has(node.id)){selected.clear();selected.add(node.id);selectionChanged();}const ids=rootSelection(items(),[...selected]);drag={ids,card,ghost:createPaperDrag(ids.map(nodeOf),e.clientX,e.clientY),overAt:0,armed:false,frame:0,pointer};host.classList.add('db-dragging');bin.classList.add('is-expanded');document.body.classList.add('db-no-select');for(const id of ids)grid.querySelector('[data-node="'+id+'"]')?.classList.add('is-dragging');}
      if(!started||!drag)return;e.preventDefault();const r=bin.getBoundingClientRect(),near=e.clientX>=r.left-8&&e.clientX<=r.right+8&&e.clientY>=r.top-8&&e.clientY<=r.bottom+8;
      drag.ghost.move(e.clientX,e.clientY,near);bin.classList.toggle('is-over',near);
      if(near&&!drag.overAt){drag.overAt=performance.now();const tick=now=>{if(!drag||!drag.overAt)return;const p=Math.min(1,(now-drag.overAt)/1300);bin.style.setProperty('--hold',String(p));drag.armed=p>=1;bin.querySelector('.db-bin-label').textContent=drag.armed?'松手放入回收站':'停留以确认';if(!drag.armed)drag.frame=requestAnimationFrame(tick);};drag.frame=requestAnimationFrame(tick);}
      if(!near){cancelAnimationFrame(drag.frame);drag.overAt=0;drag.armed=false;bin.style.setProperty('--hold','0');bin.querySelector('.db-bin-label').textContent='拖到这里';}
      for(const item of grid.querySelectorAll('.is-drop-target'))item.classList.remove('is-drop-target');
      if(!near){const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.db-node[data-type=folder]');if(target&&!drag.ids.includes(target.dataset.node))target.classList.add('is-drop-target');}
    };
    const finish=async(e,cancel=false)=>{
      if(e.pointerId!==pointer)return;window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',canceled);
      if(!started||!drag)return;const snapshot=drag;drag=null;cancelAnimationFrame(snapshot.frame);suppressClick=performance.now()+500;document.body.classList.remove('db-no-select');host.classList.remove('db-dragging');
      const target=grid.querySelector('.is-drop-target');target?.classList.remove('is-drop-target');
      if(!cancel&&bin.classList.contains('is-over')){pendingDelete=snapshot;host.classList.add('db-pending-delete');bin.classList.add('is-expanded');bin.style.setProperty('--hold','0');bin.querySelector('.db-bin-label').textContent='长按确认';$('db-cancel-delete').hidden=false;status('将 '+snapshot.ids.length+' 个项目放入回收站，长按垃圾桶确认');if(snapshot.armed)await commitTrash();else bin.focus({preventScroll:true});}
      else{bin.classList.remove('is-expanded','is-over');bin.style.setProperty('--hold','0');await snapshot.ghost.settle(snapshot.card);for(const id of snapshot.ids)grid.querySelector('[data-node="'+id+'"]')?.classList.remove('is-dragging');if(!cancel&&target)await mutation({type:'move',ids:snapshot.ids,parent:target.dataset.node});}
    };
    const up=e=>finish(e),canceled=e=>finish(e,true);window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',up);window.addEventListener('pointercancel',canceled);
  }
  async function commitTrash(){
    if(!pendingDelete||busy())return;const target=pendingDelete;pendingDelete=null;$('db-cancel-delete').hidden=true;hold.cancel();
    const ok=await mutation({type:'trash',ids:target.ids});await target.ghost.settle(ok?bin:target.card,ok);host.classList.remove('db-pending-delete');bin.classList.remove('is-expanded','is-over');bin.style.setProperty('--hold','0');bin.querySelector('.db-bin-label').textContent='拖到这里';if(ok){selected.clear();render();status('已放入回收站，可恢复');}else render();
  }
  function cancelDelete(){
    hold?.cancel();keyGrab=false;const existing=pendingDelete;pendingDelete=null;if(existing){void existing.ghost.settle(existing.card);status('');}
    host.classList.remove('db-pending-delete');bin.classList.remove('is-expanded','is-over');bin.style.setProperty('--hold','0');$('db-cancel-delete').hidden=true;bin.querySelector('.db-bin-label').textContent='拖到这里';for(const n of grid.querySelectorAll('.is-dragging'))n.classList.remove('is-dragging');
  }
  const hold=holdToConfirm(bin,()=>void commitTrash(),{enabled:()=>Boolean(pendingDelete)&&!busy()});
  bin.addEventListener('keydown',e=>{if(keyGrab&&e.key==='Enter'){e.preventDefault();keyGrab=false;const ids=rootSelection(items(),[...selected]);if(!ids.length)return;const r=bin.getBoundingClientRect();pendingDelete={ids,card:grid.querySelector('[data-node="'+ids[0]+'"]'),ghost:createPaperDrag(ids.map(nodeOf),r.left+r.width/2,r.top+r.height/2)};host.classList.add('db-pending-delete');$('db-cancel-delete').hidden=false;bin.querySelector('.db-bin-label').textContent='长按确认';status('长按空格确认放入回收站');}});
  bin.onclick=()=>{if(!pendingDelete)toast('将文件或文件夹拖到这里，再长按确认');};$('db-cancel-delete').onclick=cancelDelete;
  window.addEventListener('keydown',e=>{if(host.hidden)return;if(e.key==='Escape'){
    if(drag){const active=drag;drag=null;cancelAnimationFrame(active.frame);void active.ghost.settle(active.card);host.classList.remove('db-dragging');document.body.classList.remove('db-no-select');}cancelDelete();
  }});
  // Native directory drops preserve paths, with bounded traversal and no file execution.
  async function collectFiles(transfer){
    const result=[];
    async function visit(entry,prefix=''){
      if(result.length>=500)throw Error('一次最多导入 500 个文件');
      if(entry.isFile){const file=await new Promise((resolve,reject)=>entry.file(resolve,reject));result.push({file,path:prefix+file.name});}
      else if(entry.isDirectory){const reader=entry.createReader();let batch;do{batch=await new Promise((resolve,reject)=>reader.readEntries(resolve,reject));for(const child of batch)await visit(child,prefix+entry.name+'/');}while(batch.length);}
    }
    const entries=[...transfer.items].filter(i=>i.kind==='file').map(i=>i.webkitGetAsEntry?.());if(entries.some(Boolean)){for(const entry of entries)if(entry)await visit(entry);}else return [...transfer.files];return result;
  }
  host.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();host.classList.add('db-external-drop');}});host.addEventListener('dragleave',e=>{if(!host.contains(e.relatedTarget))host.classList.remove('db-external-drop');});host.addEventListener('drop',async e=>{if(![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();host.classList.remove('db-external-drop');try{await importEntries(await collectFiles(e.dataTransfer));}catch(error){toast(error.message);}});
  window.addEventListener('beforeunload',e=>{if(client.pending||importing){e.preventDefault();e.returnValue='';}});
  window.addEventListener('pagehide',()=>{drag?.ghost.dispose();pendingDelete?.ghost.dispose();});
  const reload=button('刷新',()=>void refresh());host.querySelector('.db-main-tools').prepend(reload);await refresh();
  return {refresh,suspend:cancelDelete};
}
