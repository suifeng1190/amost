/* ── TMY Skill Orbit · 登录流程（静态演示版） ──────────────────────────
   说明：这是纯前端演示。验证码在本机生成并直接展示，账号信息保存在
   localStorage。接入真实登录时，把 sendCode / verifyCode / signIn 换成
   后端接口即可，其余交互不用改。
   ------------------------------------------------------------------ */

import {createOrb} from './orb.js';
import {validSession} from './gate-rules.js';
import {saveSession, isLoggedIn} from './sandbox.js';
import * as live from './auth-client.js';

const ENTRY_KEY = 'tmy-entry';
const USER_KEY = 'tmy-user';
const ACCOUNTS_KEY = 'tmy-accounts';
const NEXT = (new URLSearchParams(location.search).get('next') || '').replace(/[^a-z0-9._-]/gi, '');
const nextPage = () => NEXT || 'library.html';
const nextQuery = () => (NEXT ? `?next=${encodeURIComponent(NEXT)}` : '');
const CODE_TTL = 5 * 60 * 1000;
const RESEND_MS = 60 * 1000;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ── 基础工具 ─────────────────────────────────────────────── */

let toastTimer;
function toast(message, ms = 3200) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function buzz(ms = 220) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

function shake(el) {
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

async function hashPassword(password) {
  try {
    const data = new TextEncoder().encode(`tmy-orbit::${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    // file:// 等没有 SubtleCrypto 的场景，退回简单散列（仅演示）
    let h = 5381;
    for (const ch of password) h = (h * 33) ^ ch.codePointAt(0);
    return `fallback-${(h >>> 0).toString(16)}`;
  }
}

/* ── 账号存储 ─────────────────────────────────────────────── */

function readAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function writeAccounts(accounts) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {}
}

function findAccount(account) {
  return readAccounts()[account.toLowerCase()] || null;
}

function saveAccount(account, patch) {
  const accounts = readAccounts();
  const key = account.toLowerCase();
  accounts[key] = {...(accounts[key] || {}), ...patch, account, updatedAt: Date.now()};
  writeAccounts(accounts);
}

function currentUser() {
  try {
    const raw = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    return raw && raw.account ? raw : null;
  } catch {
    return null;
  }
}

function signIn(user) {
  /* 长期会话：同一浏览器下次打开直接是登录态，不再走验证码 */
  saveSession({...user, method: user.method || 'code'});
}

/* 真实服务的登录收尾：带上服务端签发的 token */
function enter(result, account, channel, method) {
  const who = (result && result.account) || account;
  signIn({
    account: who,
    channel,
    method,
    ...(result && result.token ? {token: result.token, live: true, expiresAt: result.expiresAt} : {})
  });
  saveAccount(who, {lastLoginAt: Date.now()});
  setTimeout(() => location.assign(nextPage()), result ? 460 : 620);
}

async function liveCall(button, errorBox, busyText, run, onError) {
  const label = button.textContent;
  button.dataset.busy = 'true';
  button.textContent = busyText;
  try {
    await run();
  } catch (error) {
    button.dataset.busy = 'false';
    button.textContent = label;
    const message = error.message || '没有成功，再试一次。';
    if (errorBox) errorBox.textContent = message;
    if (typeof onError === 'function') onError(error);
  }
}

/* ── 验证码（演示实现） ───────────────────────────────────── */

const codeStore = new Map();
const cooldownTimers = new Map();

function codeKey(purpose, account) {
  return `${purpose}::${account.toLowerCase()}`;
}

function issueCode(purpose, account) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  codeStore.set(codeKey(purpose, account), {code, exp: Date.now() + CODE_TTL});
  return code;
}

function verifyCode(purpose, account, input) {
  const record = codeStore.get(codeKey(purpose, account));
  if (!record) return '请先获取验证码。';
  if (Date.now() > record.exp) return '验证码已过期，请重新获取。';
  if (String(input).trim() !== record.code) return '验证码不正确，请检查后重试。';
  codeStore.delete(codeKey(purpose, account));
  return '';
}

function startCooldown(button, ms = RESEND_MS) {
  const label = button.textContent;
  const until = Date.now() + ms;
  button.disabled = true;
  const previous = cooldownTimers.get(button);
  if (previous) clearInterval(previous);
  const render = () => {
    const left = Math.ceil((until - Date.now()) / 1000);
    if (left <= 0) {
      clearInterval(timer);
      cooldownTimers.delete(button);
      button.disabled = false;
      button.textContent = '重新发送';
      return;
    }
    button.textContent = `${left} 秒后重发`;
  };
  const timer = setInterval(render, 250);
  cooldownTimers.set(button, timer);
  button.dataset.label = label;
  render();
}

/* ── 表单校验 ─────────────────────────────────────────────── */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const PHONE_RE = /^1[3-9]\d{9}$/;
const CODE_RE = /^\d{6}$/;

function checkPassword(password) {
  if (password.length < 8) return '密码至少 8 位。';
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return '密码需要同时包含字母和数字。';
  return '';
}

function markInvalid(input, invalid) {
  if (!input) return;
  input.setAttribute('aria-invalid', invalid ? 'true' : 'false');
}

/* ── 视图与标签切换 ───────────────────────────────────────── */

const VIEW_COPY = {
  login: {eyebrow: 'WELCOME BACK / SIGN IN'},
  register: {eyebrow: 'CREATE YOUR ORBIT / SIGN UP'},
  reset: {eyebrow: 'RECOVER ACCESS / RESET PASSWORD'},
};

const channelState = {login: 'email', register: 'email', reset: 'email'};
let loginMode = 'code';

function showView(name) {
  $$('.auth-view').forEach(view => view.classList.toggle('is-active', view.id === `view-${name}`));
  const backText = $('#auth-back-text');
  if (backText) backText.textContent = name === 'login' ? '返回星球' : '返回登录';
  const back = $('#auth-back');
  if (back) {
    if (name === 'login') {
      back.setAttribute('href', 'index.html');
      back.onclick = null;
    } else {
      back.setAttribute('href', '#');
      back.onclick = event => {
        event.preventDefault();
        showView('login');
      };
    }
  }
  const focusTarget = $(`#view-${name} input:not([type=password])`);
  if (focusTarget && window.matchMedia('(min-width: 981px)').matches) {
    setTimeout(() => focusTarget.focus({preventScroll: true}), 180);
  }
}

function setChannel(formName, channel) {
  channelState[formName] = channel;
  const root = $(`#${formName}-form`);
  if (!root) return;
  $$('.auth-tab', root).forEach(tab => {
    tab.setAttribute('aria-selected', String(tab.dataset.channel === channel));
  });
  $$('[data-for]', root).forEach(field => {
    const key = field.dataset.for;
    if (key === 'email' || key === 'phone') field.hidden = key !== channel;
  });
  const input = $(`#${formName}-${channel}`);
  if (input) input.focus({preventScroll: true});
}

function currentAccount(formName) {
  const channel = channelState[formName];
  const input = $(`#${formName}-${channel}`);
  return {channel, input, value: input ? input.value.trim() : ''};
}

function accountError(channel, value) {
  if (!value) return channel === 'email' ? '请填写邮箱地址。' : '请填写手机号。';
  if (channel === 'email' && !EMAIL_RE.test(value)) return '邮箱格式看起来不太对。';
  if (channel === 'phone' && !PHONE_RE.test(value)) return '请输入 11 位有效的手机号。';
  return '';
}

/* ── 登录模式（验证码 / 密码） ────────────────────────────── */

function applyLoginMode(mode) {
  loginMode = mode;
  const form = $('#login-form');
  const codeField = $('#login-code')?.closest('.field');
  const passwordField = $('#login-password')?.closest('.field');
  if (codeField) codeField.hidden = mode === 'password';
  if (passwordField) passwordField.hidden = mode !== 'password';
  const toggle = $('#login-mode-toggle');
  if (toggle) toggle.textContent = mode === 'password' ? '切换为验证码登录' : '切换为密码登录';
  const sub = $('.auth-sub');
  if (sub && $('#view-login').classList.contains('is-active')) {
    sub.textContent = mode === 'password'
      ? '输入账号与密码登录。忘记密码可以用验证码重新设置。'
      : '用邮箱或手机号获取验证码即可进入，也可以用 Google、Apple 直接登录。';
  }
  $('#login-error').textContent = '';
  const target = mode === 'password' ? $('#login-password') : $(`#login-${channelState.login}`);
  if (target) target.focus({preventScroll: true});
}

/* ── 提交：登录 ───────────────────────────────────────────── */

async function handleLogin(event) {
  event.preventDefault();
  const errorBox = $('#login-error');
  const submit = $('#login-submit');
  errorBox.textContent = '';
  const {channel, input, value} = currentAccount('login');

  const accError = accountError(channel, value);
  if (accError) {
    errorBox.textContent = accError;
    markInvalid(input, true);
    shake(input);
    buzz();
    return;
  }
  markInvalid(input, false);

  if (loginMode === 'password') {
    const passwordInput = $('#login-password');
    const password = passwordInput.value;
    if (!password) {
      errorBox.textContent = '请输入登录密码。';
      shake(passwordInput);
      return;
    }
    if (live.isLive()) {
      await liveCall(submit, errorBox, '正在登录…', async () => {
        const result = await live.passwordLogin({channel, account: value, password});
        enter(result, value, channel, 'password');
      }, () => {
        markInvalid(passwordInput, true);
        shake(passwordInput);
        buzz();
      });
      return;
    }
    const record = findAccount(value);
    if (!record) {
      errorBox.textContent = '这个账号还没有注册，先创建一个吧。';
      shake(input);
      return;
    }
    if (!record.passwordHash) {
      errorBox.textContent = '该账号尚未设置密码，请用验证码登录或找回密码。';
      return;
    }
    if (record.passwordHash !== await hashPassword(password)) {
      errorBox.textContent = '密码不正确。可以用验证码登录，或点「忘记密码」重置。';
      shake(passwordInput);
      buzz();
      return;
    }
  } else {
    const codeInput = $('#login-code');
    if (live.isLive()) {
      await liveCall(submit, errorBox, '正在登录…', async () => {
        const result = await live.verifyCode({
          purpose: 'login',
          channel,
          account: value,
          code: codeInput.value.trim()
        });
        enter(result, value, channel, 'code');
      }, () => {
        markInvalid(codeInput, true);
        shake(codeInput);
        buzz();
      });
      return;
    }
    const problem = verifyCode('login', value, codeInput.value);
    if (problem) {
      errorBox.textContent = problem;
      markInvalid(codeInput, true);
      shake(codeInput);
      buzz();
      return;
    }
    markInvalid(codeInput, false);
  }

  submit.dataset.busy = 'true';
  submit.textContent = '正在进入星球…';
  enter(null, value, channel, loginMode === 'password' ? 'password' : 'code');
}

/* ── 提交：注册 ───────────────────────────────────────────── */

async function handleRegister(event) {
  event.preventDefault();
  const errorBox = $('#register-error');
  const submit = $('#register-submit');
  errorBox.textContent = '';
  const {channel, input, value} = currentAccount('register');

  const accError = accountError(channel, value);
  if (accError) {
    errorBox.textContent = accError;
    markInvalid(input, true);
    shake(input);
    return;
  }
  markInvalid(input, false);

  const codeInput = $('#register-code');
  const passwordInput = $('#register-password');
  const confirmInput = $('#register-confirm');
  const password = passwordInput.value;
  const confirm = confirmInput.value;

  const weak = checkPassword(password);
  if (weak) {
    errorBox.textContent = weak;
    shake(passwordInput);
    return;
  }
  if (password !== confirm) {
    errorBox.textContent = '两次输入的密码不一致。';
    shake(confirmInput);
    return;
  }

  if (live.isLive()) {
    if (!CODE_RE.test(codeInput.value.trim())) {
      errorBox.textContent = '请填写 6 位验证码。';
      markInvalid(codeInput, true);
      shake(codeInput);
      return;
    }
    await liveCall(submit, errorBox, '正在创建…', async () => {
      const result = await live.verifyCode({
        purpose: 'register',
        channel,
        account: value,
        code: codeInput.value.trim(),
        password
      });
      toast('账号已创建，正在进入技能库');
      enter(result, value, channel, 'register');
    }, () => {
      markInvalid(codeInput, true);
      shake(codeInput);
    });
    return;
  }

  const problem = verifyCode('register', value, codeInput.value);
  if (problem) {
    errorBox.textContent = problem;
    markInvalid(codeInput, true);
    shake(codeInput);
    return;
  }
  markInvalid(codeInput, false);

  if (findAccount(value)) {
    errorBox.textContent = '这个账号已经注册过了，直接登录即可。';
    shake(input);
    return;
  }

  submit.dataset.busy = 'true';
  submit.textContent = '正在创建…';
  saveAccount(value, {channel, passwordHash: await hashPassword(password), createdAt: Date.now()});
  signIn({account: value, channel, method: 'register'});
  toast('账号已创建，正在进入技能库');
  setTimeout(() => location.assign(nextPage()), 720);
}

/* ── 提交：重置密码 ───────────────────────────────────────── */

async function handleReset(event) {
  event.preventDefault();
  const errorBox = $('#reset-error');
  const submit = $('#reset-submit');
  errorBox.textContent = '';
  const {channel, input, value} = currentAccount('reset');

  const accError = accountError(channel, value);
  if (accError) {
    errorBox.textContent = accError;
    markInvalid(input, true);
    shake(input);
    return;
  }
  markInvalid(input, false);

  const codeInput = $('#reset-code');
  const passwordInput = $('#reset-password');
  const confirmInput = $('#reset-confirm');
  const password = passwordInput.value;
  const confirm = confirmInput.value;

  const weak = checkPassword(password);
  if (weak) {
    errorBox.textContent = weak;
    shake(passwordInput);
    return;
  }
  if (password !== confirm) {
    errorBox.textContent = '两次输入的密码不一致。';
    shake(confirmInput);
    return;
  }

  if (live.isLive()) {
    if (!CODE_RE.test(codeInput.value.trim())) {
      errorBox.textContent = '请填写 6 位验证码。';
      markInvalid(codeInput, true);
      shake(codeInput);
      return;
    }
    await liveCall(submit, errorBox, '正在重置…', async () => {
      await live.verifyCode({
        purpose: 'reset',
        channel,
        account: value,
        code: codeInput.value.trim(),
        password
      });
      finishReset(channel, value, submit);
    }, () => {
      markInvalid(codeInput, true);
      shake(codeInput);
    });
    return;
  }

  const problem = verifyCode('reset', value, codeInput.value);
  if (problem) {
    errorBox.textContent = problem;
    markInvalid(codeInput, true);
    shake(codeInput);
    return;
  }
  markInvalid(codeInput, false);

  submit.dataset.busy = 'true';
  submit.textContent = '正在重置…';
  saveAccount(value, {channel, passwordHash: await hashPassword(password), resetAt: Date.now()});
  finishReset(channel, value, submit);
}

function finishReset(channel, value, submit) {
  setTimeout(() => {
    submit.dataset.busy = 'false';
    submit.textContent = '重置密码';
    toast('密码已重置，请用新密码登录');
    showView('login');
    setChannel('login', channel);
    applyLoginMode('password');
    const target = $(`#login-${channel}`);
    if (target) target.value = value;
  }, 700);
}

/* ── 发送验证码 ───────────────────────────────────────────── */

async function handleSendCode(button) {
  const purpose = button.dataset.send;
  const {channel, input, value} = currentAccount(purpose);
  const errorBox = $(`#${purpose}-error`);
  const problem = accountError(channel, value);
  if (problem) {
    if (errorBox) errorBox.textContent = problem;
    markInvalid(input, true);
    shake(input);
    return;
  }
  markInvalid(input, false);
  if (errorBox) errorBox.textContent = '';

  /* 真实模式：交给 Worker 发，验证码不进浏览器 */
  if (live.isLive()) {
    const hint = $(`#hint-${purpose}`);
    const label = button.textContent;
    button.disabled = true;
    button.textContent = '发送中…';
    try {
      const result = await live.sendCode({purpose, channel, account: value});
      button.disabled = false;
      button.textContent = label;
      startCooldown(button);
      if (hint) {
        hint.textContent = result.devCode
          ? `测试模式验证码 ${result.devCode}（5 分钟内有效）`
          : `验证码已发到 ${result.masked}，5 分钟内有效。`;
        hint.hidden = false;
      }
      if (result.devCode) {
        const codeInput = $(`#${purpose}-code`);
        if (codeInput) codeInput.value = result.devCode;
      }
      toast(`验证码已发送到 ${result.masked}`, 5000);
      const codeInput = $(`#${purpose}-code`);
      if (codeInput) codeInput.focus({preventScroll: true});
    } catch (error) {
      button.disabled = false;
      button.textContent = label;
      if (errorBox) errorBox.textContent = error.message;
      toast(error.message, 5200);
    }
    return;
  }

  const code = issueCode(purpose, value);
  startCooldown(button);

  const hint = $(`#hint-${purpose}`);
  if (hint) {
    hint.textContent = `演示验证码 ${code}（5 分钟内有效）`;
    hint.hidden = false;
  }
  const codeInput = $(`#${purpose}-code`);
  if (codeInput) {
    codeInput.value = code;
    codeInput.focus({preventScroll: true});
  }
  toast(`验证码已生成：${code}　演示环境直接填入`, 6000);
}

/* ── 第三方登录 ───────────────────────────────────────────── */

async function googleCredential(credential) {
  toast('正在向认证服务确认 Google 身份…');
  $$('[data-oauth]').forEach(btn => (btn.disabled = true));
  try {
    const result = await live.googleLogin(credential);
    toast('Google 授权成功，正在进入技能库');
    enter(result, result.account, 'google', 'oauth');
  } catch (error) {
    $$('[data-oauth]').forEach(btn => (btn.disabled = false));
    toast(error.message || 'Google 登录没有成功', 5200);
  }
}

function handleOAuth(provider) {
  if (provider === 'google' && live.isLive() && live.GOOGLE_CLIENT_ID) {
    toast('正在打开 Google 授权…');
    if (window.google?.accounts?.id) window.google.accounts.id.prompt();
    return;
  }

  const demoAccounts = {google: 'demo@gmail.com', apple: 'demo@icloud.com'};
  const labels = {google: 'Google', apple: 'Apple'};
  toast(`正在通过 ${labels[provider]} 授权（本地模拟）`);
  const buttons = $$('[data-oauth]');
  buttons.forEach(btn => (btn.disabled = true));
  setTimeout(() => {
    signIn({account: demoAccounts[provider], channel: provider, method: 'oauth'});
    toast(`${labels[provider]} 授权成功，正在进入技能库`);
    setTimeout(() => location.assign(nextPage()), 460);
  }, 1150);
}

/* ── 初始化 ───────────────────────────────────────────────── */

function guard() {
  /* 已经有长期会话：不必再登一次 */
  if (isLoggedIn()) {
    location.replace(nextPage());
    return false;
  }
  const entered = Number(sessionStorage.getItem(ENTRY_KEY) || 0);
  if (!validSession(entered)) {
    sessionStorage.removeItem(ENTRY_KEY);
    location.replace('index.html' + nextQuery());
    return false;
  }
  return true;
}

function bind() {
  $$('[data-tabs]').forEach(group => {
    const formName = group.dataset.tabs;
    $$('.auth-tab', group).forEach(tab => {
      tab.addEventListener('click', () => setChannel(formName, tab.dataset.channel));
    });
  });

  $$('[data-send]').forEach(button => {
    button.addEventListener('click', () => handleSendCode(button));
  });

  $$('[data-goto]').forEach(button => {
    button.addEventListener('click', () => {
      const target = button.dataset.goto;
      showView(target);
      if (target === 'login') applyLoginMode('code');
    });
  });

  ['login', 'register', 'reset'].forEach(name => {
    $$(`#${name}-form input`).forEach(input => {
      input.addEventListener('input', () => markInvalid(input, false));
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          $(`#${name}-form`).requestSubmit();
        }
      });
    });
  });

  $('#login-form').addEventListener('submit', handleLogin);
  $('#register-form').addEventListener('submit', handleRegister);
  $('#reset-form').addEventListener('submit', handleReset);

  $('#login-mode-toggle').addEventListener('click', () => {
    applyLoginMode(loginMode === 'code' ? 'password' : 'code');
  });

  $$('[data-oauth]').forEach(button => {
    button.addEventListener('click', () => handleOAuth(button.dataset.oauth));
  });
}

