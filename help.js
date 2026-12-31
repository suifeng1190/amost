import {chapters} from './help-data.js?v=study-xigai-sync2';
import {footerHTML} from './brand.js?v=20261202-workspace23';
import {mountLineSidebar} from './help-motion.js?v=fast-1';
void import('./shell.js?v=20261202-workspace23').then(({mountShell})=>mountShell('help')).catch(()=>{});document.body.insertAdjacentHTML('beforeend',footerHTML());
const $=id=>document.getElementById(id),content=$('help-content'),nav=$('help-nav'),template='问题标题：\n页面地址：\n发生时间：\n系统与浏览器版本：\n复现步骤：\n期待的结果：\n实际的结果与报错：\n截图或无隐私的最小示例：\n\n请移除密码、验证码、API Key、Cookie 与登录令牌';
let topic=null,question=0,query='',disposeSidebar=()=>{};
function node(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
async function copy(text,button){try{await navigator.clipboard.writeText(text);button.textContent='已复制';setTimeout(()=>button.textContent='复制',1800);}catch{const area=node('textarea');area.value=text;area.readOnly=true;button.after(area);area.select();button.textContent='请选中后手动复制';}}
// Preserve published lesson URLs when a featured project is inserted above them.
function routeKey(c,i){return c.items[i]?.route??(c.id==='game'?i-1:i);}
function routeIndex(id,key){const c=chapters.find(it=>it.id===id);if(!c||key==null||key==='')return 0;if(id==='study'&&/^\d+$/.test(key)&&c.items[Number(key)])return Number(key);const at=c.items.findIndex((_,i)=>String(routeKey(c,i))===String(key));return at<0?0:at;}
function showGuide(r){
  const frame=node('iframe');
  frame.title=r.q;
  frame.src=r.guide;
  frame.allow='web-share; clipboard-write';
  frame.style.cssText='display:block;width:100%;height:75vh;border:0;border-radius:16px';
  frame.onload=()=>{
    const main=frame.contentDocument?.querySelector('main');
    if(!main)return;
    const observer=new ResizeObserver(()=>{frame.style.height=main.offsetHeight+'px';});
    observer.observe(main);
    frame.contentWindow.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
  };
  const links=node('div',null,'help-links'),link=node('a','在新窗口打开完整教程 ↗');
  link.href=r.guide;
  link.target='_blank';
  link.rel='noopener noreferrer';
  links.append(link);
  content.append(links,frame);
}
function answer(c,index){
  topic=c.id;question=index;$('help-topic-select').value=topic;const r=c.items[index];content.replaceChildren();if(r.guide)showGuide(r);else content.append(node('p',c.title,'eyebrow'),node('h1',r.q),node('p',r.a,'help-answer-copy'));if(c.parent){const back=node('a','← 游戏制作路线');back.href='#'+c.parent+'/0';back.className='help-parent';back.onclick=e=>{e.preventDefault();query='';$('help-search').value='';navigate(c.parent,routeIndex(c.parent,0));};content.prepend(back);}
  for(const demo of r.demos ?? (r.demo ? [r.demo] : [])){
    const card=node('a',null,'help-playable'),shot=node('img'),body=node('div',null,'help-playable-body');
    card.href=demo.href;card.target='_blank';card.rel='noopener noreferrer';card.setAttribute('aria-label','进入'+demo.title+'，在新标签页中游玩');
    shot.loading='lazy';shot.decoding='async';shot.src=demo.image;shot.alt=demo.alt;shot.width=1080;shot.height=648;
    body.append(node('strong',demo.title),node('span','进入游戏 ↗'));card.append(shot,body);content.append(card);
  }
  if(r.code){const wrap=node('div',null,'help-code'),pre=node('pre'),code=node('code',r.code),b=node('button','复制','help-copy');b.type='button';b.setAttribute('aria-label','复制'+r.q);b.onclick=()=>copy(r.code,b);pre.append(code);wrap.append(b,pre);content.append(wrap);}
  if(r.template){const b=node('button','复制反馈模板','help-copy');b.type='button';b.onclick=()=>copy(typeof r.template==='string'?r.template:template,b);content.append(b);}
  if(r.links){const links=node('div',null,'help-links');for(const [label,url]of r.links){const a=node('a',label+' ↗');a.href=url;if(/^#(?:game|game2d|game3d)\//.test(url))a.onclick=event=>{event.preventDefault();const[id,n]=url.slice(1).split('/');query='';$('help-search').value='';navigate(id,routeIndex(id,n));window.scrollTo({top:0,behavior:'auto'});};if(url.endsWith('.zip'))a.download='';if(url==='#connect-mcp')a.onclick=async event=>{event.preventDefault();const{openMCP}=await import('./mcp-connect.js?v=oauth-1');openMCP();};if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer';}links.append(a);}content.append(links);}
  const related=node('div',null,'help-related'),previous=node('button','← 上一个问题'),next=node('button','下一个问题 →');previous.disabled=index===0;next.disabled=index===c.items.length-1;previous.onclick=()=>navigate(c.id,index-1);next.onclick=()=>navigate(c.id,index+1);related.append(previous,next);content.append(related);content.setAttribute('aria-label',r.q);
  for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-current',b.dataset.topic===c.id&&Number(b.dataset.question)===index?'page':'false');
}
function sidebar(){
  disposeSidebar();nav.replaceChildren();let matches=[];
  for(const c of chapters)for(const [index,r]of c.items.entries())if(query?`${c.title} ${r.q} ${r.a} ${r.code||''}`.toLowerCase().includes(query):c.id===topic)matches.push({c,index,r});
  for(const {c,index,r}of matches){const b=node('button'),number=node('span',String(index+1).padStart(2,'0'),'help-line-index'),label=node('span',r.q),marker=node('i');b.type='button';b.dataset.topic=c.id;b.dataset.question=index;b.append(number,label,marker);b.onclick=()=>navigate(c.id,index);nav.append(b);}
  $('help-count').textContent=matches.length+' 个问题';disposeSidebar=mountLineSidebar(nav);if(!matches.length){content.replaceChildren(node('p','没找到匹配的问题，换个关键词试试','help-empty'));return;}const chosen=matches.find(x=>x.c.id===topic&&x.index===question)||matches[0];answer(chosen.c,chosen.index);
}
function navigate(id,index=0,push=true){const c=chapters.find(c=>c.id===id);if(!c)return;topic=c.id;question=Math.max(0,Math.min(c.items.length-1,Number(index)||0));$('help-overview').hidden=true;$('help-panel').hidden=false;$('help-topic-select').value=topic;sidebar();if(push)history.pushState(null,'','#'+topic+'/'+routeKey(c,question));}
function overview(push=true){prepareRing();topic=null;query='';$('help-search').value='';$('help-panel').hidden=true;$('help-overview').hidden=false;disposeSidebar();if(push)history.pushState(null,'',location.pathname);}
function route(){query='';$('help-search').value='';const [id,q]=location.hash.slice(1).split('/');if(chapters.some(c=>c.id===id))navigate(id,routeIndex(id,q),false);else overview(false);}
$('help-back').onclick=()=>overview();for(const c of chapters){const o=node('option',c.title);o.value=c.id;$('help-topic-select').append(o);}$('help-topic-select').onchange=e=>{query='';$('help-search').value='';navigate(e.target.value);};$('help-search').oninput=e=>{query=e.target.value.trim().toLowerCase();sidebar();};
let ringTask=null;
function prepareRing(){
  const host=$('help-ring'), topics=chapters.filter(c=>!c.parent);
  if(!host.children.length){for(const c of topics){const b=node('button',c.title,'help-topic-shortcut');b.onclick=()=>navigate(c.id);host.append(b);}}
  if(ringTask||navigator.connection?.saveData)return;
  const mount=()=>{if(topic||$('help-overview').hidden){ringTask=null;return;}ringTask=import('./help-carousel.js?v=20261202-help26').then(({mountHelpRing})=>{if(!topic)mountHelpRing(host,topics,c=>navigate(c.id));else ringTask=null;}).catch(()=>{ringTask=null;});};
  ringTask=true;requestAnimationFrame(()=>requestAnimationFrame(mount));
}
window.addEventListener('popstate',route);route();
