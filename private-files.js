import {uploadFile,listFiles,fileBlob} from './auth-client.js';
export function mountFileVault(host){
  host.innerHTML='<div class="file-vault-head"><h2>我的文件</h2><label class="outline-button file-upload-label">选择文件<input type="file" id="resource-upload" multiple aria-label="上传文件"></label></div><p class="file-vault-note">代码、文档、ZIP</p><p id="review-status" role="status" aria-live="polite"></p><ul id="my-files"></ul>';
  const status=host.querySelector('#review-status'),input=host.querySelector('#resource-upload'),list=host.querySelector('#my-files');
  let refreshing=null;
  async function refresh(){
    if(refreshing)return refreshing;
    refreshing=(async()=>{
      const files=await listFiles();if(!host.isConnected)return;list.replaceChildren();
      for(const file of files){
        const row=document.createElement('li'),label=document.createElement('span'),b=document.createElement('button');
        label.textContent=file.filename+(file.notes?.length?' · '+file.notes.join('，'):'');b.className='outline-button';b.textContent='下载';
        b.onclick=async()=>{b.disabled=true;try{const url=URL.createObjectURL(await fileBlob(file.id));const link=document.createElement('a');link.href=url;link.download=file.filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(error){status.textContent=error.message;}finally{b.disabled=false;}};
        row.append(label,b);list.append(row);
      }
      if(!files.length){const empty=document.createElement('li');empty.className='files-empty';empty.textContent='还没有保存的文件';list.append(empty);}
    })().catch(error=>{status.textContent=error.message;}).finally(()=>refreshing=null);
    return refreshing;
  }
  input.onchange=async()=>{
    input.disabled=true;const messages=[];
    for(const file of input.files){
      status.textContent='正在检查 '+file.name;
      try{const row=await uploadFile(file,file.name);messages.push(file.name+' · '+(row.notes?.join('，')||'已保存'));}
      catch(error){messages.push(file.name+' · '+error.message);if(error.status===423)break;}
    }
    input.value='';input.disabled=false;status.textContent=messages.join('\n');await refresh();
  };
  refresh();return {refresh};
}
