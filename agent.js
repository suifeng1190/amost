import {memberCatalog} from './member-catalog.js';
import {resolveSiteTool,appendSiteActions} from './site-actions.js';
import {mountWorkbench,recordTask,approveSample} from './agent-workbench.js?v=20261202-qwen28';
import {siteAnswer} from './openclaw-client.js?v=20261202-workspace23';
import {mountFuzzyText} from './experience-effects.js?v=20261202-workspace23';
import {mountAgentTerminal} from './agent-effects.js?v=20261210-load31';
/* ── Agent 页：与 suifeng 对话 + 接入其他智能体 ─────────────────── */

import {mountShell, planetLogo} from './shell.js?v=20261202-workspace23';
import {api} from './auth-client.js?v=20261202-workspace23';
import {requireSession, escapeHTML, toast} from './nav.js?v=20261202-workspace23';
import {sandbox, getSession, displayName} from './sandbox.js?v=20261202-workspace23';
import {mountComposer} from './chat-composer.js?v=20261210-load31';
import {SITE_QWEN,chatWithQwen,siteQwenStatus} from './site-ai.js?v=20261202-qwen28';
import {remoteProblem,connectionLabel,attachmentContent} from './chat-model.js?v=20261202-qwen28';
import {renderChatText} from './chat-message.js?v=20261202-workspace23';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const CHAT_KEY = 'agent.chat';
const CONN_KEY = 'agent.connections';
const ACTIVE_KEY = 'agent.active';
const MAX_MESSAGES = 60;
let composer=null;
const currentConnection=()=>SITE_QWEN;
let catalogRequest;
function getCatalog(){
  if(!catalogRequest)catalogRequest=memberCatalog('catalog.json').catch(()=>{catalogRequest=null;return null;});
  return catalogRequest;
}

const state = {
  messages: sandbox.read(CHAT_KEY, []),
  connections: sandbox.read(CONN_KEY, []),
  activeId: sandbox.read(ACTIVE_KEY, ''),
  chips: [],
  busy: false
};

if (requireSession()) {
  mountShell('agent');
  const ambient=mountAgentTerminal(document.body);mountFuzzyText(document.querySelector('.hero-wordmark'),'suifeng','./suifeng.svg');document.querySelector('.chat-avatar').innerHTML=planetLogo;let ambientOn=true;document.querySelector('#ambient-toggle').onclick=e=>{ambientOn=!ambientOn;ambient.setMotion(ambientOn);e.currentTarget.textContent=ambientOn?'暂停背景':'继续背景';e.currentTarget.setAttribute('aria-pressed',String(!ambientOn));};
  init();
}

async function init() {
  mountWorkbench(document.querySelector('.agent-stack'));
  bindComposer();
  bindSandbox();
  renderStatus();
  $('#agent-select').hidden=true;const own=document.createElement('a');own.className='button-line';own.href='./model-connect.html';own.textContent='创建页 · 接入自己的 AI';$('#agent-select').after(own);


  if (!state.messages.length) {
    const hello = {
      role: 'agent',
      text: '我是随风，由千问提供对话能力。你可以问日常、代码或本站使用问题，也可以添加文字文件和技能作为参考。\n\n创建页使用你自己接入的模型；我不会自动执行附件中的代码。',
      at: Date.now()
    };
    state.messages.push(hello);
    saveChat();
    state.chips = ['帮我找个技能', '怎么创建一个技能', '沙盒是什么'];
    renderChips();
  }

  renderMessages({scroll: true});
}

/* ── 渲染对话 ─────────────────────────────────────────────── */

function saveChat() {
  state.messages = state.messages.slice(-MAX_MESSAGES);
  while(state.messages.length>1&&new Blob([JSON.stringify(state.messages)]).size>450000)state.messages.shift();
  sandbox.write(CHAT_KEY, state.messages);
}

