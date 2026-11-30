/* ── 独立页统一外壳：与首页/技能库同一套顶栏 ───────────────────── */

import {navHTML, bindNav, bindAccountButton, requireSession} from './nav.js';
import {displayName, getSession} from './sandbox.js';

export const planetLogo = `<svg class="planet-logo" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="10" fill="currentColor"/><ellipse cx="22" cy="22" rx="20" ry="7" transform="rotate(-35 22 22)" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;

export function mountShell(active) {
  const header = document.querySelector('#shell-header');
  if (!header) return;
  header.innerHTML = `
    <a class="brand" href="index.html" aria-label="TMY Skill Orbit 首页">${planetLogo}<span>TMY<span class="brand-divider">/</span>SKILL ORBIT</span></a>
    ${navHTML(active)}
    <div class="header-actions">
      <button class="avatar" id="profile-button" aria-label="账号与沙盒">${displayName((getSession() || {}).account).slice(0, 1).toUpperCase()}</button>
    </div>`;
  bindNav();
  bindAccountButton();
}

export {requireSession};
