import {bindAccountTheme} from './theme-account.js?v=20261202-workspace23';
import {sandbox} from './sandbox.js?v=20261202-workspace23';
/* ── 独立页统一外壳：与首页/技能库同一套顶栏 ───────────────────── */

import {navHTML, bindNav, bindAccountButton, requireSession} from './nav.js?v=20261202-workspace23';
import {displayName, getSession} from './sandbox.js?v=20261202-workspace23';

import {windLogo} from './brand.js?v=20261202-workspace23';
export const planetLogo=windLogo;

export function mountShell(active) {
  const header = document.querySelector('#shell-header');
  if (!header) return;
  header.innerHTML = `
    <a class="brand" href="index.html" aria-label="隨風 Skill Orbit 首页">${planetLogo}<span>隨風<span class="brand-divider">/</span>WITHWIND</span></a>
    ${navHTML(active)}
    <div class="header-actions">
      <button class="avatar" id="profile-button" aria-label="账号与沙盒">${displayName((getSession() || {}).account).slice(0, 1).toUpperCase()}</button>
    </div>`;
  bindNav();
  bindAccountButton();bindAccountTheme(sandbox,getSession()?.account);
}

export {requireSession};
