import {attachInstallControls} from './software-install.js?v=20261202-workspace23';
import {shareLink} from './share.js?v=20261202-workspace23';
import {categories,resources} from './resource-data.js?v=lessons-1';
import {resourcePalette} from './resource-colors.js?v=orbit-2';
import {tutorialFilters,findLessons,lessonCard,openLesson,closeLesson} from './tutorials.js?v=lessons-1';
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
function renderFilters(){
  const guides=selected==='tutorials';
  const filters=el('resource-platforms');
  filters.replaceChildren();
  filters.classList.toggle('lesson-filters',guides);
  filters.setAttribute('aria-label',guides?'按教程主题筛选':'按系统筛选');
  el('resource-search').placeholder=guides?'搜索教程':'搜索';
  for(const label of tutorialFilters(guides)){
    const b=button(label,()=>{
      platform=label;
      filters.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
      render();
    });
    b.setAttribute('aria-pressed',String(label===platform));
    filters.append(b);
  }
}
function render(){
  const guides=selected==='tutorials';
  const lessons=(guides||(query&&platform==='全部'))?findLessons(query,platform):[];
  const category=categories.find(c=>c.id===selected);
  el('collection-title').textContent=query&&!guides?'搜索结果':category.name;
  const rows=guides?[]:resources.filter(r=>(query?`${r.name} ${r.description} ${r.tag}`.toLowerCase().includes(query):r.category===selected)&&(platform==='全部'||!r.platforms||r.platforms.includes(platform)||r.platforms.includes('Web')));
  el('resource-count').textContent=(rows.length+lessons.length)+(guides?' 节教程':' 个资源');
  el('resource-grid').replaceChildren(...lessons.map(lessonCard));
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
  if(!rows.length&&!lessons.length){const empty=document.createElement('p');empty.className='resource-empty';empty.textContent=guides?'没有匹配的教程，试试其他主题或关键词':'还没有匹配项，试试其他关键词或系统';el('resource-grid').append(empty);}
}
function show(id,push=false){
  closeLesson();
  const valid=categories.some(c=>c.id===id);
  const drafts=id==='drafts';
  document.querySelector('.resource-orbit').hidden=valid;
  document.querySelector('.resource-collection').hidden=!valid||drafts;
  const box=document.querySelector('#resource-draftbox');if(box)box.hidden=!drafts;
  if(!drafts)draftbox?.suspend();
  document.body.classList.toggle('resource-inside',valid);
  document.body.classList.toggle('draftbox-inside',drafts);
  if(drafts){if(!draftboxLoading)draftboxLoading=import('./draftbox.js?v=20261202-workspace23').then(async({mountDraftbox})=>{draftbox=await mountDraftbox(box);}).catch(error=>{box.textContent='草稿箱读取失败：'+error.message;draftboxLoading=null;});else draftbox?.refresh();}
  else if(valid){selected=id;query='';platform='全部';el('resource-search').value='';renderFilters();render();}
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
      return import('./resource-carousel.js?v=lessons-1').then(()=>{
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
function followLocation(){
  const id=location.hash.slice(1);
  if(id.startsWith('tutorials/')){
    if(!history.state?.lesson||document.querySelector('.resource-collection').hidden)show('tutorials');
    openLesson(id.slice('tutorials/'.length));
  }else show(id);
}
export function mountDirectory(){
  const draftHost=document.createElement('section');draftHost.id='resource-draftbox';draftHost.hidden=true;draftHost.setAttribute('aria-label','我的草稿箱');document.querySelector('.resource-main').append(draftHost);

  el('resource-search').oninput=e=>{query=e.target.value.trim().toLowerCase();render();};
  window.addEventListener('resources-open',e=>{if(categories.some(c=>c.id===e.detail))show(e.detail,true);});
  window.addEventListener('popstate',()=>{
    if(document.querySelector('.lesson-modal[open]')&&!location.hash.startsWith('#tutorials/')){
      closeLesson();
      return;
    }
    followLocation();
  });
  window.addEventListener('draftbox-back',()=>{if(history.state?.resource)history.back();else{history.replaceState(null,'',location.pathname);show('');}});
  el('resource-back').onclick=()=>{if(history.state?.resource)history.back();else{history.replaceState(null,'',location.pathname);show('');}};
  followLocation();
}
