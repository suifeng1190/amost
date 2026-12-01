// Original wind/ribbon mark for 隨風; no third-party icon or font asset.
export const windLogo='<svg class="planet-logo wind-logo" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M8 16h23c10 0 10-11 3-11-4 0-6 3-6 6M5 25h30c11 0 11 17 1 17-5 0-8-4-8-8M11 34h8M4 16h1" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><path d="m12 22 7-7-7-7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/></svg>';
export function legalLinksHTML(){return '<nav class="legal-links" aria-label="条款与隐私"><a href="legal.html#terms">服务条款</a><a href="legal.html#privacy">隐私政策</a><a href="legal.html#community">社区规范</a><a href="legal.html#ai">AI 使用声明</a><a href="legal.html#copyright">开源与版权</a><a href="legal.html#storage">Cookie 与存储</a></nav>';}
export function footerHTML(){return '<footer class="public-footer"><a class="public-footer-brand" href="index.html">'+windLogo+'<span>隨風 <small>WITHWIND</small></span></a><p>面向每一位热爱创作与代码的人</p>'+legalLinksHTML()+'<span class="public-footer-copy">© '+new Date().getFullYear()+' 隨風 · 开放分享，尊重每一份创作</span></footer>';}
export function mountPublicBrand(){
  document.querySelectorAll('.auth-brand,.auth-mobile-brand').forEach(el=>{el.innerHTML=windLogo+' 隨風 / WITHWIND';});
  if(!document.querySelector('.public-footer'))document.body.insertAdjacentHTML('beforeend',footerHTML());
}
