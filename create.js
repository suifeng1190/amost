/* ── 创建页：写代码 → suifeng 识别 → 两份产物 ───────────────────── */

import {uploadFile,fileBlob} from './auth-client.js';
import JSZip from './vendor/zip.js';
import {mountShell} from './shell.js';
import {requireSession, escapeHTML, toast} from './nav.js';
import {sandbox, getSession, displayName} from './sandbox.js';
import {LANGUAGES, STARTERS, analyzeCode, analyzeSkillMd, skillMdTemplate, packageEntries, vscodeScaffold, chat, callRemote} from './suifeng.js?v=20261201-bugs1';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const DRAFT_KEY = 'drafts.current';

let record = null;
let typeTimer = null;
let caReady = false;

const draft = sandbox.read(DRAFT_KEY, null) || {};
const state = {
  name: draft.name || 'my-skill',
  language: draft.language || 'python',
  mode: draft.mode === 'skillmd' ? 'skillmd' : 'code',
  code: draft.code ?? STARTERS.python,
  skillmd: draft.skillmd ?? ''
};

if (requireSession()) {
  mountShell('create');
  init();
}

function init() {
  const select = $('#language');
  select.innerHTML = LANGUAGES.map(
    lang => `<option value="${lang.id}"${lang.id === state.language ? ' selected' : ''}>${lang.label} · ${lang.runtime}</option>`
  ).join('');

  const nameInput = $('#skill-name');
  const codeArea = $('#code');
  nameInput.value = state.name;
  if (state.mode === 'skillmd' && !state.skillmd.trim()) state.skillmd = skillMdTemplate(state.name);
  codeArea.value = state.mode === 'skillmd' ? state.skillmd : state.code;
  syncModeUI();

  $$('.mode-switch [data-mode]').forEach(button => {
    button.onclick = () => setMode(button.dataset.mode);
  });

  select.onchange = () => {
    const previous = STARTERS[state.language];
    state.language = select.value;
    if (!codeArea.value.trim() || codeArea.value === previous) {
      codeArea.value = STARTERS[state.language] || '';
      state.code = codeArea.value;
    }
    schedule({save: true});
  };

  nameInput.oninput = () => {
    state.name = nameInput.value;
    schedule({save: true});
  };

  codeArea.addEventListener('input', () => {
    if (state.mode === 'skillmd') state.skillmd = codeArea.value;
    else state.code = codeArea.value;
    schedule({save: true});
  });

  codeArea.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const start = codeArea.selectionStart;
    const end = codeArea.selectionEnd;
    codeArea.value = codeArea.value.slice(0, start) + '  ' + codeArea.value.slice(end);
    codeArea.selectionStart = codeArea.selectionEnd = start + 2;
    state.code = codeArea.value;
    schedule({save: true});
  });

  $('#reset-template').onclick = () => {
    if (state.mode === 'skillmd') {
      state.skillmd = skillMdTemplate(state.name);
      codeArea.value = state.skillmd;
    } else {
      codeArea.value = STARTERS[state.language] || '';
      state.code = codeArea.value;
    }
    schedule({save: true});
    toast('已回到当前运行时的模板');
  };

  if(!getSession()?.privateCatalogEnabled){const choice=document.createElement('select');choice.id='create-visibility';choice.setAttribute('aria-label','技能可见性');choice.innerHTML='<option value=private>私密</option><option value=public>公开</option>';$('#submit').before(choice);}
  $('#submit').onclick = submit;
  $('#download-workspace').onclick = downloadWorkspace;
  bindWorkspace();

  analyzeNow();
  updateMeta();
}

function schedule({save = false} = {}) {
  updateMeta();
  if (save) {
    clearTimeout(typeTimer);
    typeTimer = setTimeout(() => sandbox.write(DRAFT_KEY, state), 400);
  }
  clearTimeout(analyzeNow.timer);
  analyzeNow.timer = setTimeout(analyzeNow, 260);
}

function currentText() {
  return state.mode === 'skillmd' ? state.skillmd : state.code;
}

function syncModeUI() {
  const select = $('#language');
  const area = $('#code');
  if (!select || !area) return;
  select.disabled = state.mode === 'skillmd';
  area.placeholder = state.mode === 'skillmd' ? '把 SKILL.md 写在这里：frontmatter、使用说明、示例…' : '';
  document.querySelectorAll('.mode-switch [data-mode]').forEach(button => {
    button.classList.toggle('active', button.dataset.mode === state.mode);
  });
}

