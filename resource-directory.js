import {categories,resources} from './resource-data.js';
let selected='magic',query='',platform='全部';
const el=id=>document.getElementById(id);
function external(a,url){a.href=url;if(/^https:\/\//.test(url)){a.target='_blank';a.rel='noopener noreferrer';}}
function button(text,handler){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=handler;return b;}
function render(){
  const category=categories.find(c=>c.id===selected);
  el('collection-title').textContent=query?'搜索结果':category.name;
  el('collection-kicker').textContent=query?'FIND YOUR NEXT CONNECTION':category.en;
  el('collection-description').textContent=query?'在五个分类中搜索':category.description;
  document.querySelectorAll('[data-resource-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.resourceCategory===selected)));
  const rows=resources.filter(r=>(query?`${r.name} ${r.description} ${r.tag}`.toLowerCase().includes(query):r.category===selected)&&(platform==='全部'||!r.platforms||r.platforms.includes(platform)||r.platforms.includes('Web')));
  el('resource-count').textContent=rows.length+' 个资源';
  el('resource-grid').replaceChildren();
  for(const r of rows){
    const card=document.createElement('article');card.className='resource-card';card.style.setProperty('--resource-color',categories.find(c=>c.id===r.category).color);
    const top=document.createElement('div');top.className='resource-card-top';
    const mark=document.createElement('span');mark.className='resource-mark';mark.textContent=r.mark;mark.setAttribute('aria-hidden','true');
    const tag=document.createElement('span');tag.className='resource-tag';tag.textContent=r.tag;top.append(mark,tag);
    const h=document.createElement('h3');h.textContent=r.name;
    const p=document.createElement('p');p.textContent=r.description;card.append(top,h,p);
    if(r.platforms){const os=document.createElement('div');os.className='resource-os';os.textContent=r.platforms.join(' / ');card.append(os);}
    const links=document.createElement('div');links.className='resource-links';
    for(const l of r.links.filter(l=>platform==='全部'||!l.platform||l.platform===platform)){const a=document.createElement('a');a.textContent=l.label+' ↗';external(a,l.url);links.append(a);}
    card.append(links);
    if(r.note){const note=document.createElement('p');note.className='resource-note';note.textContent=r.note;card.append(note);}
    if(r.source){const a=document.createElement('a');a.className='resource-source';a.textContent='官方说明 ↗';external(a,r.source);card.append(a);}
    el('resource-grid').append(card);
  }
  if(!rows.length){const empty=document.createElement('p');empty.className='resource-empty';empty.textContent='还没有匹配项，试试其他关键词或系统';el('resource-grid').append(empty);}
}
function select(id,request=false){selected=id;query='';el('resource-search').value='';const i=categories.findIndex(c=>c.id===id);el('orbit-count').textContent=String(i+1).padStart(2,'0');el('orbit-label').textContent=categories[i].name;render();if(request)window.dispatchEvent(new CustomEvent('resources-request',{detail:id}));}
export async function mountDirectory(){
  for(const [i,c]of categories.entries()){
    const b=button('',()=>select(c.id,true));b.dataset.resourceCategory=c.id;b.setAttribute('aria-pressed',String(i===0));const n=document.createElement('span');n.textContent='0'+(i+1);b.append(n,c.name);el('resource-categories').append(b);
  }
  for(const p of ['全部','Windows','macOS','iOS','Android']){const b=button(p,()=>{platform=p;el('resource-platforms').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();});b.setAttribute('aria-pressed',String(p==='全部'));el('resource-platforms').append(b);}
  el('resource-search').oninput=e=>{query=e.target.value.trim().toLowerCase();render();};
  window.addEventListener('resources-category',e=>{if(categories.some(c=>c.id===e.detail))select(e.detail);});
  for(const [id,key,delta]of [['resource-prev','ArrowLeft',-1],['resource-next','ArrowRight',1]])el(id).onclick=()=>{const carousel=document.querySelector('#resource-carousel .flex-carousel');if(carousel)carousel.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));else select(categories[(categories.findIndex(c=>c.id===selected)+delta+5)%5].id,true);};
  const initial=location.hash.slice(1);
  if(categories.some(c=>c.id===initial))select(initial);else render();
  await import('./resource-carousel.js').catch(()=>{el('resource-carousel').classList.add('carousel-fallback');el('resource-carousel').textContent='用下方分类切换资源';});
  if(categories.some(c=>c.id===initial))window.dispatchEvent(new CustomEvent('resources-request',{detail:initial}));
}
