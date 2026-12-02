export function draftDocument(state){return {name:state.name,language:state.language,mode:state.mode,code:state.code,skillmd:state.skillmd};}
export function validateDraft(raw,languages){
  if(!raw||raw.format!=='amost-draft/1'||!raw.document||typeof raw.document!=='object')throw Error('这不是创建页草稿文件');
  const d=raw.document;
  if(typeof d.name!=='string'||d.name.length>60||!languages.some(l=>l.id===d.language)||!['code','skillmd'].includes(d.mode)||typeof d.code!=='string'||typeof d.skillmd!=='string'||new Blob([d.code,d.skillmd]).size>1024*1024)throw Error('草稿内容、语言或大小不符合要求');
  return draftDocument(d);
}
export function parseGenerated(answer,mode,language){
  let value;try{value=JSON.parse(answer.trim().replace(/^```(?:json)?\s*|\s*```$/g,''));}catch{}
  if(value&&typeof value.code==='string'&&value.code.trim())return {code:value.code,mode:['code','skillmd'].includes(value.mode)?value.mode:mode,language:value.language||language,explanation:typeof value.explanation==='string'?value.explanation:'已生成内容'};
  const blocks=[...answer.matchAll(/```([^\n`]*)\n([\s\S]*?)```/g)];if(!blocks.length)return null;
  const aliases={python:['python','py'],javascript:['javascript','js','jsx'],typescript:['typescript','ts','tsx'],html:['html','css'],cpp:['cpp','c++'],csharp:['csharp','cs'],shell:['bash','shell','sh']};
  const desired=mode==='skillmd'?['markdown','md']:aliases[language]||[language];
  const block=blocks.find(b=>desired.includes(b[1].trim().toLowerCase()))||blocks[0];
  return {code:block[2].replace(/\n$/,''),mode,language:block[1].trim()||language,explanation:blocks.length>1?'已写入主文件，其他文件保留在回答中':'已写入编辑区',multiple:blocks.length>1};
}