function setMode(mode) {
  if (mode === state.mode) return;
  state.mode = mode;
  const area = $('#code');
  if (mode === 'skillmd') {
    if (!state.skillmd.trim()) state.skillmd = skillMdTemplate(state.name);
    area.value = state.skillmd;
  } else {
    area.value = state.code;
  }
  syncModeUI();
  schedule({save: true});
}

function updateMeta() {
  const text = currentText();
  const lines = text ? text.split(/\r?\n/).length : 0;
  const bytes = new Blob([text]).size;
  $('#editor-meta').textContent = `${lines} 行 · ${bytes} B · 草稿自动保存`;
}

function analyzeNow() {
  const name = state.name.trim() || 'my-skill';
  if (state.mode === 'skillmd') {
    if (!state.skillmd.trim()) {
      record = null;
      $('#recog-name').textContent = name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'my-skill';
      $('#recog-confidence').textContent = '—';
      $('#recog-meter').style.width = '0%';
      return;
    }
    record = analyzeSkillMd(name, state.skillmd);
  } else {
    record = analyzeCode({name, language: state.language, code: state.code, description: ''});
  }
  renderRecognition(record);
  noteRecognition(record);
}

function renderRecognition(rec) {
  $('#recog-name').textContent = rec.slug;
  $('#recog-confidence').textContent = `${Math.round(rec.confidence * 100)}%`;
  $('#recog-meter').style.width = `${Math.round(rec.confidence * 100)}%`;
  $('#recog-language').textContent = `${rec.languageLabel} · ${rec.lineCount} 行`;
  $('#recog-runtime').textContent = rec.runtime;
  $('#recog-category').textContent = rec.categoryName;
  $('#recog-tags').innerHTML = rec.tags.slice(0, 6).map(t => `<span>${escapeHTML(t)}</span>`).join('');
  $('#recog-capabilities').textContent = rec.capabilities.length
    ? rec.capabilities.map(c => c.label).join('、')
    : '纯计算，无外部能力';
  const risks = $('#recog-risks');
  if (rec.risks.length) {
    risks.textContent = rec.risks.join('；');
    risks.classList.add('risk-row');
  } else {
    risks.textContent = '未发现明显风险';
    risks.classList.remove('risk-row');
  }
}

/* ── 提交：两份产物 ───────────────────────────────────────── */

async function submit() {
  const name = state.name.trim();
  if (!name) {
    toast('先给技能起个名字');
    $('#skill-name').focus();
    return;
  }
  if (name.length > 60) {
    toast('名字太长，60 个字符以内');
    return;
  }
  if (!currentText().trim()) {
    toast(state.mode === 'skillmd' ? 'SKILL.md 还是空的' : '代码还是空的');
    return;
  }

  const button = $('#submit');
  button.disabled = true;
  button.textContent = '打包中…';

  try {
    analyzeNow();
    const rec = record;
    let entries;
    if (state.mode === 'skillmd') {
      entries = {'SKILL.md': rec.manifest};
      if (rec.code) entries[`main.${rec.ext}`] = rec.code;
      entries['README.md'] = `# ${rec.name}\n\n${rec.summary}\n`;
    } else {
      entries = packageEntries(rec, state.code);
    }
    const zip = new JSZip();
    for (const [path, content] of Object.entries(entries)) zip.file(path, content);
    const blob = await zip.generateAsync({type: 'blob', compression: 'DEFLATE'});
    const saved = await uploadFile(blob,rec.slug+'.zip','skill',getSession()?.privateCatalogEnabled?'public':($('#create-visibility')?.value||'private'));
    const id = saved.id;

    const recognized = sandbox.read('recognized', []);
    recognized.unshift({...rec, id, owner: sandbox.id});
    sandbox.write('recognized', recognized.slice(0, 40));

    const mine = sandbox.read('skills', []);
    mine.unshift({
      id,
      name: rec.name,
      slug: rec.slug,
      language: rec.languageLabel,
      category: rec.categoryName,
      confidence: rec.confidence,
      at: Date.now()
    });
    sandbox.write('skills', mine.slice(0, 60));

    renderResult(rec, id, entries);
    if(saved.notes.length) toast(saved.notes.join('，')); else toast(`已提交：${rec.slug}，沙盒副本 + 识别副本各一份`);
  } catch (error) {
    toast('提交失败：' + error.message);
  } finally {
    button.disabled = false;
    button.innerHTML = `提交到沙盒 <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`;
  }
}

