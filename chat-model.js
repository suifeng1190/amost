import {CONNECTORS} from './suifeng.js?v=20261202-workspace23';
// Saved connections may use custom IDs or predate the mode field.
export function activeConnection(connections,id){
  const saved=connections.find(c=>c.id===id);if(!saved)return null;
  const preset=CONNECTORS.find(c=>c.id===saved.id);
  return {...preset,...saved,mode:saved.mode||preset?.mode||'api',compatible:saved.compatible??preset?.compatible??false};
}
export function remoteProblem(conn){
  if(!conn)return '';
  if(conn.mode==='site')return '';
  if(conn.mode==='plugin')return '这个接入是客户端插件，不能在网页中调用，请选择 API 模型';
  if(!conn.compatible)return '当前接口不是 OpenAI 兼容协议，请选择兼容 API';
  if(!conn.endpoint||!conn.model||!conn.key)return '模型配置不完整，请填写接口、模型和密钥';
  return '';
}
export function connectionLabel(conn){return conn?`${conn.name||'已接入模型'}${conn.model?' · '+conn.model:''}`:'suifeng · OpenClaw';}
export function attachmentContent(text,attachments,connection){
  if(attachments.some(a=>a.image)&&!connection?.supportsImages)throw Error('当前模型未启用图片输入，请在模型接入设置中勾选「支持图片输入」，并确认模型具备视觉能力');
  const context=attachments.filter(a=>!a.image).map(a=>`\n\n<attachment name=${JSON.stringify(a.name)}>\n${a.text}\n</attachment>`).join('');
  const content=(text||'请分析这些附件')+context;
  const images=attachments.filter(a=>a.image);return images.length?[{type:'text',text:content},...images.map(a=>({type:'image_url',image_url:{url:a.image}}))]:content;
}
