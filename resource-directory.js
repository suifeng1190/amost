import {attachInstallControls} from './software-install.js?v=20261202-workspace23';
import {shareLink} from './share.js?v=20261202-workspace23';
import {categories,resources} from './resource-data.js?v=ps19a';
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
  filters.hidden=!guides&&selected!=='magic';
  if(filters.hidden)return;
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
  const controls=[];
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
    if(r.icon){
      const img=new Image(32,32);
      img.src=r.icon;img.alt='';mark.replaceChildren(img);
    }
    const tag=document.createElement('span');tag.className='resource-tag';tag.textContent=r.tag;top.append(mark,tag);
    const h=document.createElement('h3');h.textContent=r.name;
    const p=document.createElement('p');p.textContent=r.description;card.append(top,h,p);
    if(r.platforms&&!r.downloads){const os=document.createElement('div');os.className='resource-os';os.textContent=r.packageInfo||r.platforms.join(' / ');card.append(os);}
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
    el('resource-grid').append(card);
    if(!r.packageInfo)controls.push(attachInstallControls(card,r,platform));
  }
  if(!rows.length&&!lessons.length){const empty=document.createElement('p');empty.className='resource-empty';empty.textContent=guides?'没有匹配的教程，试试其他主题或关键词':'没有匹配的资源，试试其他关键词';el('resource-grid').append(empty);}
  return Promise.all(controls);
}
const compact=matchMedia('(max-width:820px)');
const main=document.querySelector('.resource-main');
const orbit=document.querySelector('.resource-orbit');
const host=el('resource-carousel');
const topics=document.createElement('div');
topics.className='resource-topics';
orbit.append(topics);
const icons={
  magic:'M10 14a4 4 0 0 0 6 0l4-4a4.2 4.2 0 0 0-6-6l-2 2M14 10a4 4 0 0 0-6 0l-4 4a4.2 4.2 0 0 0 6 6l2-2',
  tutorials:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  web:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2C6 6 6 18 12 22 18 18 18 6 12 2',
  apps:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  shop:'M4 7h16l1 14H3zM8 10V6a4 4 0 1 1 8 0v4',
  mods:'M7 6h10c3 0 4 6 5 12q-1 4-6-2H8q-5 6-6 2C3 12 4 6 7 6ZM6 11h4m-2-2v4m7-1h.2m2-2h.2',
  drafts:'M2 7V5a1 1 0 0 1 1-1h6l3 3h9a1 1 0 0 1 1 1v11H2zM2 10h20'
};
function buildTopics(){
  if(topics.childElementCount)return;
  for(const c of categories){
    const item=button('',()=>show(c.id,true));
    item.dataset.topic=c.id;
    const dark=resourcePalette(c.color,true);
    item.style.setProperty('--tile',c.color);
    item.style.setProperty('--tile-night',dark.surface);
    item.innerHTML=`<svg class="topic-glyph" aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[c.id]||icons.web}"/></svg><strong></strong><svg class="topic-go" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 12h17m-6-6 6 6-6 6"/></svg>`;
    item.querySelector('strong').textContent=c.name;
    if(c.id!=='drafts'){
      const hint=document.createElement('span');
      hint.className='topic-hint';
      hint.textContent={magic:'网络工具',tutorials:'图文指南',web:'设计与开发',apps:'下载与安装',shop:'订阅与工具',mods:'模组与扩展'}[c.id]||c.en;
      item.append(hint);
    }
    topics.append(item);
  }
}

function loadCarousel(){
  if(carouselLoading)return carouselLoading;
  carouselLoading=new Promise(resolve=>{
    const done=success=>{

      host.removeEventListener('resource-painted',paint);
      resolve(success);
    };
    const paint=()=>done(true);

    host.addEventListener('resource-painted',paint);
    import('./resource-carousel.js?v=ps19a').then(()=>{
      if(host.classList.contains('carousel-fallback'))done(false);
    }).catch(()=>done(false));
  });
  return carouselLoading;
}
async function mountCarousel(){
  orbit.classList.toggle('uses-topics',compact.matches);
  if(compact.matches){buildTopics();return}
  if(!await loadCarousel())throw Error('资源轮播未能加载');
}
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
let route=0;
async function completeImages(container){
  await Promise.all([...container.querySelectorAll('img')].map(async img=>{
    img.loading='eager';
    try{await img.decode()}catch{
      if(img.closest('.lesson-cover'))img.closest('.lesson-cover').classList.add('cover-unavailable');
      img.hidden=true;
    }
  }));
}
function waitForDraftStyle(){
  const css=document.querySelector('link[href*="draftbox.css"]');
  if(!css||css.sheet)return;
  return new Promise((yes,no)=>{
    css.addEventListener('load',yes,{once:true});
    css.addEventListener('error',no,{once:true});
  });
}
async function show(id,push=false){
  const seq=++route;
  closeLesson();
  const valid=categories.some(c=>c.id===id);
  const drafts=id==='drafts';
  const page=main.closest('.app-page');
  page.inert=true;
  document.body.removeAttribute('data-resource-ready');
  document.body.setAttribute('aria-busy','true');
  window.startResourceWait();
  orbit.hidden=valid;
  document.querySelector('.resource-collection').hidden=!valid||drafts;
  const box=el('resource-draftbox');
  box.hidden=!drafts;
  if(!drafts)draftbox?.suspend();
  document.body.classList.toggle('resource-inside',valid);
  document.body.classList.toggle('draftbox-inside',drafts);
  if(push)history.pushState({resource:true},'',id?'#'+id:location.pathname);
  try{
    const styles=document.querySelectorAll('link[href^="./resources.css"],link[href="./resource-carousel.css"],link[href="./app.css"],link[href^="./theme.css"],link[href^="./style.css"],link[href^="./tutorials.css"],link[href^="./software-install.css"]');
    if([...styles].some(style=>!style.sheet))throw Error('资源页样式未加载完成');
    if(drafts){
      if(!draftboxLoading)draftboxLoading=import('./draftbox.js?v=20261202-workspace23')
        .then(async({mountDraftbox})=>{draftbox=await mountDraftbox(box)});
      if(draftbox)await draftbox.refresh();
      else await draftboxLoading;
      await waitForDraftStyle();
    }else if(valid){
      selected=id;query='';platform='全部';el('resource-search').value='';
      renderFilters();
      await render();
      if(seq!==route)return;
      await completeImages(el('resource-grid'));
    }else await mountCarousel();
    if(seq!==route)return;
    main.scrollTop=0;
    await document.fonts.ready;
    await frame();
    if(seq!==route)return;
    page.inert=false;
    document.body.dataset.resourceReady='true';
    document.body.setAttribute('aria-busy','false');
    window.finishResourceWait();
    window.WithwindLoader?.ready();
    if(!document.querySelector('dialog[open]')){
      const target=drafts?el('db-back'):valid?el('resource-back'):orbit.classList.contains('uses-topics')?topics.querySelector('button'):host.querySelector('.flex-carousel');
      if(push||history.state?.resource)target?.focus({preventScroll:true});
    }
  }catch(error){
    if(seq===route)window.resourceFailed();
    console.error(error);
  }
}
compact.addEventListener('change',()=>{if(!orbit.hidden)show('')});



function followLocation(){
  const id=location.hash.slice(1);
  if(id.startsWith('tutorials/')){
    const ready=(!history.state?.lesson||document.querySelector('.resource-collection').hidden||!document.body.dataset.resourceReady)?show('tutorials'):Promise.resolve();
    ready.then(()=>{if(location.hash.slice(1)===id&&document.body.dataset.resourceReady)openLesson(id.slice('tutorials/'.length))});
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
