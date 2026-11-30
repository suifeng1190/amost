/* ── TMY Skill Orbit · 认证客户端 ────────────────────────────────────
   这里只有一件事：把「本地演示」换成「真实服务」。

   部署完 Cloudflare Worker 之后，把下面两行填上，整站就会自动切换：
     AUTH_API           Worker 地址，例如 https://orbit-auth.<你的>.workers.dev
     GOOGLE_CLIENT_ID   Google Cloud Console 里的 Web Client ID

   留空 = 演示模式（验证码本机生成、第三方登录本地模拟），行为与现在完全一致。
   ------------------------------------------------------------------ */

export const AUTH_API = 'https://auth.withwind.cn';
export const GOOGLE_CLIENT_ID = '';

/* 临时换地址：在网址后面带 ?api=https://xxx.trycloudflare.com 即可，
   会记在本浏览器里；带 ?api=off 清除。隧道域名每次重开都会变，用这个最省事。 */
const OVERRIDE_KEY = 'tmy-auth-api';

function resolveApi() {
  try {
    const flag = new URLSearchParams(location.search).get('api');
    if (flag) {
      if (flag === 'off' || flag === 'reset') localStorage.removeItem(OVERRIDE_KEY);
      else localStorage.setItem(OVERRIDE_KEY, flag.replace(/\/+$/, ''));
    }
    return AUTH_API || localStorage.getItem(OVERRIDE_KEY) || '';
  } catch {
    return AUTH_API;
  }
}

export const API_BASE = resolveApi();

export const isLive = () => Boolean(API_BASE);

/* ── 请求封装 ─────────────────────────────────────────────── */

async function api(path, payload, token) {
  if (!API_BASE) throw new Error('还没有连接认证服务');
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: path === '/api/health' ? 'GET' : 'POST',
      headers: {
        ...(payload ? {'content-type': 'application/json'} : {}),
        ...(token ? {authorization: `Bearer ${token}`} : {})
      },
      body: payload ? JSON.stringify(payload) : undefined
    });
  } catch (error) {
    throw withCode(error, 'network', '连不上认证服务，检查一下网络或 Worker 地址');
  }

  let data = {};
  try {
    data = await response.json();
  } catch {}

  if (!response.ok || data.ok === false) {
    const error = new Error(data.message || '请求没有成功');
    error.code = data.error || `http_${response.status}`;
    error.status = response.status;
    throw error;
  }
  return data;
}

function withCode(error, code, message) {
  error.code = code;
  error.message = message || error.message;
  return error;
}

/* ── 服务能力探测（决定界面上哪些入口是「真的」） ───────────── */

let healthCache = null;

export async function health(force = false) {
  if (!API_BASE) return {ok: false, providers: {}};
  if (healthCache && !force) return healthCache;
  try {
    healthCache = await api('/api/health');
  } catch {
    healthCache = {ok: false, providers: {}};
  }
  return healthCache;
}

/* ── 验证码 ───────────────────────────────────────────────── */

export function sendCode({purpose, channel, account}) {
  return api('/api/code/send', {purpose, channel, account});
}

export function verifyCode({purpose, channel, account, code, password}) {
  return api('/api/code/verify', {purpose, channel, account, code, password});
}

/* ── 密码 ─────────────────────────────────────────────────── */

export function passwordLogin({channel, account, password}) {
  return api('/api/password/login', {channel, account, password});
}

export function resetPassword({channel, account, password}) {
  return api('/api/password/reset', {channel, account, password});
}

/* ── 第三方 ───────────────────────────────────────────────── */

export function googleLogin(credential) {
  return api('/api/google', {credential});
}

export function appleLogin(idToken) {
  return api('/api/apple', {id_token: idToken});
}

/* ── 会话 ─────────────────────────────────────────────────── */

export function me(token) {
  return api('/api/me', null, token);
}

export function logout(token) {
  if (!API_BASE || !token) return Promise.resolve({ok: true});
  return api('/api/logout', {}, token).catch(() => ({ok: true}));
}

/* ── Google Identity Services ─────────────────────────────── */

let gisLoading = null;
let credentialHandler = null;

export function initGoogle(clientId, handler) {
  credentialHandler = handler;
  if (!clientId) return Promise.reject(new Error('还没配置 GOOGLE_CLIENT_ID'));
  if (gisLoading) return gisLoading;

  gisLoading = new Promise((resolve, reject) => {
    const start = () => {
      if (!window.google?.accounts?.id) return reject(new Error('Google 授权脚本没有就绪'));
      window.google.accounts.id.initialize({
        client_id: clientId,
        auto_select: false,
        cancel_on_tap_outside: true,
        callback: response => {
          if (response?.credential && typeof credentialHandler === 'function') {
            credentialHandler(response.credential);
          }
        }
      });
      resolve(window.google);
    };

    if (window.google?.accounts?.id) return start();
    const existing = document.querySelector('script[data-gis]');
    const script = existing || document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.gis = '1';
    script.addEventListener('load', start);
    script.addEventListener('error', () => reject(new Error('Google 脚本加载失败，可能被网络拦住了')));
    if (!existing) document.head.appendChild(script);
  });

  return gisLoading;
}

export function renderGoogleButton(host, options = {}) {
  if (!window.google?.accounts?.id || !host) return false;
  host.innerHTML = '';
  window.google.accounts.id.renderButton(host, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    shape: 'pill',
    text: 'continue_with',
    logo_alignment: 'left',
    width: options.width || 320
  });
  return true;
}

/* ── 提示文案 ─────────────────────────────────────────────── */

export function describeMode() {
  return API_BASE
    ? {mode: 'live', label: 'LIVE', text: '已连接真实认证服务：验证码会发到你的邮箱或手机。'}
    : {mode: 'demo', label: 'DEMO', text: '演示模式：验证码在本机生成并自动填入，接入 Worker 后自动变为真实发送。'};
}
