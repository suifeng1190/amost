// Native GPU adaptation of the installed CircularCarousel skill. Curved surfaces,
// one canvas, no per-frame DOM styling. Textures are generated only on theme/size changes.
import * as THREE from './vendor/three.module.js';
const colors=['#d8e0ca','#ded7eb','#d0dfe3','#e8ddca','#d0dbc6','#d7dcea','#dfd5cf'];
const marks=['?','↗','⌘','✧','<>','/','{}'];
function picture(chapter,index,dark=false,mobile=false){
 const width=mobile?720:1000;
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=920;const c=canvas.getContext('2d');const g=c.createLinearGradient(0,0,520,920);g.addColorStop(0,dark?'#2b2a2e':'#fffaf3');g.addColorStop(1,dark?['#39343f','#343039','#303035','#3b353f','#333137','#38323d','#38333c'][index%7]:['#ddd8cd','#e4dbcf','#d8d7d3','#e4dccd','#d4d2cc','#dcdad6','#ded6ca'][index%7]);c.fillStyle=g;c.fillRect(0,0,width,920);c.strokeStyle=dark?'#94829f22':'#ffffff85';c.lineWidth=2;c.beginPath();c.arc(mobile?740:1000,400,310,0,Math.PI*2);c.stroke();c.fillStyle=dark?'#d2c5dd':'#61574a';c.font='20px ui-monospace,Consolas,monospace';c.fillText(String(index+1).padStart(2,'0')+' / FIELD GUIDE',65,85);c.fillStyle=dark?'#c9b3de':'#685b47';c.font='170px ui-monospace,Consolas,monospace';c.fillText(marks[index%marks.length],65,365);
 function wrap(text,y,font,width,lineHeight){c.font=font;let line='';for(const char of text){if(c.measureText(line+char).width>width&&line){c.fillText(line,65,y);line=char;y+=lineHeight;}else line+=char;}if(line)c.fillText(line,65,y);return y;}
 c.fillStyle=dark?'#eee5f6':'#39332d';const end=wrap(chapter.title,540,mobile?'500 49px sans-serif':'500 58px sans-serif',mobile?585:850,mobile?70:78);c.fillStyle=dark?'#d9cde5':'#5d5143';wrap(chapter.intro,end+75,mobile?'27px sans-serif':'31px sans-serif',mobile?550:830,mobile?45:47);c.fillStyle=dark?'#d2b9e6':'#65543d';c.font='52px sans-serif';c.fillText('↗',mobile?600:880,855);return canvas;
}

const TAU=Math.PI*2;
const vertex='varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
const fragment=`precision highp float;varying vec2 vUv;uniform sampler2D image;uniform vec2 size;uniform float corner;void main(){vec2 q=abs((vUv-.5)*size)-size*.5+corner;float edge=length(max(q,0.0))+min(max(q.x,q.y),0.0)-corner;if(edge>0.0)discard;// Keep the inner surface, without repeating titles through the gaps.
 vec2 uv=gl_FrontFacing?vUv:vec2(.02+.025*vUv.x,vUv.y);
 vec4 c=texture2D(image,uv);
 gl_FragColor=vec4(c.rgb*(gl_FrontFacing?1.0:.94),1.0);}`;
