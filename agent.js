/* ── Agent 页：与 suifeng 对话 + 接入其他智能体 ─────────────────── */

import {mountShell, planetLogo} from './shell.js';
import {api} from './auth-client.js';
import {requireSession, escapeHTML, toast} from './nav.js';
import {sandbox, getSession, displayName} from './sandbox.js';
import {chat, CONNECTORS, connectorById, callRemote} from './suifeng.js?v=20261201-bugs1';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const CHAT_KEY = 'agent.chat';
const CONN_KEY = 'agent.connections';
const ACTIVE_KEY = 'agent.active';
const MAX_MESSAGES = 60;

const state = {
  catalog: null,
  messages: sandbox.read(CHAT_KEY, []),
  connections: sandbox.read(CONN_KEY, []),
  activeId: sandbox.read(ACTIVE_KEY, ''),
  chips: [],
  busy: false
};

if (requireSession()) {
  mountShell('agent');
  init();
}

async function init() {
  bindComposer();
  bindSandbox();
  renderConnections();
  renderConnectorList();
  renderStatus();

  try {
    const response = await fetch('catalog.json');
    if (response.ok) state.catalog = await response.json();
  } catch {}

  if (!state.messages.length) {
    const hello = {
      role: 'agent',
      text: '我是 suifeng，这个站自己的 Agent。\n\n我能读你上传的代码、判断语言和用途、生成 SKILL.md，也能在这 262 个技能里替你找东西。\n\n代码分类在浏览器中完成，提交的文件会发送至账号服务扫描。',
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
    <div class="msg-time">${message.role === 'user' ? 'YOU' : 'SUIFENG'} · ${timeLabel(message.at)}</div>
  </div>`;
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

function bindComposer() {
  const form = $('#composer');
  const input = $('#composer-input');

  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 150) + 'px';
  });

  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text || state.busy) return;
    input.value = '';
    input.style.height = 'auto';
    send(text);
  });
}

async function send(text) {
  if (state.busy) return;
  state.busy = true;
  state.chips = [];
  renderChips();

  appendMessage({role: 'user', text, at: Date.now()});

  const typing = document.createElement('div');
  typing.className = 'msg agent';
  typing.innerHTML = `<span class="msg-avatar">${planetLogo}</span><div class="msg-bubble"><span class="typing"><i></i><i></i><i></i></span></div>`;
  $('#chat-log').appendChild(typing);
  $('#chat-log').scrollTop = $('#chat-log').scrollHeight;

  const active = connectorById(state.activeId) && state.connections.find(c => c.id === state.activeId);
  let answer = chat(text, {catalog: state.catalog});
  let note = '';

  if (active && active.mode === 'api' && active.compatible && active.endpoint && active.key) {
    try {
      const history = state.messages.slice(-8).map(m => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text
      }));
      const remote = await callRemote(active, [
        {
          role: 'system',
          content: '你是 suifeng，一个运行在 隨風 Skill Orbit 静态站点里的技能助手。回答简洁、具体、用中文，不要编造站内不存在的功能。'
        },
        ...history
      ]);
      answer = {text: remote, chips: []};
    } catch (error) {
      note = `\n\n（已尝试转交 ${active.name}，失败：${error.message}。以上由本地引擎回答。）`;
    }
  } else if (active && active.mode === 'api' && !active.compatible) {
    note = `\n\n（${active.name} 不是 OpenAI 兼容协议，需要自建代理转发；当前仍由本地引擎回答。）`;
  }

  typing.remove();
  appendMessage({role: 'agent', text: answer.text + note, at: Date.now()});
  state.chips = answer.chips || [];
  renderChips();
  state.busy = false;
}

/* ── 接入管理 ─────────────────────────────────────────────── */

function saveConnections() {
  sandbox.write(CONN_KEY, state.connections);
  sandbox.write(ACTIVE_KEY, state.activeId);
}

function renderStatus() {
  const active = state.connections.find(c => c.id === state.activeId);
  const dot = $('#status-dot');
  const text = $('#status-text');
  if (active) {
    dot.classList.add('remote');
    text.textContent = `已接入 ${active.name}${active.model ? ' · ' + active.model : ''}`;
  } else {
    dot.classList.remove('remote');
    text.textContent = 'suifeng · 上传前扫描';
  }
}

function renderConnections() {
  const box = $('#connections');
  if (!box) return;
  box.innerHTML = '';
  if (!state.connections.length) {
    box.innerHTML = '<p class="side-note" style="margin:0">还没有接入外部智能体。下面挑一个，或者继续用本地引擎。</p>';
    return;
  }
  for (const conn of state.connections) {
    const card = document.createElement('div');
    card.className = 'connected-card';
    const isActive = conn.id === state.activeId;
    card.style.borderColor = isActive ? '#a9a0c8' : '';
    card.innerHTML = `
      <i class="dot" style="${isActive ? '' : 'background:#c6c3cd'}"></i>
      <div style="min-width:0">
        <strong>${escapeHTML(conn.name)}${isActive ? ' · 当前' : ''}</strong>
        <small>${escapeHTML(conn.mode === 'plugin' ? (conn.plugin || '插件接入') : (conn.model || conn.endpoint || 'API'))}</small>
      </div>
      <button type="button" data-remove="${escapeHTML(conn.id)}">移除</button>`;
    card.style.cursor = 'pointer';
    card.addEventListener('click', event => {
      if (event.target.closest('[data-remove]')) return;
      state.activeId = isActive ? '' : conn.id;
      saveConnections();
      renderConnections();
      renderStatus();
      toast(state.activeId ? `对话将转交给 ${conn.name}` : '已切回本地引擎');
    });
    card.querySelector('[data-remove]').onclick = event => {
      event.stopPropagation();
      state.connections = state.connections.filter(c => c.id !== conn.id);
      if (state.activeId === conn.id) state.activeId = '';
      saveConnections();
      renderConnections();
      renderStatus();
      toast(`已移除 ${conn.name}`);
    };
    box.appendChild(card);
  }
}

function renderConnectorList() {
  const root = $('#agent-select');
  const trigger = $('#agent-select-trigger');
  const label = $('#agent-select-label');
  const menu = $('#agent-select-menu');
  const list = $('#agent-select-list');
  const pill = $('#agent-select-pill');
  if (!root || !list) return;

  const STEP = 35;
  let chosen = -1;
  list.querySelectorAll('.glide-select__option').forEach(node => node.remove());

  const items = [{id: 'suifeng', name: 'suifeng', vendor: '站内', mode: 'local'}, ...CONNECTORS];
  const options = items.map((conn, index) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'glide-select__option';
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.dataset.index = String(index);
    option.innerHTML =
      `<span class="glide-select__name">${escapeHTML(conn.name)}</span>` +
      `<span class="glide-select__tag">${conn.mode === 'api' ? 'API' : conn.mode === 'local' ? '本地' : '插件'}</span>` +
      '<svg class="glide-select__check" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 7"/></svg>';
    option.addEventListener('mouseenter', () => movePill(index));
    option.addEventListener('focus', () => movePill(index));
    option.addEventListener('click', () => {
      closeMenu();
      if (conn.mode === 'local') {
        state.activeId = '';
        saveConnections();
        renderStatus();
        choose(index);
        return;
      }
      openConnectDialog(conn);
      const dialog = document.querySelector('dialog.connect-dialog');
      if (dialog) {
        dialog.addEventListener('close', () => {
          renderStatus();
          syncFromState();
        }, {once: true});
      }
    });
    list.appendChild(option);
    return option;
  });

  function movePill(index) {
    if (index < 0) return;
    pill.style.opacity = '1';
    pill.style.transform = `translateY(${index * STEP}px)`;
  }

  function choose(index) {
    chosen = index;
    options.forEach((node, i) => node.setAttribute('aria-selected', String(i === index)));
    label.textContent = items[index].name;
    const current = $('#agent-current');
    if (current) current.textContent = items[index].name;
    const note = $('#agent-current-note');
    if (note) note.textContent = items[index].mode === 'local' ? '已接入 · 本地引擎' : (items[index].mode === 'api' ? '已接入 · API' : '已接入 · 插件');
    label.removeAttribute('data-empty');
  }

  function syncFromState() {
    const id = state.activeId || 'suifeng';
    const index = items.findIndex(item => item.id === id);
    choose(index >= 0 ? index : 0);
  }

  function openMenu() {
    menu.dataset.state = 'open';
    trigger.setAttribute('aria-expanded', 'true');
    if (chosen >= 0) movePill(chosen);
  }

  function closeMenu() {
    menu.dataset.state = 'closed';
    trigger.setAttribute('aria-expanded', 'false');
  }

  syncFromState();

  trigger.addEventListener('click', event => {
    event.stopPropagation();
    if (menu.dataset.state === 'open') closeMenu();
    else openMenu();
  });

  document.addEventListener('click', event => {
    if (!root.contains(event.target)) closeMenu();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });

  list.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const current = options.indexOf(document.activeElement);
    const next = event.key === 'ArrowDown'
      ? Math.min(options.length - 1, current + 1)
      : Math.max(0, current - 1);
    options[next].focus();
  });
}

function pluginSnippet(conn) {
  const snippets = {
    cursor: 'code .  # 在项目目录打开，再用 Cursor 的 Chat 读取 SKILL.md',
    copilot: '在 VS Code 扩展市场安装 GitHub Copilot，登录后在 Chat 里 @workspace 引用技能',
    vscode: 'code --folder-uri vscode-remote://… 或用 code . 直接打开导出的工程包',
    'claude-code': 'npm i -g @anthropic-ai/claude-code && claude  # 在工程目录内运行',
    coze: '在扣子创建 Bot → 插件 → 导入 OpenAPI schema，指向你的服务地址',
    dify: 'Dify → 应用 → API 访问，把 endpoint 填到上面「API」方式里'
  };
  return snippets[conn.id] || '在对应客户端里安装扩展，或把工程包拖进去。';
}

function openConnectDialog(conn) {
  const dialog = document.createElement('dialog');
  dialog.className = 'connect-dialog';
  const isApi = conn.mode === 'api';
  dialog.innerHTML = `
    <p class="eyebrow">CONNECT / ${escapeHTML(conn.vendor).toUpperCase()}</p>
    <h2>接入 ${escapeHTML(conn.name)}</h2>
    <p class="dialog-note">${
      isApi
        ? '填 OpenAI 兼容接口即可直接对话。密钥只保存在当前账号的沙盒里，由账号服务加密保存。请求通过云端转发，供应商密钥无效、余额不足或服务故障会显示具体原因。'
        : '这类工具以插件方式接入：保存后会记录在你的沙盒里，并给出配置方式。'
    }</p>
    ${isApi ? `
    <form class="connect-form" id="connect-form">
      <label>接口地址 endpoint
        <input id="c-endpoint" value="${escapeHTML(conn.endpoint || '')}" placeholder="https://api.example.com/v1" spellcheck="false">
      </label>
      <div class="field-pair">
        <label>模型 model
          <input id="c-model" value="${escapeHTML(conn.model || '')}" placeholder="model-name" spellcheck="false">
        </label>
        <label>密钥 key
          <input id="c-key" type="password" placeholder="sk-…" spellcheck="false" autocomplete="off">
        </label>
      </div>
    </form>` : `
    <div class="plugin-block">
      插件接入不会把密钥交给浏览器。按下面对应客户端的方式配置：
      <code>${escapeHTML(pluginSnippet(conn))}</code>
    </div>`}
    <div class="connect-actions">
      <button class="button-dark" id="c-save">保存接入</button>
      ${isApi ? '<button class="button-line" id="c-test">测试连接</button>' : ''}
      <button class="text-button" id="c-cancel" style="font-size:12px;color:#8d9382">取消</button>
    </div>
    <p class="agent-note" id="c-note">密钥由账号服务使用 Windows 本地密钥加密保存，请勿在公共电脑上保存</p>`;

  document.body.appendChild(dialog);
  dialog.showModal();

  dialog.querySelector('#c-cancel').onclick = () => dialog.close();
  dialog.addEventListener('close', () => dialog.remove());

  dialog.querySelector('#c-save').onclick = () => {
    const endpoint = dialog.querySelector('#c-endpoint')?.value.trim() || conn.endpoint || '';
    const model = dialog.querySelector('#c-model')?.value.trim() || conn.model || '';
    const key = dialog.querySelector('#c-key')?.value.trim() || '';
    const record = {
      id: conn.id,
      name: conn.name,
      vendor: conn.vendor,
      mode: conn.mode,
      endpoint,
      model,
      key,
      compatible: !!conn.compatible,
      plugin: conn.plugin || '',
      at: Date.now()
    };
    const existing = state.connections.findIndex(c => c.id === conn.id);
    if (existing >= 0) state.connections[existing] = record;
    else state.connections.push(record);
    state.activeId = conn.id;
    saveConnections();
    renderConnections();
    renderStatus();
    dialog.close();
    toast(`已接入 ${conn.name}，之后的对话会转交给它`);
  };

  const test = dialog.querySelector('#c-test');
  if (test) {
    test.onclick = async () => {
      const endpoint = dialog.querySelector('#c-endpoint').value.trim();
      const model = dialog.querySelector('#c-model').value.trim();
      const key = dialog.querySelector('#c-key').value.trim();
      const note = dialog.querySelector('#c-note');
      if (!endpoint || !model) {
        note.textContent = '先填 endpoint 和 model。';
        return;
      }
      test.disabled = true;
      note.textContent = '正在请求接口…';
      try {
        const reply = await callRemote(
          {endpoint, model, key, compatible: true, name: conn.name},
          [{role: 'user', content: '用一句话介绍你自己'}],
          {timeout: 20000}
        );
        note.textContent = `连接成功：${reply.slice(0, 120)}`;
        note.style.color = '#5f7a4e';
      } catch (error) {
        note.textContent = `连接失败：${error.message}`;
        note.style.color = '#a2685c';
      } finally {
        test.disabled = false;
      }
    };
  }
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
    if (!state.messages.length) return;
    state.messages = [];
    saveChat();
    state.chips = [];
    renderChips();
    renderMessages();
    toast('对话已清空');
  };
}
