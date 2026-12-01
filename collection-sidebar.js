const GROUPS=[['clawhub','ClawHub Skill'],['awesome','Awesome OpenClaw Skill']];
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export async function loadSkillCollections(){
 const response=await fetch('./skill-collections.json?v=20261202-openclaw19',{cache:'no-store'});
 if(!response.ok)throw Error('扩展技能目录暂不可用');
 const data=await response.json();if(data.format!=='withwind-skill-collections/2')throw Error('技能目录格式不匹配');
 const decode=([id,author,slug,title,description,version,members,status,keywords=[]])=>{const primary=members[0][1],category=data.categories[primary]||'其他工具',params=new URLSearchParams({slug,ownerHandle:author,...(version?{version}:{})});return{id,name:category+' · '+title,zhName:category+' · '+title,callName:slug,categoryId:'collection',category,description:category+'技能；'+(keywords.length?'关键词：'+keywords.join('、')+'。':'')+'上游说明：'+description,tags:[category,author,slug,...keywords,...members.map(m=>data.categories[m[1]]||m[1])],memberships:members.map(([collection,categoryId])=>({collection,categoryId})),source:'https://clawhub.ai/'+encodeURIComponent(author)+'/skills/'+encodeURIComponent(slug),files:0,bytes:0,downloadAvailable:true,registryDownloadUrl:'https://clawhub.ai/api/v1/download?'+params,downloadStatus:status,registryVersion:version,body:'# '+title+'\n\n'+description+'\n\n英文调用名：$'+slug+'\n\n作者：'+author+'\n\n原件、配套文件、依赖与许可见官方来源。封面和 GIF 是分类示意预览，不代表技能已经执行。',preview:{poster:'./assets/previews/oc-'+primary+'.webp',motion:'./assets/previews/oc-'+primary+'.gif',kind:'illustration',type:'gif'}}};
 const files=new Map(),known=new Set();
 async function ensure(selection='all'){
  const [group,category]=selection.split(':');
  const queue=data.shards.filter(s=>selection==='all'||s.selections.some(key=>key.startsWith(group+':')&&(category==='all'||key===selection)));
  const added=[];
  await Promise.all(Array.from({length:Math.min(4,queue.length)},async()=>{while(queue.length){const shard=queue.shift();let pending=files.get(shard.url);if(!pending){pending=fetch(shard.url).then(r=>{if(!r.ok)throw Error('技能分组读取失败');return r.json()}).catch(e=>{files.delete(shard.url);throw e});files.set(shard.url,pending);}const rows=await pending;for(const row of rows){if(known.has(row[0]))continue;known.add(row[0]);added.push(decode(row));}}}));
  return added;
 }
 return{skills:[],collections:data.collections,ensure,total:data.total};
}
export function collectionFilter(skill,selection){const [group,category]=selection.split(':');return skill.memberships?.some(m=>m.collection===group&&(category==='all'||m.categoryId===category));}
export function collectionLabel(data,selection){const [group,id]=selection.split(':'),collection=data.collections?.find(g=>g.id===group);return id==='all'?collection?.name:collection?.categories.find(c=>c.id===id)?.name;}
export function appendCollectionSidebar(host,data,onSelect){for(const [id,name] of GROUPS){const group=data.collections?.find(g=>g.id===id);if(!group)continue;const details=document.createElement('details');details.className='skill-collection';details.dataset.collection=id;details.innerHTML=`<summary><span>${name}</span><b>${group.count.toLocaleString('zh-CN')}</b><i aria-hidden="true">⌄</i></summary><div class="collection-categories"><button class="category-button" data-category="${id}:all"><span>全部技能</span><b>${group.count}</b></button>${group.categories.map(c=>`<button class="category-button" data-category="${id}:${escape(c.id)}"><span>${escape(c.name)}</span><b>${c.count}</b></button>`).join('')}</div>`;for(const b of details.querySelectorAll('[data-category]'))b.onclick=()=>onSelect(b.dataset.category);host.append(details);}}
