import {mountShell} from './shell.js?v=20261201-sync3';
import {chapters} from './help-data.js?v=20261201-sync3';
mountShell('help');
const content=document.querySelector('#help-content'),nav=document.querySelector('#help-nav');
const template='问题标题：\n页面地址：\n发生时间：\n系统与浏览器版本：\n复现步骤：\n1. \n2. \n期待的结果：\n实际的结果与报错：\n截图或无隐私的最小示例：\n\n请移除密码、验证码、API Key、Cookie 与登录令牌';
function node(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
async function copy(text,button){try{await navigator.clipboard.writeText(text);button.textContent='已复制';setTimeout(()=>button.textContent='复制',1800);}catch{const area=node('textarea');area.value=text;area.readOnly=true;area.className='help-copy-status';button.after(area);area.select();button.textContent='请选中后手动复制';}}
function render(query=''){
  content.replaceChildren();nav.replaceChildren();let total=0;
  for(const [i,c]of chapters.entries()){
    const rows=c.items.filter(r=>!query||`${c.title} ${c.intro} ${r.q} ${r.a} ${r.code||''}`.toLowerCase().includes(query));if(!rows.length)continue;total++;
    const a=node('a');a.href='#'+c.id;a.append(node('span','0'+(i+1)),c.title);nav.append(a);
    const section=node('section',null,'help-chapter');section.id=c.id;const header=node('header');header.append(node('p',c.en,'eyebrow'),node('h2',c.title),node('p',c.intro));section.append(header);
    for(const r of rows){const details=node('details');details.open=Boolean(query);details.append(node('summary',r.q));const body=node('div',null,'help-answer');body.append(node('p',r.a));
      if(r.code){const wrap=node('div',null,'help-code'),pre=node('pre'),code=node('code',r.code),b=node('button','复制','help-copy');b.type='button';b.setAttribute('aria-label','复制'+r.q);b.onclick=()=>copy(r.code,b);pre.append(code);wrap.append(b,pre);body.append(wrap);}
      if(r.template){const b=node('button','复制反馈模板','help-copy');b.type='button';b.onclick=()=>copy(template,b);body.append(b);}
      if(r.links){const links=node('div',null,'help-links');for(const [label,url]of r.links){const a=node('a',label+' ↗');a.href=url;if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer';}links.append(a);}body.append(links);}
      details.append(body);section.append(details);
    }content.append(section);
  }document.querySelector('#help-count').textContent=total+' 个主题';if(!total)content.append(node('p','没找到匹配的问题，换个关键词试试','help-empty'));
}
document.querySelector('#help-search').oninput=e=>render(e.target.value.trim().toLowerCase());render();
