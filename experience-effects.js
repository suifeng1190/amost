// Native static-site integrations informed by the installed Dither,
// FaultyTerminal and FuzzyText skills. Original Canvas implementation.
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export function mountAmbient(host,mode='dither'){
  if(!host)return {setMotion(){},dispose(){}};
  const canvas=document.createElement('canvas');canvas.className='ambient-canvas';canvas.setAttribute('aria-hidden','true');host.prepend(canvas);const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return {setMotion(){},dispose(){canvas.remove();}};
  const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];let width=0,height=0,frame=0,last=0,motion=true,disposed=false,visible=true,pointer={x:-1,y:-1},burst=0;
  function resize(){const r=host.getBoundingClientRect();width=Math.max(1,Math.min(520,Math.ceil(r.width/3)));height=Math.max(1,Math.min(340,Math.ceil(r.height/3)));canvas.width=width;canvas.height=height;draw(performance.now());}
  function draw(now){const t=(motion&&!reduced()?now:0)/1000;ctx.clearRect(0,0,width,height);
    if(mode==='dither'){
      const pixels=ctx.createImageData(width,height),data=pixels.data;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const nx=x/width,ny=y/height,dist=Math.hypot(nx-pointer.x,ny-pointer.y);
        const wave=.46+.21*Math.sin(nx*7+ny*5+t*.22)+.17*Math.sin(ny*9-nx*4-t*.14)+.07*Math.sin(dist*30-t*.8)*Math.exp(-dist*7);
        const threshold=(bayer[(y%4)*4+x%4]+.5)/16,ink=Math.max(0,Math.min(.8,(wave-threshold)*.38)),i=(y*width+x)*4;
        data[i]=105;data[i+1]=121;data[i+2]=86;data[i+3]=ink*255;
      }ctx.putImageData(pixels,0,0);
    }else{
      const size=7,cols=Math.ceil(width/size),rows=Math.ceil(height/10),tick=Math.floor(t*3),chars='01<>/{}:+*';ctx.font='6px ui-monospace,monospace';
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const seed=Math.sin(x*113+y*31+tick*.15)*43758.5,noise=seed-Math.floor(seed),dist=Math.hypot(x/cols-pointer.x,y/rows-pointer.y),heat=Math.exp(-dist*12);
        if(noise<.45&&heat<.1)continue;const offset=now<burst&&y%7===0?Math.sin(y+t*3)*6:0;ctx.fillStyle=`rgba(91,119,75,${.055+noise*.085+heat*.25})`;ctx.fillText(chars[(x*7+y*13+tick)%chars.length],x*size+offset,y*10+8);
      }ctx.fillStyle='#81956d0b';for(let y=Math.floor(t*6)%4;y<height;y+=4)ctx.fillRect(0,y,width,1);
    }
  }
  function loop(now){if(disposed)return;if(!document.hidden&&visible&&motion&&!reduced()&&now-last>66){draw(now);last=now;}frame=requestAnimationFrame(loop);}
  const move=e=>{const r=host.getBoundingClientRect();pointer={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};},leave=()=>{pointer={x:-1,y:-1};},click=()=>{burst=performance.now()+220;};
  host.addEventListener('pointermove',move);host.addEventListener('pointerleave',leave);host.addEventListener('pointerdown',click);
  const observer=new ResizeObserver(resize);observer.observe(host);const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;});io.observe(host);const mq=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>draw(performance.now());mq.addEventListener('change',change);resize();frame=requestAnimationFrame(loop);
  return {setMotion(value){motion=value;draw(performance.now());},dispose(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();io.disconnect();mq.removeEventListener('change',change);host.removeEventListener('pointermove',move);host.removeEventListener('pointerleave',leave);host.removeEventListener('pointerdown',click);canvas.remove();}};
}
export function mountFuzzyText(host,text='suifeng'){
  if(!host)return;
  const canvas=document.createElement('canvas'),source=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');host.textContent='';const accessible=document.createElement('span');accessible.className='sr-only';accessible.textContent=text;host.append(accessible,canvas);const ctx=canvas.getContext('2d'),ink=source.getContext('2d');if(!ctx||!ink){host.textContent=text;return;}
  let size=80,width=500,height=120,raf=0,last=0,hover=false,disposed=false;
  function resize(){size=Math.max(42,Math.min(106,host.clientWidth/4.9));width=Math.ceil(size*4.8);height=Math.ceil(size*1.5);canvas.width=source.width=width;canvas.height=source.height=height;canvas.style.width=width+'px';canvas.style.maxWidth='100%';canvas.style.height='auto';ink.font=`700 ${size}px ui-monospace,Consolas,monospace`;ink.fillStyle='#34452b';ink.textBaseline='middle';ink.fillText(text,14,height*.5);draw();}
  function draw(){ctx.clearRect(0,0,width,height);for(let y=0;y<height;y+=2){const shift=reduced()?0:(Math.random()-.5)*(hover?24:3);ctx.drawImage(source,0,y,width,2,shift,y,width,2);}}
  function loop(now){if(disposed)return;if(!document.hidden&&host.getBoundingClientRect().bottom>0&&!reduced()&&now-last>42){draw();last=now;}raf=requestAnimationFrame(loop);}
  const enter=()=>{hover=true;},leave=()=>{hover=false;};host.addEventListener('pointerenter',enter);host.addEventListener('pointerleave',leave);const observer=new ResizeObserver(resize);observer.observe(host);resize();raf=requestAnimationFrame(loop);return ()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();host.removeEventListener('pointerenter',enter);host.removeEventListener('pointerleave',leave);};
}
