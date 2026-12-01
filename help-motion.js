// Original native static-site adaptations informed by CircularCarousel / LineSidebar.
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export function mountLineSidebar(nav){const buttons=[...nav.querySelectorAll('button')];function update(y){for(const b of buttons){const r=b.getBoundingClientRect(),p=y==null?0:Math.max(0,1-Math.abs(y-r.top-r.height/2)/130);b.style.setProperty('--proximity',String(reduce()?0:p*p*(3-2*p)));}}const move=e=>{if(e.pointerType!=='touch')update(e.clientY);},leave=()=>update(null);nav.addEventListener('pointermove',move);nav.addEventListener('pointerleave',leave);return ()=>{nav.removeEventListener('pointermove',move);nav.removeEventListener('pointerleave',leave);};}
export {mountHelpRing} from './help-carousel.js?v=20261202-help20b';
