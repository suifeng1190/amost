const ALLOWED=new Set(['api.deepseek.com','api.openai.com','api.moonshot.cn','api.moonshot.ai','dashscope.aliyuncs.com','dashscope-intl.aliyuncs.com','openrouter.ai','api.siliconflow.cn','open.bigmodel.cn','api.hunyuan.cloud.tencent.com','qianfan.baidubce.com','ark.cn-beijing.volces.com']);
function validContent(message){
  if(typeof message.content==='string')return true;
  if(message.role!=='user'||!Array.isArray(message.content)||!message.content.length||message.content.length>4)return false;
  let images=0;return message.content.every(p=>p&&((p.type==='text'&&typeof p.text==='string')||(p.type==='image_url'&&++images<=2&&typeof p.image_url?.url==='string'&&p.image_url.url.length<=350000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.image_url.url))));
}
export async function modelProxy(request,env,account,siteTools){
  if(Number(request.headers.get('Content-Length'))>1048576)return new Response(JSON.stringify({message:'对话内容过长，请减少附件或另开对话'}),{status:413});
  const raw=await request.text();if(new TextEncoder().encode(raw).length>1048576)return new Response(JSON.stringify({message:'对话内容过长，请减少附件或另开对话'}),{status:413});
  let b;try{b=JSON.parse(raw);}catch{return new Response(JSON.stringify({message:'请求格式有误'}),{status:400});}
  let url;try{url=new URL(b.endpoint);}catch{return new Response(JSON.stringify({message:'接口地址有误'}),{status:400});}
  if(url.protocol!=='https:'||!(ALLOWED.has(url.hostname)||/^[a-zA-Z0-9-]+\.(?:cn-beijing|ap-southeast-1|us-east-1|ap-northeast-1)\.maas\.aliyuncs\.com$/.test(url.hostname))||url.port||url.username||url.password||url.search||url.hash)return new Response(JSON.stringify({message:'请选择支持的官方 HTTPS 接口，暂不支持自定义代理域名'}),{status:400});
  if(typeof b.key!=='string'||b.key.length>512||!b.key||typeof b.model!=='string'||b.model.length>160||!b.model||!Array.isArray(b.messages)||!b.messages.length||b.messages.length>24||b.messages.some(m=>!m||!['system','user','assistant'].includes(m.role)||!validContent(m)))return new Response(JSON.stringify({message:'模型、密钥或消息格式有误'}),{status:400});
  const minute=Math.floor(Date.now()/60000),rateKey='model-rate:'+account+':'+minute;
  const n=Number(await env.DATA.get(rateKey)||0);if(n>=12)return new Response(JSON.stringify({message:'请求过于频繁，请稍后重试'}),{status:429});
  await env.DATA.put(rateKey,String(n+1),{expirationTtl:120});
  url.pathname=url.pathname.replace(/\/+$/,'').replace(/\/chat\/completions$/,'')+'/chat/completions';
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),90000),cancel=()=>controller.abort();
  request.signal.addEventListener('abort',cancel,{once:true});if(request.signal.aborted)controller.abort();
  try{
    const response=await fetch(url.href,{method:'POST',redirect:'manual',signal:controller.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+b.key},body:JSON.stringify({model:b.model,messages:b.messages,temperature:0.6,max_tokens:Math.max(256,Math.min(8192,Number.isInteger(b.maxTokens)?b.maxTokens:4096)),stream:false,...(siteTools?{tools:siteTools,tool_choice:"auto"}:{})})});
    if(!response.ok){await response.body?.cancel();return new Response(JSON.stringify({message:response.status===401?'模型密钥无效或已过期':response.status===402?'模型账户余额不足':response.status===429?'模型服务限流，请稍后重试':'模型服务返回错误 '+response.status}),{status:response.status===401?422:502});}
    const data=await response.json();return new Response(JSON.stringify({content:data?.choices?.[0]?.message?.content||data?.choices?.[0]?.text||'',...(siteTools?{siteCall:data?.choices?.[0]?.message?.tool_calls?.[0]?.function}: {})}),{headers:{'Content-Type':'application/json'}});
  }catch(e){return new Response(JSON.stringify({message:controller.signal.aborted?'请求已停止或超时，请重试':'云端连接失败：'+String(e.message||'请求超时').replaceAll(b.key,'[已隐藏]').slice(0,140)}),{status:502});}finally{clearTimeout(timer);request.signal.removeEventListener('abort',cancel);}
}