function format(text) {
  return escapeHTML(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>');
}

function timeLabel(stamp) {
  return new Date(stamp || Date.now()).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

function messageNode(message) {
  const wrap = document.createElement('div');
  wrap.className = `msg ${message.role === 'user' ? 'user' : 'agent'}`;
  const avatar = message.role === 'user'
    ? `<span class="msg-avatar">${escapeHTML(displayName(getSession()?.account).slice(0, 1).toUpperCase())}</span>`
    : `<span class="msg-avatar">${planetLogo}</span>`;
  wrap.innerHTML = `${avatar}<div>
    <div class="msg-bubble">${format(message.text)}</div>
    <div class="msg-time">${message.role === 'user' ? 'YOU' : escapeHTML(message.source||'suifeng · 本地引擎')} · ${timeLabel(message.at)}</div>
  </div>`;
  wrap.querySelector('.msg-bubble').replaceChildren(renderChatText(message.text));
  appendSiteActions(wrap.querySelector('.msg-bubble'),message.actions,getSession()?.accountId);
  if(message.question&&message.source?.includes('OpenClaw')){const b=document.createElement('button');b.type='button';b.className='training-approve';b.textContent='批准为本账号训练样本';b.onclick=()=>{approveSample(message.question,message.text);b.disabled=true;b.textContent='已加入已批准样本';};wrap.querySelector('.msg-bubble').after(b);}
  return wrap;
}

function renderMessages({scroll = false} = {}) {
  const log = $('#chat-log');
  log.innerHTML = '';
  for (const message of state.messages) log.appendChild(messageNode(message));
  if (scroll) log.scrollTop = log.scrollHeight;
}

function appendMessage(message, {scroll = true} = {}) {
  state.messages.push(message);
  saveChat();
  $('#chat-log').appendChild(messageNode(message));
  if (scroll) {
    const log = $('#chat-log');
    log.scrollTop = log.scrollHeight;
  }
}

function renderChips() {
  const box = $('#quick-chips');
  box.innerHTML = '';
  for (const chip of state.chips.slice(0, 4)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = chip;
    button.onclick = () => handleChip(chip);
    box.appendChild(button);
  }
}

const NAV_CHIPS = {
  打开技能库: 'library.html',
  去技能库: 'library.html',
  去创建页看看: 'create.html',
  去创建页: 'create.html'
};

function handleChip(chip) {
  if (NAV_CHIPS[chip]) {
    location.assign(NAV_CHIPS[chip]);
    return;
  }
  send(chip);
}

/* ── 发送与回答 ───────────────────────────────────────────── */

function bindComposer() {composer=mountComposer({form:$('#composer'),input:$('#composer-input'),onSubmit:send,getConnection:currentConnection,fixedModelLabel:'随风 · 千问'});}

async function send(text) {
  if (state.busy) return;
  const active=currentConnection(),items=[...composer.attachments];
  let content;
  try{const problem=remoteProblem(active);if(problem)throw Error(problem);content=attachmentContent(text,items,active);}catch(error){toast(error.message);return;}
  state.busy = true;
  state.chips = [];
  renderChips();

  composer.consume();
  const readable=typeof content==='string'?content:content[0].text;
  appendMessage({role: 'user', text:(text||'请分析这些附件')+(items.length?'\n\n附件：'+items.map(a=>a.name+(a.excerpt?'（已节选）':'')).join('、'):''),context:readable,at: Date.now()});

  const typing = document.createElement('div');
  typing.className = 'msg agent';
  typing.innerHTML = `<span class="msg-avatar">${planetLogo}</span><div class="msg-bubble"><span class="typing"><i></i><i></i><i></i></span></div>`;
  $('#chat-log').appendChild(typing);
  $('#chat-log').scrollTop = $('#chat-log').scrollHeight;

  await composer.run(async signal=>{
    try {
      const history=state.messages.slice(-8).map(m=>({role:m.role==='user'?'user':'assistant',content:m.context||m.text}));
      const catalog=await getCatalog();
      let siteContext='';if(!items.length)siteContext=await siteAnswer(text,catalog)||'';
      const response=await chatWithQwen(history,{signal,siteContext});const remote=response.content;
      if(signal.aborted)return;
      const actions=resolveSiteTool(response.tool,catalog,text);
      appendMessage({role:'agent',text:remote+(response.tool&&!actions.length?'\n未找到匹配条目，可缩短关键词后重试。':''),actions,source:connectionLabel(active),at:Date.now()});recordTask(text,'chat',true,[]);
    } catch (error) {
      const stopped=signal.aborted||error.name==='AbortError';
      appendMessage({role:'agent',text:stopped?'已停止生成，可重新发送':`模型调用失败：${error.message}\n请检查当前接入设置后重试`,source:connectionLabel(active),at:Date.now()});
      composer.restore(items,text);
    } finally {
      typing.remove();state.busy=false;renderChips();
    }
  });
}

function renderStatus() {
  $('#status-text').textContent='随风 · 千问';$('#status-dot').classList.add('remote');
  $('#agent-current').textContent='随风';$('#agent-current-note').textContent='千问 · 站点提供';
  siteQwenStatus().then(s=>{if($('#status-text'))$('#status-text').textContent=s.configured?'随风 · 千问':'千问 · 站点待配置';}).catch(()=>{$('#status-text').textContent='千问 · 暂不可用';});composer?.refresh();
}

/* ── 沙盒面板 ─────────────────────────────────────────────── */

function bindSandbox() {
  const session = getSession() || {};
  $('#sbx-account').textContent = displayName(session.account) + ' 的沙盒';
  const stats = sandbox.stats();
  const meta = $('#sbx-meta');
  meta.textContent = `${stats.keys} 个键 · 约 ${stats.kb} KB`;
  meta.title = `编号 ${stats.id}｜技能包与对话记录只属于这个账号`;
  meta.style.whiteSpace = 'nowrap';

  $('#export-sbx').onclick = async () => {
    try { await api('status'); } catch (error) { toast(error.message); return; }
    const payload = sandbox.dump();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `隨風-sandbox-${payload.accountId}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('沙盒已导出');
  };

  $('#clear-chat').onclick = () => {
    if(state.busy){toast('请先停止生成，再清空对话');return;}
    if (!state.messages.length) return;
    state.messages = [];
    saveChat();
    state.chips = [];
    renderChips();
    renderMessages();
    toast('对话已清空');
  };
}
