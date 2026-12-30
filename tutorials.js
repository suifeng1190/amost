import {tutorials,chapterSeconds} from './tutorial-data.js?v=lessons-1';
import {shareLink} from './share.js?v=20261202-workspace23';

const asset=id=>'./assets/tutorials/'+id;
const stamp=seconds=>'0:'+String(seconds).padStart(2,'0');
const groups=['全部',...new Set(tutorials.map(t=>t.group))];
const modal=document.createElement('dialog');
modal.className='lesson-modal';
modal.setAttribute('aria-labelledby','lesson-title');
document.body.append(modal);

export function tutorialFilters(inTutorials){
  return inTutorials?groups:['全部','Windows','macOS','iOS','Android'];
}

export function findLessons(query,filter){
  return tutorials.filter(t=>(filter==='全部'||t.group===filter)&&
    [t.group,t.name,t.description,t.keywords,...t.steps.flat()].join(' ').toLowerCase().includes(query));
}

export function lessonCard(t){
  const card=document.createElement('article');
  card.className='resource-card lesson-card';
  card.innerHTML=`
    <button type="button" aria-label="播放教程：${t.name}" aria-haspopup="dialog">
      <span class="lesson-cover">
        <img src="${asset(t.id)}.webp" alt="" loading="lazy" width="1024" height="576">
        <span class="lesson-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.7a1 1 0 0 1 1.5-.86l12 7.3a1 1 0 0 1 0 1.72l-12 7.3a1 1 0 0 1-1.5-.86Z"/></svg></span>
        <span class="lesson-runtime">${stamp(t.steps.length*chapterSeconds)}</span>
      </span>
      <span class="lesson-label">${t.group} · ${t.steps.length} 步</span>
      <strong>${t.name}</strong>
      <span class="lesson-summary">${t.description}</span>
    </button>`;
  card.querySelector('button').onclick=()=>{
    history.pushState({lesson:true},'','#tutorials/'+t.id);
    openLesson(t.id,true);
  };
  return card;
}

export function closeLesson(){
  if(!modal.open)return;
  modal.querySelector('video').pause();
  modal.close();
  modal.replaceChildren();
}

function dismiss(){
  if(history.state?.lesson)history.back();
  else{
    history.replaceState(null,'','#tutorials');
    closeLesson();
  }
}
modal.oncancel=e=>{e.preventDefault();dismiss();};
modal.onclick=e=>{if(e.target===modal)dismiss();};

export function openLesson(id,play=false){
  const t=tutorials.find(item=>item.id===id);
  if(!t)return;
  closeLesson();
  modal.innerHTML=`
    <div class="lesson-view">
      <header>
        <div><span class="lesson-label">各类教程 / ${t.group}</span><h2 id="lesson-title">${t.name}</h2></div>
        <button type="button" class="lesson-close" aria-label="关闭教程" autofocus>×</button>
      </header>
      <div class="lesson-layout">
        <div class="lesson-media">
          <video controls muted playsinline preload="metadata" aria-label="${t.name}，无声操作示意" poster="${asset(id)}.webp" src="${asset(id)}.mp4"></video>
          <div class="lesson-actions">
            <span>随风原创 · 无声示意</span>
            <a href="${asset(id)}.mp4" download="${t.name.replace(/[？·]/g,'')}.mp4">下载 MP4</a>
            <button type="button">转发</button>
          </div>
        </div>
        <section class="lesson-steps">
          <h3>操作步骤 <small>点击可跳转</small></h3>
          <ol>${t.steps.map(([path,tip],i)=>`
            <li><button type="button"><time>${stamp(i*chapterSeconds)}</time>
            <span><strong>${path}</strong><span>${tip}</span></span></button></li>`).join('')}</ol>
        </section>
        <aside class="lesson-more">
          <p>${t.note}</p>
          <div>${t.links.map(([label,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`).join('')}</div>
        </aside>
      </div>
    </div>`;
  const player=modal.querySelector('video');
  player.onerror=()=>{
    const message=modal.querySelector('.lesson-actions span');
    if(message)message.textContent='无法播放，请查看文字步骤或下载视频';
  };
  const steps=[...modal.querySelectorAll('li button')];
  const sync=()=>{
    const current=Math.min(steps.length-1,Math.floor(player.currentTime/chapterSeconds));
    steps.forEach((b,i)=>b.setAttribute('aria-current',current===i?'step':'false'));
  };
  steps.forEach((b,i)=>b.onclick=()=>{
    player.currentTime=i*chapterSeconds;
    player.play().catch(()=>{});
    sync();
  });
  player.ontimeupdate=sync;
  sync();
  modal.querySelector('.lesson-close').onclick=dismiss;
  modal.querySelector('.lesson-actions button').onclick=async e=>{
    const b=e.currentTarget;
    const result=await shareLink(t.name,location.href);
    if(result)b.textContent=result;
  };
  modal.showModal();
  modal.scrollTop=0;
  if(play)player.play().catch(()=>{});
}
