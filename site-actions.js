import {sandbox} from './sandbox.js?v=20261202-workspace23';
import {chapters} from './help-data.js';
const terms = value => String(value||'').toLowerCase().match(/[a-z0-9_-]+|[\u3400-\u9fff]/g)||[];
function score(text,query) {
  const hay=text.toLowerCase(), queryText=query.toLowerCase().trim();
  return (queryText && hay.includes(queryText)?10:0)+[...new Set(terms(query))].reduce((v,t)=>v+(hay.includes(t)?1:0),0);
}
export function resolveSiteTool(tool,catalog,question) {
  if(!tool)return [];
  const query=String(tool.query||question).slice(0,120);
  if(tool.name==='prepare_creation')return [{kind:'create',label:'带着需求去创建',prompt:question.slice(0,4000)}];
  if(tool.name==='find_tutorial'){
    return chapters.flatMap(c=>c.items.map((item,i)=>({kind:'help',label:item.q,id:c.id+'/'+i,score:score(c.title+' '+item.q,query)}))).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,3);
  }
  if(!['find_skill','prepare_download'].includes(tool.name))return [];
  return (catalog?.skills||[]).map(s=>({kind:tool.name==='prepare_download'?'download':'skill',label:s.zhName||s.name,id:s.id,score:score([s.zhName,s.name,s.id,s.category,s.description].join(' '),query)})).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,3);
}
export function appendSiteActions(host, actions,accountId) {
  if(!Array.isArray(actions)||!actions.length)return;
  const list=document.createElement('div');list.className='site-actions';
  for(const item of actions.slice(0,3)){
    const a=document.createElement('a');
    if(item.kind==='help' && /^[a-z0-9]+\/\d+$/.test(item.id))a.href='help.html#'+item.id;
    else if(['skill','download'].includes(item.kind)&&/^[a-z0-9_-]{1,100}$/.test(item.id))a.href='library.html?skill='+encodeURIComponent(item.id);
    else if(item.kind==='create' && accountId){a.href='create.html';a.onclick=()=>sandbox.write('suifeng.handoff',{text:String(item.prompt||'').slice(0,4000),at:Date.now()});}
    else continue;
    a.textContent=(item.kind==='download'?'查看并下载 · ':'')+item.label;list.append(a);
  }
  host.append(list);
}