function bootOrb() {
  const host = $('#auth-orb');
  if (!host) return;
  try {
    createOrb(host, {motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches});
  } catch {
    host.classList.add('orb-fallback');
  }
}

/* ── 模式标识与真实服务接线 ───────────────────────────────── */

async function bootLive() {
  const mode = live.describeMode();
  const badge = $('.demo-badge');
  if (badge) {
    badge.classList.toggle('is-live', mode.mode === 'live');
    badge.innerHTML = `<i></i>${mode.mode === 'live' ? 'LIVE MODE' : 'DEMO MODE'}`;
  }
  const modeNote = $('#auth-mode');
  if (modeNote) {
    modeNote.textContent = mode.text;
    modeNote.dataset.mode = mode.mode;
  }
  if (!live.isLive()) return;

  const socialNote = $('.social-note');
  if (socialNote) {
    socialNote.textContent = 'Google 凭据由 Google 直接签发，认证服务验签后建立会话；Apple 需要开发者账号，暂留演示。';
  }

  const caps = await live.health(true);
  const googleReady = live.GOOGLE_CLIENT_ID && (!caps.providers || caps.providers.google !== false);
  if (!googleReady) {
    if (socialNote && live.GOOGLE_CLIENT_ID === '') {
      socialNote.textContent = '认证服务已连接，但还没填 GOOGLE_CLIENT_ID，Google 按钮暂时仍是演示。';
    }
    return;
  }

  const slot = $('#google-slot');
  const googleButton = $('[data-oauth="google"]');
  try {
    await live.initGoogle(live.GOOGLE_CLIENT_ID, googleCredential);
    if (slot) {
      slot.hidden = false;
      const painted = live.renderGoogleButton(slot, {width: Math.min(slot.clientWidth || 360, 360)});
      if (painted && googleButton) googleButton.hidden = true;
    }
  } catch (error) {
    toast(error.message || 'Google 授权脚本没能加载', 5200);
  }
}

function init() {
  if (!guard()) return;
  bind();
  bootOrb();
  bootLive();
  const params = new URLSearchParams(location.search);
  const view = params.get('view');
  if (view && VIEW_COPY[view]) showView(view);
  if (params.get('mode') === 'password') applyLoginMode('password');
}

init();
