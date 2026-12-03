import {params} from './params.js';
const colors=['#ee412e','#397bf4'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
async function image(path){const img=new Image();img.src='assets/'+path;await img.decode();return img}
async function read(file){const r=await fetch('assets/'+file);if(!r.ok)throw Error(file);return r.json()}
async function atlas(ch){const data=await read(ch+'.json');const pages=await Promise.all(Array.from({length:data.pages},(_,i)=>image(ch+'-'+i+'.webp')));return {...data,pages}}
export async function loadArt(){const [mario,kirby,vista,arena,stage]=await Promise.all([atlas('mario'),atlas('kirby'),image('vista.webp'),image('arena.webp'),read('stage.json')]);return {mario,kirby,vista,arena,stage}}
export class Renderer{
 constructor(canvas,art){this.canvas=canvas;this.g=canvas.getContext('2d',{alpha:false});this.art=art;this.zoom=180;this.cx=0;this.cy=19;this.ratio=1.5;this.cache='';this.resize()}
 resize(){const box=this.canvas.getBoundingClientRect();const r=Math.min(this.ratio,window.devicePixelRatio||1,1600/Math.max(1,box.width));this.canvas.width=Math.max(2,Math.round(box.width*r));this.canvas.height=Math.max(2,Math.round(box.height*r));}
 reset(){this.cx=0;this.cy=20;this.zoom=198}
 draw(b,dt){
  const g=this.g,w=this.canvas.width,h=this.canvas.height,[a,c]=b.fighters,art=this.art;
  const blend=1-Math.exp(-Math.min(dt,0.05)*6),ax=clamp(a.x,-122,122),bx=clamp(c.x,-122,122);
  const ay=clamp(a.y,-55,132),by=clamp(c.y,-55,132);
  this.cx+=(clamp((ax+bx)/2,-72,72)-this.cx)*blend;
  this.cy+=(clamp((ay+by)/2+9,9,92)-this.cy)*blend;
  this.zoom+=(clamp(Math.max(Math.abs(ax-bx)+78,(Math.abs(ay-by)+64)*16/9),143,300)-this.zoom)*blend;
  const scale=w/this.zoom,X=x=>w/2+(x-this.cx)*scale,Y=y=>h/2-(y-this.cy)*scale;
  const zoomBG=1.09,bgw=w*zoomBG,bgh=h*zoomBG;
  g.setTransform(1,0,0,1,0,0);g.drawImage(art.vista,(w-bgw)/2-this.cx*.06*scale,(h-bgh)/2+clamp(this.cy-20,-24,45)*.075*scale,bgw,bgh);
  const st=art.stage,s=scale/st.scale,bb=st.crop;
  g.drawImage(art.arena,X(0)+(bb[0]-st.width/2)*s,Y(0)+(bb[1]-st.groundY)*s,art.arena.width*s,art.arena.height*s);
  for(const f of b.fighters){
   if(f.removed)continue;
   const x=X(f.x),y=Y(f.y),deck=f.ground>=0;
   if(deck){g.fillStyle='#111a2245';g.beginPath();g.ellipse(x,y,5*scale,1.2*scale,0,0,Math.PI*2);g.fill()}
   const data=art[f.ch],animation=data.actions[f.act]||data.actions.idle;
   const looping=['idle','run','fall','guard'].includes(f.act);
   const frame=looping?f.age%animation.length:Math.min(f.age,animation.length-1);
   const [page,sx,sy,sw,sh,dx,dy]=animation.frames[Math.floor(frame/animation.stride)];
   const unit=scale*params[f.ch].scale/data.pixels;
   g.save();g.translate(x,y);g.scale(f.face,1);
   if(f.inv&&Math.floor(f.inv/5)%2)g.globalAlpha=.55;
   g.drawImage(data.pages[page],sx,sy,sw,sh,dx*unit,dy*unit,sw*unit,sh*unit);g.restore();
   if(f.shielding){const r=scale*(4+Math.sqrt(f.shield/50)*5.4);g.beginPath();g.arc(x,y-5.6*scale,r,0,Math.PI*2);g.fillStyle=colors[f.index]+'44';g.fill();g.strokeStyle=colors[f.index];g.lineWidth=Math.max(2,scale*.55);g.stroke()}
   const lx=clamp(x,22,w-22),ly=clamp(y-(params[f.ch].height+3)*scale,23,h-12);
   g.fillStyle=colors[f.index];g.beginPath();g.moveTo(lx,ly+2);g.lineTo(lx-scale,ly-scale*.9);g.lineTo(lx+scale,ly-scale*.9);g.fill();
   g.font='italic 900 '+Math.round(clamp(2.7*scale,9,21))+'px Arial';g.textAlign='center';g.lineWidth=2;g.strokeStyle='#191d26';g.strokeText(f.index?'CPU':'P1',lx,ly-scale);g.fillText(f.index?'CPU':'P1',lx,ly-scale);
  }
  for(const shot of b.shots){const x=X(shot.x),y=Y(shot.y);g.fillStyle='#ff5622';g.beginPath();g.arc(x,y,2.15*scale,0,2*Math.PI);g.fill();g.fillStyle='#ffe17a';g.beginPath();g.arc(x-scale*.3,y,1.3*scale,0,2*Math.PI);g.fill()}
  for(const e of b.fx){const t=1-e.life/e.total,x=clamp(X(e.x),10,w-10),y=clamp(Y(e.y),10,h-10);g.save();g.translate(x,y);g.globalAlpha=1-t;
   if(e.kind==='ko'){g.strokeStyle='#fffcde';g.lineWidth=scale*(4-2*t);g.beginPath();g.arc(0,0,scale*(5+t*27),0,Math.PI*2);g.stroke()}
   else{for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.fillStyle=i%2?'#fff5ce':e.kind==='block'?'#81defc':'#ffc538';g.beginPath();g.moveTo(scale*(1+t*5),-scale*.55);g.lineTo(scale*(5+t*9),0);g.lineTo(scale*(1+t*5),scale*.55);g.fill()}}g.restore()}
 }
}