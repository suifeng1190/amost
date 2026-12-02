import {mountShell} from './shell.js?v=20261202-workspace23';
import {footerHTML} from './brand.js?v=20261202-workspace23';
import {legalDocuments,legalVersion,operator} from './legal-data.js?v=20261202-workspace23';
mountShell('');document.body.insertAdjacentHTML('beforeend',footerHTML());
const nav=document.querySelector('#legal-nav'),article=document.querySelector('#legal-content');
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
for(const doc of legalDocuments){const a=el('a',doc.title);a.href='#'+doc.id;nav.append(a);}
function render(){const doc=legalDocuments.find(d=>d.id===location.hash.slice(1))||legalDocuments[0];article.replaceChildren(el('p',doc.en),el('h1',doc.title),el('p',doc.summary),el('small','版本 '+legalVersion+' · 运营方 '+operator.name));for(const section of doc.sections){const s=document.createElement('section');s.append(el('h2',section.title));for(const p of section.paragraphs)s.append(el('p',p));if(section.links){const links=document.createElement('div');links.className='legal-reference-links';for(const [label,url]of section.links){const a=el('a',label+' ↗');a.href=url;if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer';}links.append(a);}s.append(links);}article.append(s);}const contact=document.createElement('section');contact.className='legal-contact';contact.append(el('h2','联系随风'),el('p','服务、隐私、账号删除、版权或安全问题，请通过以下邮箱联系。请不要发送密码、验证码或完整密钥。'));const a=el('a',operator.email);a.href='mailto:'+operator.email;contact.append(a);article.append(contact);for(const a of nav.children)a.setAttribute('aria-current',a.hash==='#'+doc.id?'page':'false');document.title=doc.title+' · 隨風';}
window.addEventListener('hashchange',()=>{render();window.scrollTo({top:0,behavior:'instant'});});render();