export function mountHelpRing(host,chapters,open){
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 host.replaceChildren();host.classList.add('help-gpu-ring');host.dataset.renderer='webgl';host.dataset.current=chapters[0].id;
 const canvas=renderer.domElement;canvas.className='help-ring-canvas';canvas.tabIndex=0;canvas.setAttribute('role','group');canvas.setAttribute('aria-label','帮助主题三维转盘，方向键选择，Enter 打开；也可滚轮或拖动');host.append(canvas);
 const access=document.createElement('nav');access.className='help-ring-access';access.setAttribute('aria-label','帮助主题');for(const c of chapters){const b=document.createElement('button');b.textContent=c.title;b.onclick=()=>open(c);access.append(b);}host.append(access);
 const scene=new THREE.Scene(),group=new THREE.Group(),camera=new THREE.PerspectiveCamera(35,1,1,20000);scene.add(group);
 let width=0,height=0,cardW=0,cardH=0,radius=0,ratio=1,mobile=false,angle=0,target=0,raf=0,last=0,disposed=false,visible=true,drag=null,moved=false,wheelTimer=0,gestureStart=0,wheelSum=0,snapTimer=0,themeKey='',geometryKey='';
 const step=TAU/chapters.length,meshes=[],textures=[],samples=[],frameIntervals=[];
 const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');let reduced=motionQuery.matches,bounds=null,baseTilt=0,aimYaw=0,aimPitch=0,hoverYaw=0,hoverPitch=0,holdUntil=0,autoVelocity=0,contextLost=false;
 const pause=()=>{holdUntil=performance.now()+3000;autoVelocity=0;};
 function proximity(event){if(mobile||reduced||drag||event.pointerType==='touch'||!bounds)return;const dx=Math.max(bounds.left-event.clientX,0,event.clientX-bounds.right),dy=Math.max(bounds.top-event.clientY,0,event.clientY-bounds.bottom),weight=Math.max(0,1-Math.hypot(dx,dy)/140),x=Math.max(-1,Math.min(1,(event.clientX-bounds.left)/width*2-1)),y=Math.max(-1,Math.min(1,(event.clientY-bounds.top)/height*2-1));aimYaw=x*weight*1.8*Math.PI/180;aimPitch=-y*weight*1.1*Math.PI/180;wake();}
 function resetPointer(){aimYaw=aimPitch=0;wake();}
 function scrollBounds(){bounds=host.getBoundingClientRect();}
 function motionChanged(){reduced=motionQuery.matches;autoVelocity=0;if(reduced){aimYaw=aimPitch=hoverYaw=hoverPitch=0;target=angle;group.rotation.set(baseTilt,0,0);}wake();}
 let frames=0,idleWakeups=0,drawCalls=0;
 for(let i=0;i<chapters.length;i++){const material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,uniforms:{image:{value:null},size:{value:new THREE.Vector2(1,1)},corner:{value:28}}});const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1,32,1),material);mesh.frustumCulled=false;group.add(mesh);meshes.push(mesh);}
 function current(){return ((Math.round(-angle/step)%chapters.length)+chapters.length)%chapters.length;}
 // CircularCarousel cylinder pitch = card width + gap. On an ellipse
 // convert distance to angle before bending each column of the card.
 const segments=64, samplesPerTurn=2048, arc=new Float64Array(samplesPerTurn+1);
 let perimeter=0;
 function measureRing(){
  for(let j=1;j<=samplesPerTurn;j++){
   const a=(j-.5)*TAU/samplesPerTurn;
   arc[j]=arc[j-1]+radius*Math.hypot(Math.cos(a),ratio*Math.sin(a))*TAU/samplesPerTurn;
  }
  perimeter=arc[samplesPerTurn];
 }
 function parameter(distance){
  const d=distance-Math.floor(distance/perimeter)*perimeter;
  let lo=0,hi=samplesPerTurn;
  while(hi-lo>1){
   const mid=(lo+hi)>>1;
   if(arc[mid]<=d)lo=mid;else hi=mid;
  }
  return (lo+(d-arc[lo])/(arc[hi]-arc[lo]))*TAU/samplesPerTurn;
 }
 function geometry(){
  const rect=host.getBoundingClientRect();if(rect.width<2||rect.height<2)return;bounds=rect;width=Math.max(1,rect.width);height=Math.max(1,rect.height);mobile=width<=700;ratio=mobile?1:.32;radius=mobile?(340+74)/(2*Math.sin(Math.PI/chapters.length)):width*.47;
  measureRing();
  const pitch=perimeter/chapters.length;
  cardW=Math.min(mobile?340:440,pitch-Math.min(32,pitch*.09));
  cardH=cardW/(mobile?.78:1.08);
  const key=[width,height,mobile,devicePixelRatio].join(':');if(key===geometryKey)return;geometryKey=key;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(width,height,false);camera.aspect=width/height;const perspective=mobile?1900:3200;camera.position.set(0,0,perspective);camera.fov=2*Math.atan(height/(2*perspective))*180/Math.PI;camera.updateProjectionMatrix();baseTilt=(mobile?-22:12)*Math.PI/180;group.rotation.x=baseTilt;
  for(const mesh of meshes){mesh.geometry.dispose();mesh.geometry=new THREE.PlaneGeometry(cardW,cardH,segments,1);mesh.material.uniforms.size.value.set(cardW,cardH);}
  host.dataset.layout=mobile?'circle':'ellipse';host.dataset.depthRatio=ratio;refreshTextures();render();wake();
 }
 function refreshTextures(){const dark=document.documentElement.dataset.theme==='dark',key=dark+':'+mobile;if(key===themeKey)return;themeKey=key;for(const texture of textures)texture.dispose();textures.length=0;chapters.forEach((c,i)=>{const texture=new THREE.CanvasTexture(picture(c,i,dark,mobile));texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.push(texture);meshes[i].material.uniforms.image.value=texture;});wake();}
 function render(){
  const begin=performance.now();
  for(let i=0;i<meshes.length;i++){
   const geometry=meshes[i].geometry,positions=geometry.attributes.position;
   const center=(angle+i*step)*perimeter/TAU;
   for(let j=0;j<=segments;j++){
    const a=parameter(center+(j/segments-.5)*cardW);
    const x=radius*Math.sin(a),z=radius*ratio*Math.cos(a);
    positions.setXYZ(j,x,cardH/2,z);
    positions.setXYZ(j+segments+1,x,-cardH/2,z);
   }
   positions.needsUpdate=true;
   geometry.boundingSphere=null;
  }
  renderer.render(scene,camera);drawCalls=renderer.info.render.calls;frames++;samples.push(performance.now()-begin);if(samples.length>256)samples.shift();const index=current();if(host.dataset.current!==chapters[index].id)host.dataset.current=chapters[index].id;
 }
 function tick(time){
  raf=0;if(disposed||!visible||document.hidden||contextLost)return;
  if(last&&time>last){frameIntervals.push(time-last);if(frameIntervals.length>256)frameIntervals.shift();}
  const dt=Math.min(40,last?time-last:1000/144);last=time;
  const cruise=!reduced&&!drag&&time>=holdUntil?8*Math.PI/180:0;
  autoVelocity+=(cruise-autoVelocity)*(1-Math.exp(-dt/420));
  if(!drag)target+=autoVelocity*dt/1000;
  const ease=1-Math.exp(-dt/190);hoverYaw+=(aimYaw-hoverYaw)*ease;hoverPitch+=(aimPitch-hoverPitch)*ease;
  group.rotation.set(baseTilt+hoverPitch,hoverYaw,0);
  const diff=target-angle;angle+=diff*(1-Math.exp(-dt/60));if(Math.abs(diff)<.00003)angle=target;
  render();const busy=!reduced||drag||Math.abs(target-angle)>.00003||Math.abs(aimYaw-hoverYaw)>.00001||Math.abs(aimPitch-hoverPitch)>.00001;
  if(busy)raf=requestAnimationFrame(tick);else{angle%=TAU;target=angle;last=0;}
 }
 function wake(){if(!raf&&!disposed&&visible&&!document.hidden&&!contextLost)raf=requestAnimationFrame(tick);}
 function snap(){target=Math.round(target/step)*step;wake();}
 function wheel(e){e.preventDefault();pause();clearTimeout(wheelTimer);clearTimeout(snapTimer);if(!wheelSum)gestureStart=target;let delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;delta*=e.deltaMode===1?16:e.deltaMode===2?height:1;wheelSum+=delta;target-=Math.max(-180,Math.min(180,delta))*.0017;wake();wheelTimer=setTimeout(()=>{const a=Math.round(gestureStart/step)*step,b=Math.round(target/step)*step;if(Math.abs(wheelSum)>=12&&a===b)target=a-Math.sign(wheelSum)*step;else target=b;wheelSum=0;wake();},145);}
 function down(e){if(e.button!==0)return;pause();clearTimeout(wheelTimer);wheelSum=0;clearTimeout(snapTimer);drag={x:e.clientX,lastX:e.clientX,lastT:performance.now(),velocity:0};moved=false;target=angle;canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');}
 function move(e){if(!drag)return;const now=performance.now(),dx=e.clientX-drag.lastX,dt=Math.max(1,now-drag.lastT);if(Math.abs(e.clientX-drag.x)>5)moved=true;target+=dx*.0035;drag.velocity=.6*drag.velocity+.4*dx/dt;drag.lastX=e.clientX;drag.lastT=now;wake();}
 function pick(e){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const rect=canvas.getBoundingClientRect(),raycaster=new THREE.Raycaster();raycaster.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);
  // Hit-test the same curved surface and rounded corners as the shader.
  for(const hit of raycaster.intersectObjects(meshes,false)){
   const x=Math.abs(hit.uv.x-.5)*cardW-cardW/2+28;
   const y=Math.abs(hit.uv.y-.5)*cardH-cardH/2+28;
   if(Math.hypot(Math.max(x,0),Math.max(y,0))<=28){
    open(chapters[meshes.indexOf(hit.object)]);return;
   }
  }

 }
 function up(e){if(!drag)return;pause();const velocity=performance.now()-drag.lastT<80?drag.velocity:0;drag=null;canvas.classList.remove('dragging');if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(moved){target+=Math.max(-.7,Math.min(.7,velocity*.18));snap();}else pick(e);}
 function cancel(){drag=null;canvas.classList.remove('dragging');snap();}
 function key(e){if(!['ArrowLeft','ArrowRight','Enter',' '].includes(e.key))return;e.preventDefault();pause();if(e.key==='Enter'||e.key===' ')open(chapters[current()]);else{target+=e.key==='ArrowLeft'?step:-step;snap();}}
 function visibility(){if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0;}else wake();}
 function lost(e){e.preventDefault();contextLost=true;cancelAnimationFrame(raf);raf=0;host.dataset.context='lost';}
 function restored(){contextLost=false;host.dataset.context='restored';for(const t of textures)t.needsUpdate=true;wake();}
 canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('keydown',key);canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);document.addEventListener('visibilitychange',visibility);document.addEventListener('pointermove',proximity,{passive:true});window.addEventListener('blur',resetPointer);window.addEventListener('scroll',scrollBounds,{passive:true,capture:true});motionQuery.addEventListener('change',motionChanged);window.addEventListener('withwind:theme',refreshTextures);
 const resize=new ResizeObserver(geometry);resize.observe(host);const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)wake();else{cancelAnimationFrame(raf);raf=0;last=0;}});observer.observe(host);geometry();
 host.__withwindPerformance=()=>{const sorted=[...samples].sort((a,b)=>a-b);return{frames,drawCalls,domTiles:0,canvasCount:1,p95CpuSubmissionMs:sorted[Math.floor(sorted.length*.95)]||0,maxCpuSubmissionMs:sorted.at(-1)||0,orbitRatio:ratio,cardWidth:cardW,idle:!raf,frameRateCap:false,targetHz:144,frameBudgetMs:1000/144,estimatedRafHz:frameIntervals.length?1000/([...frameIntervals].sort((a,b)=>a-b)[Math.floor(frameIntervals.length/2)]||1):0,angle,autoplay:!reduced&&!drag&&performance.now()>=holdUntil,baseTiltDegrees:baseTilt*180/Math.PI,hoverYawDegrees:hoverYaw*180/Math.PI,hoverPitchDegrees:hoverPitch*180/Math.PI,reducedMotion:reduced};};
 return()=>{disposed=true;cancelAnimationFrame(raf);clearTimeout(wheelTimer);clearTimeout(snapTimer);resize.disconnect();observer.disconnect();document.removeEventListener('visibilitychange',visibility);document.removeEventListener('pointermove',proximity);window.removeEventListener('blur',resetPointer);window.removeEventListener('scroll',scrollBounds,true);motionQuery.removeEventListener('change',motionChanged);window.removeEventListener('withwind:theme',refreshTextures);for(const t of textures)t.dispose();for(const m of meshes){m.geometry.dispose();m.material.dispose();}renderer.dispose();host.replaceChildren();delete host.__withwindPerformance;};
}