function renderResult(rec, id, entries) {
  const names = entries ? Object.keys(entries) : ['SKILL.md', 'main.' + rec.ext];
  const box = $('#result');
  box.className = 'result-stack';
  box.innerHTML = `
    <div class="copy-card">
      <span>COPY 01 / SANDBOX</span>
      <h4>沙盒副本</h4>
      <p>${escapeHTML(rec.slug)}.zip · ${escapeHTML(names.join(' + '))}<br>已归到「我的新技能」，可直接导入、下载。</p>
      <div class="copy-actions">
        <button data-act="download">下载 ZIP</button>
        <button data-act="library">去技能库</button>
      </div>
    </div>
    <div class="copy-card">
      <span>COPY 02 / SUIFENG</span>
      <h4>识别副本</h4>
      <p>${escapeHTML(rec.languageLabel)} · ${escapeHTML(rec.categoryName)}<br>置信度 ${Math.round(rec.confidence * 100)}% · ${rec.tags.slice(0, 4).join(' / ')}</p>
      <div class="copy-actions">
        <button data-act="manifest">查看 SKILL.md</button>
        <button data-act="report">识别报告</button>
      </div>
    </div>`;

  box.querySelector('[data-act="download"]').onclick = async () => {try {downloadBlob(await fileBlob(id), `${rec.slug}.zip`);} catch(e){toast(e.message);}};
  box.querySelector('[data-act="library"]').onclick = () => location.assign(`library.html?q=${encodeURIComponent(rec.slug)}`);
  box.querySelector('[data-act="manifest"]').onclick = () => showManifest(rec);
  box.querySelector('[data-act="report"]').onclick = () => {
    const {manifest, ...rest} = rec;
    downloadBlob(
      new Blob([JSON.stringify({...rest, id, account: getSession()?.account}, null, 2)], {type: 'application/json'}),
      `${rec.slug}-recognition.json`
    );
  };

  const mine = sandbox.read('skills', []);
  if (mine.length > 1) {
    const list = document.createElement('div');
    list.className = 'copy-card';
    list.innerHTML = `<span>SANDBOX / 已创建的技能</span><h4>这个账号做过 ${mine.length} 个</h4><p>${mine
      .slice(0, 4)
      .map(item => escapeHTML(item.slug))
      .join('<br>')}</p>`;
    box.appendChild(list);
  }
}

