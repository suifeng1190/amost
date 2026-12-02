// DOM and Three.js adaptation of Folder, PaperCrumple and HoldButton skill behavior.
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export function holdToConfirm(button,complete,{duration=1300,enabled=()=>true}={}){
  let start=0,raf=0,holding=false,completed=false;
  function cancel(){holding=false;start=0;cancelAnimationFrame(raf);button.style.setProperty('--hold','0');button.dataset.holding='false';}
  function tick(now){if(!holding)return;const p=Math.min(1,(now-start)/duration);button.style.setProperty('--hold',String(p));if(p>=1){completed=true;cancel();complete();return;}raf=requestAnimationFrame(tick);}
  function begin(){if(holding||!enabled()||button.disabled)return;completed=false;holding=true;start=performance.now();button.dataset.holding='true';raf=requestAnimationFrame(tick);}
  button.addEventListener('pointerdown',e=>{if(e.button!==0||!enabled())return;e.preventDefault();button.setPointerCapture(e.pointerId);begin();});
  button.addEventListener('pointermove',e=>{if(!holding)return;const r=button.getBoundingClientRect();if(e.clientX<r.left-10||e.clientX>r.right+10||e.clientY<r.top-10||e.clientY>r.bottom+10)cancel();});
  button.addEventListener('pointerup',cancel);button.addEventListener('pointercancel',cancel);button.addEventListener('lostpointercapture',cancel);button.addEventListener('blur',cancel);
  button.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)begin();}if(e.key==='Escape')cancel();});button.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();cancel();}});
  return {cancel,get completed(){return completed;}};
}
function paperTexture(THREE,node,index){
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=400;const ctx=canvas.getContext('2d');
  ctx.fillStyle=node.type==='folder'?'#c3cfa8':'#fcfaf2';ctx.fillRect(0,0,320,400);ctx.fillStyle='#536347';ctx.font='18px sans-serif';ctx.fillText(node.type==='folder'?'FOLDER':node.name.split('.').pop().toUpperCase().slice(0,8),25,45);
  ctx.font='22px sans-serif';const name=Array.from(node.name);for(let line=0;line<3;line++)ctx.fillText(name.slice(line*11,(line+1)*11).join(''),25,103+line*31);
  ctx.strokeStyle='#63745425';for(let y=220;y<365;y+=21){ctx.beginPath();ctx.moveTo(25,y);ctx.lineTo(265-(y%4)*9,y);ctx.stroke();}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
export function createPaperDrag(nodes,x,y){
  const ghost=document.createElement('div');ghost.className='draft-paper-drag';ghost.setAttribute('aria-hidden','true');const fallback=document.createElement('div');fallback.className='draft-drag-fallback';fallback.textContent=nodes[0].name;ghost.append(fallback);
  if(nodes.length>1){const count=document.createElement('span');count.className='draft-drag-count';count.textContent=nodes.length;ghost.append(count);}
  document.body.append(ghost);let disposed=false,start=performance.now(),xNow=x,yNow=y,over=false,raf=0,renderer=null,scene=null,camera=null,meshes=[],resources=[];
  const position=()=>{ghost.style.transform=`translate(${xNow-110}px,${yNow-105}px)`;};position();
  if(!reduce())void import('./vendor/three.module.js').then(THREE=>{
    if(disposed)return;
    try{
      renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setSize(220,260);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));ghost.prepend(renderer.domElement);scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(35,220/260,.1,20);camera.position.z=5;
      scene.add(new THREE.AmbientLight(0xffffff,1.6));const light=new THREE.DirectionalLight(0xfff9ed,3);light.position.set(-3,4,5);scene.add(light);
      nodes.slice(0,5).forEach((node,i)=>{
        const geometry=new THREE.PlaneGeometry(1.65,2.1,24,28),rest=geometry.attributes.position.array.slice(),texture=paperTexture(THREE,node,i),material=new THREE.MeshStandardMaterial({map:texture,side:THREE.DoubleSide,roughness:.95}),mesh=new THREE.Mesh(geometry,material);
        mesh.userData={rest,index:i};mesh.position.z=-i*.07;mesh.rotation.z=(i-1.5)*.08;scene.add(mesh);meshes.push(mesh);resources.push(geometry,material,texture);
      });fallback.hidden=true;
      const frame=now=>{
        if(disposed)return;const t=Math.min(1,(now-start)/650),p=(.62+(over ? .24 : 0))*Math.sin(t*Math.PI/2);
        for(const mesh of meshes){const pos=mesh.geometry.attributes.position,rest=mesh.userData.rest,seed=mesh.userData.index+1;
          for(let i=0;i<pos.count;i++){const a=rest[i*3],b=rest[i*3+1],fold=Math.sin(a*8.3+b*5+seed)*Math.cos(b*7.4-a*3),r=Math.sqrt(a*a+b*b);pos.setXYZ(i,a*(1-p*.66)+Math.sin(b*7+seed)*p*.08,b*(1-p*.66)+Math.cos(a*8-seed)*p*.07,Math.sin(r*9+seed)*p*.15+fold*p*.19-(r*r)*p*.13);}
          pos.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.rotation.y=Math.sin(now/450+seed)*.17;mesh.rotation.x=-.2;
        }
        renderer.render(scene,camera);raf=requestAnimationFrame(frame);
      };raf=requestAnimationFrame(frame);
    }catch{fallback.hidden=false;renderer?.dispose();renderer=null;}
  }).catch(()=>{});
  return {
    element:ghost,
    move(x,y,near){xNow=x-(near?60:0);yNow=y+(near?60:0);over=near;ghost.classList.toggle('near-trash',Boolean(near));position();},
    dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);resources.forEach(r=>r.dispose());renderer?.dispose();renderer?.forceContextLoss();ghost.remove();},
    async settle(target,accepted=false){const rect=target?.getBoundingClientRect();const destination=rect?{x:rect.left+rect.width/2-110,y:rect.top+rect.height/2-105}:{x:xNow-110,y:yNow-105};if(!reduce())try{await ghost.animate([{transform:ghost.style.transform,opacity:1},{transform:`translate(${destination.x}px,${destination.y}px) scale(${accepted ? .05 : 1})`,opacity:0}],{duration:accepted?340:230,easing:'cubic-bezier(.2,.8,.2,1)'}).finished;}catch{}this.dispose();}
  };
}
