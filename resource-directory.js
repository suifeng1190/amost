import {attachInstallControls} from './software-install.js?v=20261202-workspace23';
import {shareLink} from './share.js?v=20261202-workspace23';
import {categories,resources} from './resource-data.js?v=clients-3a';
import {resourcePalette} from './resource-colors.js?v=orbit-2';
let selected='magic',query='',platform='全部';
let draftbox=null,draftboxLoading=null,carouselLoading=null;
const el=id=>document.getElementById(id);
function external(a,url){a.href=url;if(/^https:\/\//.test(url)){a.target='_blank';a.rel='noopener noreferrer';}}
function button(text,handler){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=handler;return b;}
function linkRow(items){
  const row=document.createElement('div');
  row.className='resource-links';
  for(const item of items){
    if(platform!=='全部'&&item.platform&&item.platform!==platform)continue;
    const a=document.createElement('a');
    a.textContent=item.label+' ↗';
    external(a,item.url);
    row.append(a);
  }
  return row;
}
function render(){
  const category=categories.find(c=>c.id===selected);
  el('collection-title').textContent=query?'搜索结果':category.name;
  const rows=resources.filter(r=>(query?`${r.name} ${r.description} ${r.tag}`.toLowerCase().includes(query):r.category===selected)&&(platform==='全部'||!r.platforms||r.platforms.includes(platform)||r.platforms.includes('Web')));
  el('resource-count').textContent=rows.length+' 个资源';
  el('resource-grid').replaceChildren();
  for(const r of rows){
    const card=document.createElement('article');card.className='resource-card';const sourceColor=categories.find(c=>c.id===r.category).color;card.style.setProperty('--resource-color',sourceColor);const night=resourcePalette(sourceColor,true);for(const key of ['surface','top','deep','mark','line','ink'])card.style.setProperty('--resource-night-'+key,night[key]);
    const top=document.createElement('div');top.className='resource-card-top';
    const mark=document.createElement('span');mark.className='resource-mark';mark.textContent=r.mark;mark.setAttribute('aria-hidden','true');
    const tag=document.createElement('span');tag.className='resource-tag';tag.textContent=r.tag;top.append(mark,tag);
    const h=document.createElement('h3');h.textContent=r.name;
    const p=document.createElement('p');p.textContent=r.description;card.append(top,h,p);
    if(r.platforms&&!r.downloads){const os=document.createElement('div');os.className='resource-os';os.textContent=r.platforms.join(' / ');card.append(os);}
    for(const group of r.downloads||[]){
      const row=linkRow(group.links);
      if(!row.childElementCount)continue;
      const block=document.createElement('section');
      block.className='resource-downloads';
      const heading=document.createElement('h4');
      heading.textContent=group.name;
      block.append(heading,row);
      if(group.hint){
        const hint=document.createElement('p');
        hint.textContent=group.hint;
        block.append(hint);
      }
      card.append(block);
    }
    const links=linkRow(r.links);
    const share=button('转发',async()=>{const result=await shareLink(r.name,new URL(r.links[0]?.url||location.href,location.href).href);const t=document.querySelector('#toast');if(t&&result){t.textContent=result;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2500);}});share.className='text-button';links.append(share);card.append(links);
    if(r.note){const note=document.createElement('p');note.className='resource-note';note.textContent=r.note;card.append(note);}
    if(r.source){const a=document.createElement('a');a.className='resource-source';a.textContent='官方说明 ↗';external(a,r.source);card.append(a);}
    el('resource-grid').append(card);attachInstallControls(card,r,platform);
  }
  if(!rows.length){const empty=document.createElement('p');empty.className='resource-empty';empty.textContent='还没有匹配项，试试其他关键词或系统';el('resource-grid').append(empty);}
}
function show(id,push=false){
  const valid=categories.some(c=>c.id===id);
  const drafts=id==='drafts';
  document.querySelector('.resource-orbit').hidden=valid;
  document.querySelector('.resource-collection').hidden=!valid||drafts;
  const box=document.querySelector('#resource-draftbox');if(box)box.hidden=!drafts;
  if(!drafts)draftbox?.suspend();
  document.body.classList.toggle('resource-inside',valid);
  document.body.classList.toggle('draftbox-inside',drafts);
  if(drafts){if(!draftboxLoading)draftboxLoading=import('./draftbox.js?v=20261202-workspace23').then(async({mountDraftbox})=>{draftbox=await mountDraftbox(box);}).catch(error=>{box.textContent='草稿箱读取失败：'+error.message;draftboxLoading=null;});else draftbox?.refresh();}
  else if(valid){selected=id;query='';platform='全部';el('resource-search').value='';el('resource-platforms').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent==='全部')));render();}
  if(push)history.pushState({resource:true},'',id?'#'+id:location.pathname);
  if(valid){document.querySelector('.resource-main').scrollTop=0;if(!drafts)el('resource-back').focus({preventScroll:true});}
  else {
    mountCarousel();
    document.querySelector('.flex-carousel, .carousel-fallback button')?.focus({preventScroll:true});
  }
}
function mountCarousel(){
  if(carouselLoading)return;
  const host=el('resource-carousel');
  host.classList.add('carousel-fallback');
  for(const category of categories)host.append(button(category.name,()=>show(category.id,true)));
  // Render usable categories before loading the enhanced carousel.
  carouselLoading=new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
    .then(()=>{
      if(document.querySelector('.resource-orbit').hidden){carouselLoading=null;host.replaceChildren();return;}
      return import('./resource-carousel.js?v=clients-2').then(()=>{
        const finish=()=>{
          if(host.querySelector('.flex-carousel')){
            host.classList.remove('carousel-fallback');
            observer.disconnect();
          }else if(host.querySelector('button img'))observer.disconnect();
        };
        const observer=new MutationObserver(finish);
        observer.observe(host,{childList:true,subtree:true});
        finish();
      });
    })
    .catch(()=>{});
}
export function mountDirectory(){
  const draftHost=document.createElement('section');draftHost.id='resource-draftbox';draftHost.hidden=true;draftHost.setAttribute('aria-label','我的草稿箱');document.querySelector('.resource-main').append(draftHost);
  for(const p of ['全部','Windows','macOS','iOS','Android']){const b=button(p,()=>{platform=p;el('resource-platforms').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();});b.setAttribute('aria-pressed',String(p==='全部'));el('resource-platforms').append(b);}
  el('resource-search').oninput=e=>{query=e.target.value.trim().toLowerCase();render();};
  window.addEventListener('resources-open',e=>{if(categories.some(c=>c.id===e.detail))show(e.detail,true);});
  window.addEventListener('popstate',()=>show(location.hash.slice(1)));
  window.addEventListener('draftbox-back',()=>{if(history.state?.resource)history.back();else{history.replaceState(null,'',location.pathname);show('');}});
  el('resource-back').onclick=()=>{if(history.state?.resource)history.back();else{history.replaceState(null,'',location.pathname);show('');}};
  const initial=location.hash.slice(1);
  show(initial);
}
