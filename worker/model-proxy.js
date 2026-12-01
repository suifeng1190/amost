const ALLOWED=new Set(['api.deepseek.com','api.openai.com','api.moonshot.cn','api.moonshot.ai','dashscope.aliyuncs.com','api.siliconflow.cn','open.bigmodel.cn','api.hunyuan.cloud.tencent.com']);
export async function modelProxy(request,env,account){
  if(Number(request.headers.get('Content-Length'))>131072)return new Response(JSON.stringify({message:'对话内容过长'}),{status:413});
  const raw=await request.text();if(raw.length>131072)return new Response(JSON.stringify({message:'对话内容过长'}),{status:413});
  let b;try{b=JSON.parse(raw);}catch{return new Response(JSON.stringify({message:'请求格式有误'}),{status:400});}
  let url;try{url=new URL(b.endpoint);}catch{return new Response(JSON.stringify({message:'接口地址有误'}),{status:400});}
  if(url.protocol!=='https:'||!ALLOWED.has(url.hostname)||url.port||url.username||url.password||url.search||url.hash)return new Response(JSON.stringify({message:'请选择支持的官方 HTTPS 接口，暂不支持自定义代理域名'}),{status:400});
  if(typeof b.key!=='string'||b.key.length>512||!b.key||typeof b.model!=='string'||b.model.length>160||!Array.isArray(b.messages)||b.messages.length>24||b.messages.some(m=>!['system','user','assistant'].includes(m.role)||typeof m.content!=='string'))return new Response(JSON.stringify({message:'模型、密钥或消息格式有误'}),{status:400});
  const minute=Math.floor(Date.now()/60000),rateKey='model-rate:'+account+':'+minute;
  const n=Number(await env.DATA.get(rateKey)||0);if(n>=12)return new Response(JSON.stringify({message:'请求过于频繁，请稍后重试'}),{status:429});
  await env.DATA.put(rateKey,String(n+1),{expirationTtl:120});
  url.pathname=url.pathname.replace(/\/+$/,'').replace(/\/chat\/completions$/,'')+'/chat/completions';
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
  try{
    const response=await fetch(url.href,{method:'POST',redirect:'manual',signal:controller.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+b.key},body:JSON.stringify({model:b.model,messages:b.messages,temperature:0.6,max_tokens:800,stream:false})});
    if(!response.ok){await response.body?.cancel();return new Response(JSON.stringify({message:response.status===401?'模型密钥无效或已过期':response.status===402?'模型账户余额不足':response.status===429?'模型服务限流，请稍后重试':'模型服务返回错误 '+response.status}),{status:response.status===401?422:502});}
    const data=await response.json();return new Response(JSON.stringify({content:data?.choices?.[0]?.message?.content||data?.choices?.[0]?.text||''}),{headers:{'Content-Type':'application/json'}});
  }catch(e){return new Response(JSON.stringify({message:'云端连接失败：'+String(e.message||'请求超时').replaceAll(b.key,'[已隐藏]').slice(0,140)}),{status:502});}finally{clearTimeout(timer);}
}
