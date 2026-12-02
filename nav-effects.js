// Native static-site adaptation of the GooeyNav skill's moving pill and droplets.
let loaded=false;
export function mountStickyNavigation(nav){
  if(!nav||nav.dataset.gooeyReady)return;nav.dataset.gooeyReady='true';
  if(!loaded){const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./nav-effects.css?v=20261201-nav5',import.meta.url).href;document.head.append(css);loaded=true;}
  const header=nav.closest('.topbar');header?.classList.add('sticky-topbar');nav.classList.add('gooey-navigation');
  const links=[...nav.querySelectorAll('a')],active=nav.querySelector('[aria-current=page]')||null;
  const layer=document.createElement('span');layer.className='nav-liquid-layer';layer.setAttribute('aria-hidden','true');
  const pill=document.createElement('span');pill.className='nav-liquid-pill';layer.append(pill);nav.prepend(layer);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let previous=null,current=active;
  function move(target,animate=true){
    if(!nav.isConnected)return;if(!target){pill.style.opacity='0';return;}
    const host=nav.getBoundingClientRect(),box=target.getBoundingClientRect();const next={x:box.left-host.left-nav.clientLeft,y:box.top-host.top-nav.clientTop,w:box.width,h:box.height};
    pill.style.opacity='1';pill.style.width=next.w+'px';pill.style.height=next.h+'px';pill.style.transform=`translate(${next.x}px,${next.y}px)`;
    links.forEach(link=>link.classList.toggle('nav-liquid-target',link===target));
    if(previous&&animate&&!reduced.matches){
      for(let i=0;i<6;i++){
        const dot=document.createElement('i');dot.className='nav-liquid-drop';dot.style.width=dot.style.height=(6+i%3*2)+'px';layer.append(dot);
        const from={x:previous.x+previous.w/2,y:previous.y+previous.h/2},to={x:next.x+next.w/2,y:next.y+next.h/2};
        const a=dot.animate([{transform:`translate(${from.x}px,${from.y}px) scale(1)`,opacity:.65},{transform:`translate(${(from.x+to.x)/2}px,${to.y+(i%2?1:-1)*(10+i*2)}px) scale(.8)`,opacity:.8},{transform:`translate(${to.x}px,${to.y}px) scale(0)`,opacity:0}],{duration:340+i*20,easing:'cubic-bezier(.2,.7,.2,1)'});a.onfinish=()=>dot.remove();
      }
    }
    previous=next;current=target;
  }
  links.forEach(link=>{link.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')move(link);});link.addEventListener('focus',()=>move(link));});
  nav.addEventListener('pointerleave',()=>move(nav.contains(document.activeElement)?document.activeElement.closest('a')||active:active));
  nav.addEventListener('focusout',()=>queueMicrotask(()=>{if(!nav.contains(document.activeElement))move(active);}));
  const observer=new ResizeObserver(()=>{if(!nav.isConnected){observer.disconnect();return;}move(current||active,false);if(header)document.documentElement.style.setProperty('--sticky-nav-height',header.getBoundingClientRect().height+'px');});observer.observe(nav);if(header)observer.observe(header);
  requestAnimationFrame(()=>move(active,false));
}
