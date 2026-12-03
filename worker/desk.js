// Tools and account-only read access for external MCP clients.
const days = 90;
export async function fingerprint(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,'0')).join('');
}
export async function allowedMcp(request, db) {
  const match = /^Bearer (ww_[0-9a-f]{64})$/i.exec(request.headers.get('Authorization') || '');
  if (!match) return false;
  const row = await db.prepare('SELECT 1 AS ok FROM mcp_keys k LEFT JOIN users u ON k.account=u.account WHERE k.hash=? AND k.expires>? AND COALESCE(u.warnings,0)<3').bind(await fingerprint(match[1]), Date.now()).first();
  return Boolean(row);
}
export async function deskRoute(path, request, env, account, json, cors) {
  const reply=(status,body)=>json(status,body,cors);
  const db=env.DB;
  if (path === '/api/mcp-key' && request.method === 'GET') {
    const row=await db.prepare('SELECT expires FROM mcp_keys WHERE account=? AND expires>?').bind(account,Date.now()).first();
    return reply(200,{expires:row?.expires||null});
  }
  if (path === '/api/mcp-key' && request.method === 'POST') {
    const action=new URL(request.url).searchParams.get('action');
    if(action==='revoke'){await db.prepare('DELETE FROM mcp_keys WHERE account=?').bind(account).run();return reply(200,{ok:true});}
    if(action!=='issue')return reply(400,{message:'操作无效'});
    const token='ww_'+Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
    const expires=Date.now()+days*86400000;
    await db.prepare('INSERT INTO mcp_keys(account,hash,expires) VALUES(?,?,?) ON CONFLICT(account) DO UPDATE SET hash=excluded.hash,expires=excluded.expires').bind(account,await fingerprint(token),expires).run();
    return reply(201,{token,expires});
  }
  if(path==='/api/feedback' && request.method==='POST'){
    if(Number(request.headers.get('Content-Length'))>6000)return reply(413,{message:'意见过长'});
    const reader=request.body?.getReader();if(!reader)return reply(400,{message:'意见为空'});
    const decoder=new TextDecoder();let raw='',size=0;
    for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>6000){await reader.cancel();return reply(413,{message:'意见过长'});}raw+=decoder.decode(value,{stream:true});}
    let b;try{b=JSON.parse(raw+decoder.decode());}catch{return reply(400,{message:'格式不正确'});}
    const note=typeof b?.note==='string'?b.note.trim():'';
    if(!note||note.length>1200)return reply(400,{message:'请输入 1 至 1200 字'});
    const row=await db.prepare('INSERT INTO desk_feedback(account,note,at) SELECT ?,?,? WHERE (SELECT count(*) FROM desk_feedback WHERE account=? AND at>?)<5').bind(account,note,Date.now(),account,Date.now()-86400000).run();
    return row.meta.changes?reply(201,{ok:true}):reply(429,{message:'每天最多提交五条'});
  }
  if(path.startsWith('/api/desk/')){
    if(!env.SKILL_OWNER || account!==env.SKILL_OWNER)return reply(403,{message:'仅限站长'});
    if(path==='/api/desk/summary' && request.method==='GET'){
      const since=Date.now()-7*86400000;
      const [counts,calls,feedback,files,events]=await db.batch([
        db.prepare("SELECT count(*) AS files,COALESCE(sum(size),0) AS bytes FROM files"),
        db.prepare("SELECT day,calls FROM site_ai_usage WHERE account='__site_total__' ORDER BY day DESC LIMIT 7"),
        db.prepare('SELECT id,note,at,done FROM desk_feedback ORDER BY at DESC LIMIT 50'),
        db.prepare("SELECT id,name,at,size FROM files WHERE visibility='public' ORDER BY at DESC LIMIT 50"),
        db.prepare('SELECT kind,SUM(n) AS total FROM desk_counts WHERE day>=? GROUP BY kind').bind(new Date(since).toISOString().slice(0,10))]);
      return reply(200,{counts:counts.results[0],calls:calls.results,feedback:feedback.results,files:files.results,events:events.results});
    }
    if(path==='/api/desk/review' && request.method==='POST'){
      const u=new URL(request.url),id=u.searchParams.get('id'),kind=u.searchParams.get('kind');
      let result;
      if(kind==='resolve' && /^\d+$/.test(id||''))result=await db.prepare('UPDATE desk_feedback SET done=1 WHERE id=? AND done=0').bind(id).run();
      else if(kind==='unlist' && /^[a-f0-9]{32}$/.test(id||''))result=await db.prepare("UPDATE files SET visibility='private' WHERE id=? AND visibility='public'").bind(id).run();
      else return reply(400,{message:'无效的审核操作'});
      return reply(result.meta.changes?200:409,{ok:Boolean(result.meta.changes)});
    }
  }
  return reply(404,{message:'未知操作'});
}
export async function countEvent(db,kind) {
  await db.prepare('INSERT INTO desk_counts(day,kind,n) VALUES(?,?,1) ON CONFLICT(day,kind) DO UPDATE SET n=n+1').bind(new Date().toISOString().slice(0,10),kind).run();
}