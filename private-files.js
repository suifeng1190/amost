import {getSession} from './sandbox.js?v=20261202-workspace23';
import {shareLink} from './share.js?v=20261202-workspace23';
import {uploadFile,listFiles,fileBlob} from './auth-client.js?v=20261202-workspace23';
export function mountFileVault(host){
  host.innerHTML='<div class="file-vault-head"><h2>我的文件</h2><label class="outline-button file-upload-label">选择文件<input type="file" id="resource-upload" multiple aria-label="上传文件"></label></div><p class="file-vault-note">代码、文档、ZIP</p><p id="review-status" role="status" aria-live="polite"></p><ul id="my-files"></ul>';
  const owner=getSession()?.privateCatalogEnabled;
  const choice=document.createElement('select');choice.id='file-visibility';choice.setAttribute('aria-label','文件可见性');choice.innerHTML='<option value="private">私密</option><option value="public">公开</option>';choice.hidden=Boolean(owner);host.querySelector('.file-vault-head').append(choice);
  const status=host.querySelector('#review-status'),input=host.querySelector('#resource-upload'),list=host.querySelector('#my-files');
  let refreshing=null;
  async function refresh(){
    if(refreshing)return refreshing;
    refreshing=(async()=>{
      const files=await listFiles();if(!host.isConnected)return;list.replaceChildren();
      for(const file of files){
        const row=document.createElement('li'),label=document.createElement('span'),b=document.createElement('button');
        label.textContent=file.filename+(file.notes?.length?' · '+file.notes.join('，'):'');b.className='outline-button';b.textContent='下载';
        if(file.filename.endsWith('.amost-draft.json')){const resume=document.createElement('a');resume.className='outline-button';resume.textContent='继续编辑';resume.href='create.html?draft='+encodeURIComponent(file.id);row.append(resume);}
        b.onclick=async()=>{b.disabled=true;try{const url=URL.createObjectURL(await fileBlob(file.id));const link=document.createElement('a');link.href=url;link.download=file.filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(error){status.textContent=error.message;}finally{b.disabled=false;}};
        const share=document.createElement('button');share.className='outline-button';share.textContent='转发';share.onclick=async()=>{if(file.visibility!=='public'){status.textContent='这是私密文件，仅你的账号可下载';return;}status.textContent=await shareLink(file.filename,'https://files.withwind.cn/api/public-file/'+file.id);};label.textContent+=file.visibility==='public'?' · 公开':' · 私密';row.append(label,b,share);list.append(row);
      }
      if(!files.length){const empty=document.createElement('li');empty.className='files-empty';empty.textContent='还没有保存的文件';list.append(empty);}
    })().catch(error=>{status.textContent=error.message;}).finally(()=>refreshing=null);
    return refreshing;
  }
  input.onchange=async()=>{
    input.disabled=true;const messages=[];
    for(const file of input.files){
      status.textContent='正在检查 '+file.name;
      try{const row=await uploadFile(file,file.name,'file',owner?'public':choice.value);messages.push(file.name+' · '+(row.notes?.join('，')||'已保存'));}
      catch(error){messages.push(file.name+' · '+error.message);if(error.status===423)break;}
    }
    input.value='';input.disabled=false;status.textContent=messages.join('\n');await refresh();
  };
  refresh();return {refresh};
}
