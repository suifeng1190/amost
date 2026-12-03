/* ── 隨風 Skill Orbit · 顶部导航 ───────────────────────────────────
   技能 / 资源 / Agent / 创建 / 帮助 —— 五个入口在首页、技能库、登录页
   和所有独立页共用一份实现，避免各页面各写一套。
   ------------------------------------------------------------------ */

import {isLoggedIn, getSession, clearSession, displayName, sandbox} from './sandbox.js?v=20261202-workspace23';
import {logout as revokeSession} from './auth-client.js?v=20261202-workspace23';
import {mountStickyNavigation} from './nav-effects.js?v=20261202-workspace23';

export const NAV_ITEMS = [
  {id: 'skills', label: '技能', href: 'library.html', auth: false},
  {id: 'resources', label: '资源', href: 'resources.html', auth: true},
  {id: 'agent', label: 'Agent', href: 'agent.html', auth: true, badge: true},
  {id: 'create', label: '创建', href: 'create.html', auth: true},
  {id: 'help', label: '帮助', href: 'help.html', auth: false}
];

export function navHTML(active = '') {
  return `<nav class="top-nav" aria-label="主导航">${NAV_ITEMS.map(item => {
    const cls = ['nav-link', item.id === active ? 'active' : ''].filter(Boolean).join(' ');
    const current = item.id === active ? ' aria-current="page"' : '';
    return `<a class="${cls}" href="${item.href}" data-nav="${item.id}"${current}${
      item.auth ? ' data-requires-login="1"' : ''
    }>${item.badge ? '<i class="nav-dot" aria-hidden="true"></i>' : ''}${item.label}</a>`;
  }).join('')}</nav>`;
}

function nextFromHere() {
  const file = location.pathname.split('/').pop() || 'index.html';
  if (!/\.html?$/.test(file) || file === 'index.html') return '';
  return file + location.search;
}

export function bindNav() {
  const nav = document.querySelector('.top-nav');
  if (!nav) return;
  mountStickyNavigation(nav);
  nav.addEventListener('click', event => {
    const link = event.target.closest('[data-requires-login]');
    if (!link || isLoggedIn()) return;
    event.preventDefault();
    const target = link.getAttribute('href');
    if (location.pathname.endsWith('index.html') || /\/$/.test(location.pathname)) {
      if (typeof window.__orbitGate === 'function') window.__orbitGate(target);
      else location.assign(`index.html?next=${encodeURIComponent(target)}`);
      return;
    }
    location.assign(`index.html?next=${encodeURIComponent(target)}`);
  });
}

/* ── 账号弹窗（独立页复用） ─────────────────────────────── */

const METHOD_LABEL = {
  code: '验证码登录',
  password: '密码登录',
  register: '注册后登录',
  oauth: '第三方授权',
  google: 'Google 授权',
  apple: 'Apple 授权',
  phone: '手机号登录',
  session: '本机长期会话'
};

export function accountFacts() {
  const s = getSession() || {};
  const way = METHOD_LABEL[s.method] || METHOD_LABEL[s.channel] || '验证码登录';
  const when = s.at ? new Date(s.at).toLocaleString('zh-CN', {hour12: false}) : '—';
  return {account: s.account || '', name: displayName(s.account), way, when};
}

export function bindAccountButton(onExit) {
  const button = document.querySelector('#profile-button');
  if (!button) return;
  if (!isLoggedIn()) {
    button.textContent = '·';
    button.onclick = () => location.assign('index.html');
    return;
  }
  button.textContent = displayName((getSession() || {}).account).slice(0, 1).toUpperCase();
  button.onclick = () => {
    const {account, name, way, when} = accountFacts();
    const dialog = document.createElement('dialog');
    dialog.className = 'info-dialog orbit-account-dialog';
    dialog.innerHTML = `
      <p class="eyebrow">ACCOUNT / SANDBOX</p>
      <h2>你好，<br>${escapeHTML(name)}</h2>
      <p class="dialog-description">
        账号：${escapeHTML(account || '—')}<br>
        登录方式：${way}<br>
        本次登录：${when}<br>
        沙盒编号：${(getSession() || {}).accountId || '—'}
      </p>
      <p class="about-fine">已收到 ${getSession()?.warnings || 0} 次病毒警告。第 3 次将封禁账号，冻结已保存的数据。</p>
      <button class="primary-button" id="sign-out">退出登录</button>
      <button class="text-button orbit-dialog-close">留在这里</button>`;
    document.body.appendChild(dialog);
    dialog.showModal();
    dialog.querySelector('.orbit-dialog-close').onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove());
    dialog.querySelector('#sign-out').onclick = async () => {
      const button=dialog.querySelector('#sign-out');button.disabled=true;button.textContent='正在保存…';
      if(!await sandbox.flush()){button.disabled=false;button.textContent='退出登录';toast('仍有未同步内容，请点击顶部「未同步 · 重试」后再退出');return;}
      try { await revokeSession(); } catch (err) { button.disabled=false;button.textContent='退出登录';toast(err.message);return; }
      clearSession();
      if (typeof onExit === 'function') onExit();
      else location.assign('index.html');
    };
  };
}

export function escapeHTML(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[ch]);
}

/* ── 独立页外壳 ─────────────────────────────────────────── */

export function toast(message, ms = 3200) {
  let el = document.querySelector('#toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), ms);
}

export function requireSession() {
  if (isLoggedIn()) return true;
  location.replace(`login.html?next=${encodeURIComponent(nextFromHere())}`);
  return false;
}
