export function magneticTarget(rect,point,{radius=90,strength=.28,maxTravel=24}={}){
  const dx=point.x-(rect.left+rect.width/2),dy=point.y-(rect.top+rect.height/2);
  const edgeX=Math.max(Math.abs(dx)-rect.width/2,0),edgeY=Math.max(Math.abs(dy)-rect.height/2,0);
  const distance=Math.hypot(edgeX,edgeY);
  if(distance>=radius)return {x:0,y:0,active:false};
  const falloff=(1-distance/radius)**2;
  const magnitude=Math.min(Math.hypot(dx,dy)*strength*falloff,maxTravel);
  const length=Math.hypot(dx,dy)||1;
  return {x:dx/length*magnitude,y:dy/length*magnitude,active:true};
}

export function attachMagneticButton(button,options={}){
  const anchor=document.createElement('span');anchor.className='magnetic-anchor';button.before(anchor);anchor.append(button);
  const fine=matchMedia('(hover: hover) and (pointer: fine)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let target={x:0,y:0},x=0,y=0,vx=0,vy=0,last=0,frame=0,disposed=false;
  const move=e=>{if(e.pointerType==='touch'||!fine.matches||reduced.matches)return;target=magneticTarget(anchor.getBoundingClientRect(),{x:e.clientX,y:e.clientY},options);button.classList.toggle('magnet-active',target.active);wake();};
  const reset=()=>{target={x:0,y:0};button.classList.remove('magnet-active');wake();};
  function animate(now){const dt=Math.min((now-(last||now))/1000,1/30)||1/60;last=now;const spring=options.spring??180,damping=options.damping??18;vx+=((target.x-x)*spring-vx*damping)*dt;vy+=((target.y-y)*spring-vy*damping)*dt;x+=vx*dt;y+=vy*dt;button.style.translate=`${x.toFixed(3)}px ${y.toFixed(3)}px`;const speed=Math.hypot(vx,vy),distance=Math.hypot(x-target.x,y-target.y);if(!disposed&&(speed>.02||distance>.02)){frame=requestAnimationFrame(animate);}else{button.style.translate=`${target.x}px ${target.y}px`;frame=0;last=0;}}
  function wake(){if(!frame&&!disposed)frame=requestAnimationFrame(animate);}
  window.addEventListener('pointermove',move,{passive:true});window.addEventListener('blur',reset);document.documentElement.addEventListener('pointerleave',reset);button.addEventListener('blur',reset);button.addEventListener('pointercancel',reset);reduced.addEventListener('change',reset);
  return ()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('pointermove',move);window.removeEventListener('blur',reset);document.documentElement.removeEventListener('pointerleave',reset);button.removeEventListener('blur',reset);button.removeEventListener('pointercancel',reset);reduced.removeEventListener('change',reset);button.style.translate='';button.classList.remove('magnet-active');anchor.replaceWith(button);};
}
