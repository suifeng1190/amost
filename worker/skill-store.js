export async function skillResponse(env,id,cors={},owner=false){
  if(!/^[a-z0-9_-]{1,90}$/.test(id))return new Response('Not found',{status:404});
  const m=await env.DATA.get('skill-manifest:'+id,'json');
  if(!m)return new Response(JSON.stringify({message:'技能包尚未迁移完成'}),{status:404,headers:{'Content-Type':'application/json',...cors}});
  if(!m.public&&!owner)return new Response(JSON.stringify({message:'组件原件限站长本人使用，请通过官方安装'}),{status:403,headers:{'Content-Type':'application/json',...cors}});
  let i=0;const stream=new ReadableStream({async pull(c){if(i>=m.parts){c.close();return;}const b=await env.DATA.get('skill-part:'+id+':'+i++,'arrayBuffer');if(!b){c.error(new Error('Missing part'));return;}c.enqueue(new Uint8Array(b));}});
  return new Response(stream,{headers:{...cors,'Content-Type':'application/zip','Content-Length':String(m.bytes),'Content-Disposition':`attachment; filename="${id}.zip"`,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
