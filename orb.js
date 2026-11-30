import * as THREE from './vendor/three.module.js';
import {makeLiquidMaterial} from './liquid-material.js';

export function createOrb(host,{motion=true}={}) {
  let renderer;
  try {renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});} catch {host.classList.add('orb-fallback');return {setMotion(){},burst(){},dispose(){}};}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.setClearColor(0xf4f3f0,0);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=0.86;
  host.appendChild(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(30,1,0.1,40);camera.position.set(0,0,8.3);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const environmentCanvas=document.createElement('canvas');environmentCanvas.width=1024;environmentCanvas.height=512;
  const paint=environmentCanvas.getContext('2d');
  const gradient=paint.createLinearGradient(0,0,1024,512);
  [[0,'#f9f8f5'],[.12,'#dad4ef'],[.22,'#9bb9d5'],[.3,'#e1ffef'],[.39,'#f6f0e5'],[.45,'#e89ecb'],[.52,'#6f6589'],[.59,'#c7f4f4'],[.69,'#fefbe1'],[.76,'#a8a7db'],[.85,'#d6c3e5'],[1,'#f1f1ec']].forEach(([stop,color])=>gradient.addColorStop(stop,color));
  paint.fillStyle=gradient;paint.fillRect(0,0,1024,512);
  paint.fillStyle='#ffffff';paint.fillRect(80,50,90,340);paint.fillRect(700,100,100,290);
  paint.fillStyle='#353446';paint.fillRect(390,40,16,400);paint.fillRect(900,80,12,330);
  const environmentTexture=new THREE.CanvasTexture(environmentCanvas);environmentTexture.mapping=THREE.EquirectangularReflectionMapping;environmentTexture.colorSpace=THREE.SRGBColorSpace;
  const env=pmrem.fromEquirectangular(environmentTexture);scene.environment=env.texture;
  const root=new THREE.Group();scene.add(root);root.rotation.z=-0.42;
  const material=new THREE.MeshPhysicalMaterial({color:0xe7e7f3,metalness:0.84,roughness:0.065,transmission:0.08,thickness:1.3,ior:1.7,clearcoat:1,clearcoatRoughness:0.04,iridescence:1,iridescenceIOR:1.8,iridescenceThicknessMinimum:180,iridescenceThicknessMaximum:520,envMapIntensity:1.25,side:THREE.DoubleSide});
  // Open spherical ribbons, with rounded tubular edges, form one continuously flowing liquid planet.
  function ribbon(low,high){const positions=[],uv=[],idx=[];const nx=150,ny=20;for(let y=0;y<=ny;y++){for(let x=0;x<=nx;x++){const t=x/nx*Math.PI*2;const p=low+(high-low)*y/ny+0.13*Math.sin(t*2);const r=1.56;positions.push(r*Math.cos(p)*Math.cos(t),r*Math.sin(p),r*Math.cos(p)*Math.sin(t));uv.push(x/nx,y/ny);if(x<nx&&y<ny){const a=y*(nx+1)+x,b=a+nx+1;idx.push(a,b,a+1,b,b+1,a+1);}}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,material);root.add(mesh);return mesh;}
  ribbon(-1.47,-0.38);ribbon(-0.13,0.43);ribbon(0.67,1.47);
  const edgeMaterial=material.clone();edgeMaterial.transmission=0.08;edgeMaterial.metalness=0.5;edgeMaterial.roughness=0.035;
  for(const phi of [-0.38,-0.13,0.43,0.67]){const pts=[];for(let i=0;i<=200;i++){const t=i/200*Math.PI*2,p=phi+0.13*Math.sin(t*2);pts.push(new THREE.Vector3(1.56*Math.cos(p)*Math.cos(t),1.56*Math.sin(p),1.56*Math.cos(p)*Math.sin(t)));}const curve=new THREE.CatmullRomCurve3(pts);root.add(new THREE.Mesh(new THREE.TubeGeometry(curve,200,0.025,8,false),edgeMaterial));}
  const inner=new THREE.Mesh(new THREE.SphereGeometry(1.31,64,48),new THREE.MeshPhysicalMaterial({color:0xeeefff,roughness:0.1,metalness:0.88,transmission:0.12,thickness:0.8,ior:1.38,transparent:false,opacity:1,iridescence:0.9,iridescenceThicknessMinimum:140,iridescenceThicknessMaximum:460}));root.add(inner);
  const liquidTime={value:0};
  for(const mat of new Set([material,edgeMaterial,inner.material]))makeLiquidMaterial(mat,liquidTime);
  scene.add(new THREE.AmbientLight(0xffffff,0.4));
  for(const [color,pos,power]of [[0xc4ceff,[4,3,3],8],[0xffb1f5,[-4,1,1],6],[0xbbfff2,[1,-3,3],5]]){const light=new THREE.PointLight(color,power,20);light.position.set(...pos);scene.add(light);}
  let drag=false,lastX=0,offset=0,pointerX=0,pointerY=0,rot=0,enabled=motion,burstAt=-100,frame;
  const down=e=>{drag=true;lastX=e.clientX;host.setPointerCapture(e.pointerId);host.classList.add('dragging');};
  const move=e=>{const r=host.getBoundingClientRect();pointerX=(e.clientX-r.left)/r.width-0.5;pointerY=(e.clientY-r.top)/r.height-0.5;if(drag){offset+=(e.clientX-lastX)*0.006;lastX=e.clientX;}};
  const up=()=>{drag=false;host.classList.remove('dragging');};
  host.addEventListener('pointerdown',down);host.addEventListener('pointermove',move);host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);host.addEventListener('pointerleave',()=>{pointerX=pointerY=0;});
  function resize(){const {width,height}=host.getBoundingClientRect();renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();}
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  const start=performance.now();let previous=start;
  function render(now){const t=(now-start)/1000,dt=Math.min((now-previous)/1000,0.05);previous=now;if(enabled&&!document.hidden){rot+=dt*0.11;liquidTime.value+=dt;scene.environmentRotation.y=liquidTime.value*.055;}root.rotation.y=rot+offset;root.rotation.x+=((pointerY*0.28+0.15)-root.rotation.x)*0.05;root.rotation.z+=((-0.42+pointerX*0.1)-root.rotation.z)*0.04;root.position.y=enabled?Math.sin(t*0.65)*0.075:0;const elapsed=t-burstAt;const pop=elapsed>0&&elapsed<1?Math.sin(elapsed*Math.PI)*0.075:0;root.scale.setScalar(1+pop);renderer.render(scene,camera);frame=requestAnimationFrame(render);}
  frame=requestAnimationFrame(render);
  return {setMotion(v){enabled=v;},burst(){burstAt=(performance.now()-start)/1000;},dispose(){cancelAnimationFrame(frame);observer.disconnect();renderer.dispose();env.dispose();environmentTexture.dispose();pmrem.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});renderer.domElement.remove();}};
}
