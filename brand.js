// Original vector reconstruction of the user-selected C3 flowing seal.
export const windLogo="<svg class=\"planet-logo wind-logo c3-logo\" viewBox=\"85 90 610 610\" aria-hidden=\"true\" fill=\"currentColor\"><path class=\"c3-flow\" d=\"M138 506C138 482 155 451 177 421C227 351 306 285 378 287C422 285 452 294 488 288C556 278 613 246 620 184C620 178 624 182 628 190C645 218 647 244 637 271C625 307 596 340 551 353C512 365 474 358 436 354C397 350 369 357 337 374C299 395 266 429 245 470C228 504 222 530 199 543C178 555 151 550 142 531C138 523 137 515 138 506Z\"/><path class=\"c3-plane\" d=\"M379 512L449 440Q464 425 481 425H594L539 487Q521 512 500 512H379Z\"/></svg>";
export function legalLinksHTML(){return '<nav class="legal-links" aria-label="条款与隐私"><a href="legal.html#terms">服务条款</a><a href="legal.html#privacy">隐私政策</a><a href="legal.html#community">社区规范</a><a href="legal.html#ai">AI 使用声明</a><a href="legal.html#copyright">开源与版权</a><a href="legal.html#storage">Cookie 与存储</a></nav>';}
export function footerHTML(){return '<footer class="public-footer"><a class="public-footer-brand" href="index.html">'+windLogo+'<span>隨風 <small>WITHWIND</small></span></a><p>面向每一位热爱创作与代码的人</p>'+legalLinksHTML()+'<span class="public-footer-copy">© '+new Date().getFullYear()+' 隨風 · 开放分享，尊重每一份创作</span></footer>';}
export function mountPublicBrand(){
  document.querySelectorAll('.auth-brand,.auth-mobile-brand').forEach(el=>{el.innerHTML=windLogo+' 隨風 / WITHWIND';});
  if(!document.querySelector('.public-footer'))document.body.insertAdjacentHTML('beforeend',footerHTML());
}
