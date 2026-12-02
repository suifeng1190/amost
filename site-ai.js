import {api}from'./auth-client.js?v=20261202-workspace23';
export const SITE_QWEN={id:'site-qwen',name:'随风 · 千问',model:'',mode:'site',compatible:true,supportsImages:false};
export const siteQwenStatus=()=>api('site-ai/status');
export async function chatWithQwen(messages,{siteContext='',signal}={}){return api('site-ai/chat',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({messages,siteContext})});}
