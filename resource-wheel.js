// Handle wheel gestures once, above the canvas, with no minimum first-notch distance.
export function installResourceWheel(host){
  let lastEvent=-Infinity,lastStep=-Infinity,direction=0,residual=0,timer=0;
  const stage=host.closest('.resource-orbit');
  const visible=()=>stage&&!stage.hidden&&stage.getBoundingClientRect().height>0&&!document.querySelector('dialog[open]');
  function advance(sign){
    if(!visible())return false;
    const carousel=host.querySelector('.flex-carousel');
    if(carousel){carousel.dispatchEvent(new KeyboardEvent('keydown',{key:sign>0?'ArrowRight':'ArrowLeft',bubbles:true,cancelable:true}));return true;}
    if(host.classList.contains('carousel-fallback')){
      const buttons=[...host.querySelectorAll('button')];if(!buttons.length)return false;
      const i=Number(host.dataset.wheelIndex||0),next=(i+sign+buttons.length)%buttons.length;
      host.dataset.wheelIndex=String(next);
      const b=buttons[next],bounds=b.getBoundingClientRect(),box=host.getBoundingClientRect();
      host.scrollTo({left:host.scrollLeft+bounds.left-box.left-(host.clientWidth-bounds.width)/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      return true;
    }
    return false;
  }
  function flush(){
    timer=0;if(!visible()){residual=0;return;}
    if(residual<72)return;
    advance(direction);lastStep=performance.now();residual-=72;
    if(residual>=72)timer=setTimeout(flush,100);
  }
  function wheel(event){
    if(!visible()||event.ctrlKey||event.metaKey||event.target.closest?.('input,textarea,select,[contenteditable="true"]'))return;
    const raw=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
    if(!Number.isFinite(raw)||raw===0)return;
    if(!host.querySelector('.flex-carousel')&&!host.classList.contains('carousel-fallback'))return;
    event.preventDefault();event.stopImmediatePropagation();
    const unit=event.deltaMode===1?16:event.deltaMode===2?host.clientHeight:1;
    const now=performance.now(),sign=raw>0?1:-1;
    const fresh=now-lastEvent>180||sign!==direction;
    lastEvent=now;direction=sign;
    if(fresh){clearTimeout(timer);timer=0;residual=0;advance(sign);lastStep=now;return;}
    residual=Math.min(216,residual+Math.abs(raw)*unit);
    if(residual>=72&&!timer)timer=setTimeout(flush,Math.max(0,100-(now-lastStep)));
  }
  window.addEventListener('wheel',wheel,{capture:true,passive:false});
  return ()=>{clearTimeout(timer);window.removeEventListener('wheel',wheel,{capture:true});};
}
