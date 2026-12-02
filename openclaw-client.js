import {api} from './auth-client.js?v=20261202-workspace23';
import {sandbox} from './sandbox.js?v=20261202-workspace23';
import {loadSkillCollections} from './collection-sidebar.js?v=20261202-workspace23';
let collectionIndex,collectionRows=[];
export async function siteAnswer(text,catalog){
 if(/政治|政党|选举|执政|政权|地缘政治|总统|总理|\bpolitic|\belection/i.test(text))return '本站暂不讨论政治问题，可以聊科学、历史文化、生活或代码';
 if(/今天几号|现在几点|当前日期|今天.*星期/.test(text))return '北京时间：'+new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'full',timeStyle:'short'}).format(new Date());
 if(!/技能|skill|clawhub|openclaw|安装|下载|查找|搜索/i.test(text))return null;
 const query=text.toLowerCase().replace(/请|帮我|查找|搜索|找一下|技能|安装|下载|skill/g,' ').trim();
 if(!query)return null;
 const tokens=query.split(/\s+/).filter(Boolean),match=s=>tokens.some(t=>[s.name,s.callName,s.description,...(s.tags||[])].join(' ').toLowerCase().includes(t));
 let rows=(catalog?.skills||[]).filter(match).slice(0,6);
 if(!rows.length){collectionIndex??=loadSkillCollections();const index=await collectionIndex;const added=await index.ensure('all');for(const row of added)collectionRows.push(row);rows=collectionRows.filter(match).slice(0,6);}
 return rows.length?rows.map(s=>`${s.name} · $${s.callName}\n${s.description}`).join('\n\n'):null;
}
function thread(mode){const key='suifeng.openclaw.thread.'+mode;let id=sandbox.read(key,'');if(!id){id=crypto.randomUUID();sandbox.write(key,id);}return id;}
export function resetOpenClawThread(mode='chat'){sandbox.write('suifeng.openclaw.thread.'+mode,crypto.randomUUID());}
export async function runOpenClaw(messages,{mode='chat',code='',language='python',documentMode='code',signal,maxTokens=2048}={}){const response=await api('agent/chat',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:messages.filter(m=>['user','assistant'].includes(m.role)),mode,code,language,document_mode:documentMode,max_tokens:maxTokens,thread:thread(mode),learn:sandbox.read('suifeng.experience.v1',{enabled:false}).enabled===true,search:mode==='chat'})});if(!response.content)throw Error(response.message||'OpenClaw 未返回内容');return response;}
export async function openClawStatus(){try{return await api('agent/status')}catch{return{ready:false,runtime:'openclaw'}}}
