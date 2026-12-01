const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
const problem=(message,status=400)=>Object.assign(new Error(message),{status});
const nameOf=value=>{if(typeof value!=='string'||!value.trim()||['.','..'].includes(value.trim())||value.trim().length>128||/[<>:"/\\|?*\x00-\x1f]/.test(value))throw problem('名称不能为空，最多 128 个字，不能包含路径或特殊保留符号');return value.trim();};
export function isTrashed(items,node){
  const seen=new Set();while(node){if(node.deletedAt)return true;if(seen.has(node.id))return true;seen.add(node.id);node=items.find(n=>n.id===node.parent);}return false;
}
function selectedRoots(items,ids){
  if(!Array.isArray(ids)||!ids.length||ids.length>500||ids.some(id=>typeof id!=='string'))throw problem('请选择 1–500 个项目');
  const picked=[...new Set(ids)].map(id=>{const n=items.find(n=>n.id===id);if(!n)throw problem('项目不存在，请刷新后重试',404);return n;});
  const set=new Set(ids);return picked.filter(n=>{const seen=new Set();let p=items.find(x=>x.id===n.parent);while(p){if(set.has(p.id))return false;if(seen.has(p.id))throw problem('文件夹结构损坏');seen.add(p.id);p=items.find(x=>x.id===p.parent);}return true;});
}
export async function changeDraftbox(document,op,findFile){
  if(!op||typeof op!=='object')throw problem('操作格式有误');
  const d=structuredClone(document),items=d.items;
  function parent(id){if(id==null)return null;const folder=items.find(n=>n.id===id);if(!folder||folder.type!=='folder'||isTrashed(items,folder))throw problem('目标文件夹不可用');return folder.id;}
  const now=Date.now();let affected=[];
  if(op.type==='mkdir'){
    const n={id:crypto.randomUUID(),type:'folder',name:nameOf(op.name),parent:parent(op.parent),createdAt:now,updatedAt:now};items.push(n);affected=[n.id];
  }else if(op.type==='link'||op.type==='replace'){
    if(typeof op.fileId!=='string')throw problem('文件编号有误');const file=await findFile(op.fileId);if(!file)throw problem('文件不存在或不属于当前账号',404);if(file.visibility!=='private')throw problem('草稿箱仅接收私密文件，请重新导入本地文件');
    if(op.type==='replace'){
      const n=items.find(n=>n.id===op.id);if(!n||n.type!=='file'||isTrashed(items,n))throw problem('文件不可用');n.fileId=op.fileId;n.size=Number(file.size)||0;n.updatedAt=now;affected=[n.id];
    }else{
      const existing=items.find(n=>n.fileId===op.fileId);if(existing)throw problem('这个文件已在草稿箱中，请使用移动或回收站恢复');
      const n={id:crypto.randomUUID(),type:'file',name:nameOf(op.name||file.name),fileId:op.fileId,size:Number(file.size)||0,parent:parent(op.parent),createdAt:now,updatedAt:now};items.push(n);affected=[n.id];
    }
  }else if(op.type==='rename'){
    const n=items.find(n=>n.id===op.id);if(!n||isTrashed(items,n))throw problem('项目不可用');n.name=nameOf(op.name);n.updatedAt=now;affected=[n.id];
  }else if(['move','trash','restore'].includes(op.type)){
    const roots=selectedRoots(items,op.ids),target=op.type==='move'?parent(op.parent):null;
    if(op.type==='move'){
      for(const n of roots){if(isTrashed(items,n))throw problem('请先从回收站恢复项目');let p=items.find(x=>x.id===target);while(p){if(p.id===n.id)throw problem('不能将文件夹移动到自己或它的子文件夹');p=items.find(x=>x.id===p.parent);}}
    }
    for(const n of roots){
      if(op.type==='move')n.parent=target;
      if(op.type==='trash'){if(isTrashed(items,n))throw problem('项目已在回收站');n.deletedAt=now;}
      if(op.type==='restore'){if(!isTrashed(items,n))continue;delete n.deletedAt;const p=items.find(x=>x.id===n.parent);if(p&&isTrashed(items,p))n.parent=null;}
      n.updatedAt=now;
    }affected=roots.map(n=>n.id);
  }else throw problem('不支持这个文件操作');
  if(items.length>2000||new TextEncoder().encode(JSON.stringify(d)).length>512*1024)throw problem('草稿箱目录已达到容量限制',413);
  d.revision=(document.revision||0)+1;return {document:d,affected};
}
export async function draftboxResponse(request,env,account){
  try{
    const row=await env.DB.prepare('SELECT revision, document FROM draftboxes WHERE account=?').bind(account).first();
    const current=row?{...JSON.parse(row.document),revision:row.revision}:{format:'amost-draftbox/1',revision:0,items:[]};
    if(request.method==='GET')return json(200,current);
    if(request.method!=='POST')return json(405,{message:'不支持这个请求方法'});
    const raw=await request.text();if(new TextEncoder().encode(raw).length>32768)throw problem('操作内容过长',413);
    let body;try{body=JSON.parse(raw);}catch{throw problem('操作格式有误');}
    if(!Number.isInteger(body.revision)||body.revision!==current.revision)return json(412,{message:'目录已在其他页面更新，请重试',document:current});
    const changed=await changeDraftbox(current,body.operation,id=>env.DB.prepare('SELECT name, size, visibility FROM files WHERE id=? AND account=?').bind(id,account).first());
    const serialized=JSON.stringify(changed.document);let saved;
    if(row)saved=await env.DB.prepare('UPDATE draftboxes SET revision=?,document=?,updated=? WHERE account=? AND revision=?').bind(changed.document.revision,serialized,Date.now(),account,current.revision).run();
    else saved=await env.DB.prepare('INSERT INTO draftboxes(account,revision,document,updated) VALUES(?,?,?,?) ON CONFLICT(account) DO NOTHING').bind(account,changed.document.revision,serialized,Date.now()).run();
    if(!saved.meta?.changes)return json(412,{message:'目录刚刚更新，请重试'});
    return json(200,{...changed.document,affected:changed.affected});
  }catch(error){return json(error.status||500,{message:error.status?error.message:'草稿箱暂时不可用，请稍后重试'});}
}
