import {api} from './auth-client.js?v=20261202-workspace23';
import {getSession,isLoggedIn} from './sandbox.js?v=20261202-workspace23';
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const host=document.querySelector('#desk'),form=document.querySelector('#feedback');
if(!isLoggedIn())location.replace('login.html?next='+encodeURIComponent(host?'desk.html':'feedback.html'));
else if(form)form.onsubmit=async e=>{
  e.preventDefault();const button=form.querySelector('button'),note=document.querySelector('#note');
  button.disabled=true;try{await api('feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({note:form.querySelector('textarea').value})});note.textContent='意见已送达站务';form.reset();}
  catch(error){note.textContent=error.message;}finally{button.disabled=false;}
};
else if(!getSession()?.privateCatalogEnabled)host.textContent='仅站长可以查看站务';
else void refresh();
async function refresh(){
  try{
    const data=await api('desk/summary');host.replaceChildren();
    const block=title=>{const section=node('section','');section.className='desk-section';section.append(node('h2',title));host.append(section);return section;};
    const usage=block('使用概况');usage.append(node('p',data.counts.files+' 个文件 · '+Math.round(data.counts.bytes/1024)+' KB'));
    for(const row of data.calls)usage.append(node('p',row.day+' · 千问请求 '+row.calls));
    const labels={library:'完整技能库访问',download:'下载请求',model_error:'千问服务错误',mcp_issue:'生成 MCP 密钥',upload_rejected:'上传检查未通过'};
    for(const row of data.events)usage.append(node('p',(labels[row.kind]||row.kind)+' · 近七天 '+row.total));
    for(const [section,items,kind] of [[block('用户意见'),data.feedback,'resolve'],[block('公开上传审核'),data.files,'unlist']]){
      if(!items.length)section.append(node('p','暂无记录'));
      for(const item of items){
        const row=node('div','');row.className='desk-row';row.append(node('span',new Date(item.at).toLocaleDateString()+' · '+(item.note||item.name)));section.append(row);
        if(item.done){row.append(node('small','已处理'));continue;}
        const b=node('button',kind==='resolve'?'标为已处理':'转为私密');b.onclick=async()=>{
          if(!confirm('确认'+b.textContent+'？'))return;b.disabled=true;
          try{await api('desk/review?'+new URLSearchParams({kind,id:item.id}),{method:'POST'});await refresh();}catch(e){b.disabled=false;row.append(node('span',e.message));}
        };row.append(b);
      }
    }
  }catch(e){host.textContent=e.message;}
}