/* ── TMY Skill Orbit · 账号沙盒 ──────────────────────────────────────
   每个账号拥有独立命名空间。站点源码与技能目录是只读的，账号产生的
   收藏、最近查看、创建草稿、上传的技能包、Agent 设置只写进自己的沙盒，
   互不干扰。

   纯静态站没有服务器，所谓「隔离」是浏览器内的命名空间隔离：
   localStorage 键前缀 tmy.sbx.v1.<accountId>. ，IndexedDB 记录带 owner。
   换成真实后端时，把 Sandbox 的读写换成接口调用即可。
   ------------------------------------------------------------------ */

const PREFIX = 'tmy.sbx.v1';
const SESSION_KEY = 'tmy-session';
const USER_KEY = 'tmy-user';
const LEGACY_KEYS = ['tmy-favorites', 'tmy-recent', 'tmy-view'];

/* 稳定、可复现的账号标识（非加密用途） */
export function accountId(account) {
  const text = `tmy-orbit::${String(account || '').trim().toLowerCase()}`;
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).padStart(7, '0');
}

export function getAccount() {
  const s = getSession();
  return s ? s.account : null;
}

export function getSession() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (s && s.account) return s;
  } catch {}
  try {
    const u = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    if (u && u.account) return {...u, accountId: u.accountId || accountId(u.account), permanent: true, migrated: true};
  } catch {}
  return null;
}

/* 登录成功后调用：长期有效，浏览器重启也不需要再登 */
export function saveSession(user) {
  const now = Date.now();
  const existing = getSession();
  const record = {
    ...user,
    accountId: accountId(user.account),
    at: (existing && existing.at) || now,
    lastSeen: now,
    permanent: true,
    scope: 'browser'
  };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(record));
    localStorage.setItem(USER_KEY, JSON.stringify({...record}));
  } catch {}
  return record;
}

export function touchSession() {
  const s = getSession();
  if (!s) return null;
  s.lastSeen = Date.now();
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  } catch {}
  return s;
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem('tmy-entry');
  } catch {}
}

export function isLoggedIn() {
  const s = getSession();
  return !!(s && s.account);
}

export function displayName(account) {
  if (!account) return '创作者';
  const name = String(account);
  if (name.includes('@')) return name.split('@')[0];
  if (/^\d{6,}$/.test(name)) return '用户' + name.slice(-4);
  return name;
}

/* ── 沙盒实例 ─────────────────────────────────────────────── */

export class Sandbox {
  constructor(account) {
    this.account = account || 'guest';
    this.id = accountId(this.account);
    this.prefix = `${PREFIX}.${this.id}.`;
    this.guest = !account;
  }

  key(name) {
    return this.prefix + name;
  }

  read(name, fallback = null) {
    try {
      const raw = localStorage.getItem(this.key(name));
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  write(name, value) {
    try {
      localStorage.setItem(this.key(name), JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  remove(name) {
    try {
      localStorage.removeItem(this.key(name));
    } catch {}
  }

  keys() {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(this.prefix)) out.push(k.slice(this.prefix.length));
      }
    } catch {}
    return out.sort();
  }

  bytes() {
    let total = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(this.prefix)) {
          total += (k.length + (localStorage.getItem(k) || '').length) * 2;
        }
      }
    } catch {}
    return total;
  }

  stats() {
    return {
      account: this.account,
      id: this.id,
      keys: this.keys().length,
      kb: Math.round(this.bytes() / 1024)
    };
  }

  dump() {
    return {
      format: 'tmy-sandbox/1',
      account: this.account,
      accountId: this.id,
      exportedAt: new Date().toISOString(),
      data: Object.fromEntries(this.keys().map(k => [k, this.read(k)]))
    };
  }

  restore(payload) {
    const data = payload && payload.data;
    if (!data || typeof data !== 'object') throw new Error('沙盒文件格式不正确');
    let count = 0;
    for (const [k, v] of Object.entries(data)) {
      this.write(k, v);
      count++;
    }
    return count;
  }

  clear() {
    for (const k of this.keys()) this.remove(k);
  }

  /* 把旧版本全局键（收藏 / 最近 / 视图）迁进当前账号的沙盒 */
  migrateLegacy() {
    const doneKey = 'migrated';
    if (this.read(doneKey, false)) return false;
    let moved = 0;
    const map = {favorites: 'tmy-favorites', recent: 'tmy-recent', view: 'tmy-view'};
    for (const [name, legacy] of Object.entries(map)) {
      if (this.read(name) !== null) continue;
      try {
        const raw = localStorage.getItem(legacy);
        if (raw === null) continue;
        localStorage.setItem(this.key(name), raw);
        localStorage.removeItem(legacy);
        moved++;
      } catch {}
    }
    this.write(doneKey, true);
    return moved > 0;
  }
}

export const guestSandbox = new Sandbox(null);

export function currentSandbox() {
  const account = getAccount();
  if (!account) return guestSandbox;
  const box = new Sandbox(account);
  box.migrateLegacy();
  return box;
}

export const sandbox = {
  get id() {
    return currentSandbox().id;
  },
  get account() {
    return currentSandbox().account;
  },
  read: (...a) => currentSandbox().read(...a),
  write: (...a) => currentSandbox().write(...a),
  remove: (...a) => currentSandbox().remove(...a),
  keys: () => currentSandbox().keys(),
  stats: () => currentSandbox().stats(),
  dump: () => currentSandbox().dump(),
  restore: (...a) => currentSandbox().restore(...a),
  clear: () => currentSandbox().clear()
};

/* ── IndexedDB：技能包按 owner 隔离 ───────────────────────── */

function database() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('tmy-skill-vault', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('imports')) {
        req.result.createObjectStore('imports', {keyPath: 'id'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function vaultAll(ownerId) {
  const db = await database();
  return new Promise((res, rej) => {
    const r = db.transaction('imports').objectStore('imports').getAll();
    r.onsuccess = () => {
      const all = r.result || [];
      res(ownerId ? all.filter(x => x.owner === ownerId) : all);
      db.close();
    };
    r.onerror = () => {
      rej(r.error);
      db.close();
    };
  });
}

export async function vaultPut(item) {
  const db = await database();
  return new Promise((res, rej) => {
    const t = db.transaction('imports', 'readwrite');
    t.objectStore('imports').put(item);
    t.oncomplete = () => {
      res();
      db.close();
    };
    t.onerror = () => {
      rej(t.error);
      db.close();
    };
  });
}

export async function vaultDelete(id) {
  const db = await database();
  return new Promise((res, rej) => {
    const t = db.transaction('imports', 'readwrite');
    t.objectStore('imports').delete(id);
    t.oncomplete = () => {
      res();
      db.close();
    };
    t.onerror = () => {
      rej(t.error);
      db.close();
    };
  });
}

/* 旧数据（没有 owner）认领给当前账号，避免所有账号都能看到 */
export async function claimLegacyVault() {
  if (!isLoggedIn()) return 0;
  const all = await vaultAll(null);
  const mine = all.filter(x => !x.owner);
  for (const item of mine) await vaultPut({...item, owner: sandbox.id});
  return mine.length;
}
