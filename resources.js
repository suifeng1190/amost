import {requireSession,mountShell} from './shell.js';
import {uploadFile,listFiles,fileBlob,cloudAuth} from './auth-client.js';

if(requireSession()){
  mountShell('resources');
  const status=document.querySelector('#review-status');
  const input=document.querySelector('#resource-upload');
  if(cloudAuth){
    status.textContent='正式站的文件扫描与存储服务尚未接入，请使用本机账号版管理文件';
    input.disabled=true;
  }
  async function refresh(){
    const files=await listFiles();
    const list=document.querySelector('#my-files');
    list.replaceChildren();
    for(const file of files){
      const row=document.createElement('li'), label=document.createElement('span'), button=document.createElement('button');
      label.textContent=file.filename+(file.notes.length?' · '+file.notes.join('，'):'');
      button.className='text-button'; button.textContent='下载';
      button.onclick=async()=>{try{const url=URL.createObjectURL(await fileBlob(file.id));const link=document.createElement('a');link.href=url;link.download=file.filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(err){status.textContent=err.message;}};
      row.append(label,' ',button);list.append(row);
    }
    if(!files.length)list.textContent='还没有保存的文件。';
  }
  input.onchange=async()=>{
    const messages=[];input.disabled=true;
    for(const file of input.files){
      status.textContent='suifeng 正在检查 '+file.name;
      try{const row=await uploadFile(file,file.name);messages.push(file.name+' · '+(row.notes.join('，')||'已扫描并保存'));}
      catch(error){messages.push(file.name+' · '+error.message);if(error.status===423)break;}
    }
    input.value='';input.disabled=false;status.textContent=messages.join('\n');
    await refresh().catch(error=>status.textContent=error.message);
  };
  refresh().catch(error=>status.textContent=error.message);
}