function showManifest(rec) {
  const dialog = document.createElement('dialog');
  dialog.className = 'info-dialog';
  dialog.innerHTML = `
    <p class="eyebrow">SKILL.MD / 识别副本</p>
    <h2 style="font-size:22px;margin:10px 0 14px">${escapeHTML(rec.slug)}</h2>
    <pre style="max-height:48vh;overflow:auto;background:#f6f5ee;border:1px solid #e4e4d7;border-radius:4px;padding:14px;font:11px/1.7 var(--mono);white-space:pre-wrap;margin:0 0 16px">${escapeHTML(rec.manifest)}</pre>
    <button class="primary-button" id="copy-md">复制全部</button>`;
  document.body.appendChild(dialog);
  dialog.showModal();
  dialog.addEventListener('close', () => dialog.remove());
  dialog.querySelector('#copy-md').onclick = async () => {
    await navigator.clipboard.writeText(rec.manifest).catch(() => {});
    toast('SKILL.md 已复制');
  };
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ── 本地工程 / VS Code ───────────────────────────────────── */

function bindWorkspace() {
  const pathInput = $('#workspace-path');

  $('#open-vscode').onclick = () => {
    const raw = pathInput.value.trim();
    if (!raw) {
      toast('先填你本地工程目录的路径');
      pathInput.focus();
      return;
    }
    const normalized = raw.replace(/\\/g, '/').replace(/^\/+/, '');
    location.href = `vscode://file/${encodeURI(normalized)}`;
    toast('正在唤起 VS Code；没反应说明没装或没注册协议');
  };

  $('#copy-command').onclick = async () => {
    const raw = pathInput.value.trim() || `C:/Users/${displayName(getSession()?.account)}/projects/${(record?.slug || 'my-skill')}`;
    const command = `code "${raw.replace(/\\/g, '/')}"`;
    try {
      await navigator.clipboard.writeText(command);
      toast('命令已复制：' + command);
    } catch {
      toast('复制失败，请手动选择：' + command);
    }
  };
}

async function downloadWorkspace() {
  if (!record) analyzeNow();
  const rec = record;
  const source = state.mode === 'skillmd' ? (rec.code || '') : state.code;
  const zip = new JSZip();
  for (const [path, content] of Object.entries(vscodeScaffold(rec, source))) {
    zip.file(path, content);
  }
  const blob = await zip.generateAsync({type: 'blob', compression: 'DEFLATE'});
  downloadBlob(blob, `${rec.slug}-workspace.zip`);
  toast('工程包已下载：解压后用 VS Code 打开，任务已配好');
}


/* ── 右栏 agent：实时检测 + 对话（沿用 agent 页选的模型） ─────────── */

const CA_KEY = 'create.agent.log';
const caState = {messages: sandbox.read(CA_KEY, []), busy: false, lastNote: ''};
let caConn = null;

function initCreateAgent() {
  try { initCreateAgentInner(); } catch (error) {
    const log = $('#ca-log');
    if (log) log.innerHTML = `<div class="ca-msg note">面板启动失败：${escapeHTML(error.message)}</div>`;
  }
}

function initCreateAgentInner() {
  const links = sandbox.read('agent.connections', []);
  const activeId = sandbox.read('agent.active', '');
  caConn = links.find(item => item.id === activeId) || null;
  const name = caConn ? caConn.name : 'suifeng';
  const nameEl = $('#ca-name');
  const statusEl = $('#ca-status');
  const dot = $('#ca-dot');
  if (nameEl) nameEl.textContent = name;
  if (statusEl) statusEl.textContent = caConn ? '实时检测 · 已接入' : '实时检测 · 本地引擎';
  if (dot && caConn) dot.classList.add('remote');

  renderCA();
  if (!caState.messages.length) {
    pushCA('note', caConn
      ? `已接入 ${caConn.name}，识别与提问都会用它回答。`
      : '本地引擎待命：识别与提问都在浏览器里完成。要换更强的模型，去 Agent 页选择。');
  }

  const form = $('#ca-form');
  if (form) form.onsubmit = onSubmitCA;
  $('#ca-input')?.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229){event.preventDefault();form?.requestSubmit();}
  });
  caReady = true;
  if (record) noteRecognition(record);
}

function renderCA() {
  const log = $('#ca-log');
  if (!log) return;
  log.innerHTML = caState.messages.map(m => `<div class="ca-msg ${m.role}">${escapeHTML(m.text)}</div>`).join('');
  log.scrollTop = log.scrollHeight;
}

function pushCA(role, text) {
  caState.messages.push({role, text, at: Date.now()});
  if (caState.messages.length > 40) caState.messages = caState.messages.slice(-40);
  sandbox.write(CA_KEY, caState.messages);
  renderCA();
}

function noteRecognition(rec) {
  if (!caReady || !rec) return;
  const summary = `${rec.languageLabel} · ${rec.lineCount} 行 · ${rec.categoryName}`;
  if (summary === caState.lastNote) return;
  caState.lastNote = summary;
  const risk = rec.risks.length ? ` · 注意：${rec.risks[0]}` : '';
  pushCA('note', `识别：${summary}${risk}`);
}

async function onSubmitCA(event) {
  event.preventDefault();
  if (caState.busy) return;
  const input = $('#ca-input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  pushCA('user', text);
  caState.busy = true;

  const context = `当前技能 ${state.name}，语言 ${state.language}，约 ${state.code.split(/\r?\n/).length} 行。`;
  try {
    if (caConn && caConn.endpoint && caConn.key && caConn.compatible) {
      try {
        const answer = await callRemote(caConn, [
          {role: 'system', content: `你是 suifeng，技能工坊里的助手。${context}回答简洁、具体、用中文。`},
          {role: 'user', content: text}
        ]);
        pushCA('agent', answer);
        return;
      } catch (error) {
        pushCA('agent', `（${caConn.name} 暂时没接通：${error.message}。下面由本地引擎回答）\n${chat(text, {}).text}`);
        return;
      }
    }
    pushCA('agent', chat(text, {}).text);
  } finally {
    caState.busy = false;
  }
}

if (getSession()) queueMicrotask(initCreateAgent);
