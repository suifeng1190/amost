import {params} from './params.js';

// Collision endpoints from battlefield_00.lvd, expressed in stage units.
export const floors = [[-79.9856,79.9893,0],[-59.422,-24.789,24.119],[-17.3165,17.3165,47.189],[24.789,59.422,24.119]];
export const names = {mario:'马力欧', kirby:'卡比'};
const limit=(x,min,max)=>Math.max(min,Math.min(max,x));
const approach=(a,b,rate)=>a+limit(b-a,-rate,rate);
const none={axis:0};
// Active frames and base damage for the initial ground attacks follow Ultimate Frame Data.
// Contact volumes and knockback are approximations used in this browser slice.
const move=(first,last,end,damage,reach,angle,base,growth)=>({first,last,end,damage,reach,angle,base,growth});
const moves={
 mario:{jab:move(2,3,19,2.2,8,31,1.0,.009),tilt:move(5,7,25,7,12,33,1.9,.026),smash:move(15,17,47,17.7,18,36,3.4,.047),air:move(3,27,45,8,10,43,1.9,.027),up:move(3,18,43,10,11,75,2.8,.031),special:move(17,17,49,5,0,35,1,.015)},
 kirby:{jab:move(2,2,14,1.8,8,35,.95,.009),tilt:move(5,8,23,8,12,28,1.85,.029),smash:move(13,19,47,15,18,36,3.3,.045),air:move(8,34,54,12,11,50,2.1,.035),up:move(6,20,48,8,12,76,2.2,.031),special:move(14,34,57,10,17,35,2,.03)}
};
function spawn(ch,index,stocks=3){
 return {ch,index,stocks,x:index?37:-37,y:24.119,vx:0,vy:0,face:index?-1:1,damage:0,jumps:0,ground:index?3:1,act:'idle',age:0,attack:null,hit:false,stun:0,freeze:0,inv:0,shield:50,shielding:false,drop:0,squat:0,usedUp:false,flick:-100,prevAxis:0,aiWait:0,removed:0,launch:0,buffer:null};
}
function pose(f,id){if(f.act!==id){f.act=id;f.age=0}}
export class Battle{
 constructor(ch='mario'){this.fighters=[spawn(ch,0),spawn(ch==='mario'?'kirby':'mario',1)];this.shots=[];this.fx=[];this.frame=0;this.time=7*60*60;this.countdown=135;this.over=false;this.winner=-1;this.cue='';}
 effect(kind,x,y,dir=1){this.fx.push({kind,x,y,dir,life:kind==='ko'?32:13,total:kind==='ko'?32:13});this.cue=kind}
 ai(f,t){
  if(f.stun||f.removed)return none;
  const dx=t.x-f.x,dy=t.y-f.y,d=Math.abs(dx),i={axis:Math.sign(dx)};
  if(Math.abs(f.x)>77 || f.y < -3){
   i.axis=-Math.sign(f.x);i.jump=f.vy<0 && f.jumps<params[f.ch].jump_count_max;
   if(!i.jump&&f.vy<0&&f.y < -8){i.special=true;i.up=true}return i;
  }
  if(f.aiWait>0)f.aiWait--;
  if(t.attack&&d<17&&t.age<11&&this.frame%90<46){i.guard=true;i.axis=0;return i}
  if(d<12)i.axis=0;
  if(dy>12&&f.ground>=0&&this.frame%14===0)i.jump=true;
  if(dy < -14 && f.ground>0)i.down=true;
  if(f.aiWait===0 && !f.attack && !f.squat){
   if(d<18&&Math.abs(dy)<14){f.face=Math.sign(dx)||f.face;i.attack=true;i.heavy=this.frame%5<2;i.axis=d>8?f.face:0;f.aiWait=12}
   else if(d>19 && d<80 && f.ch==='mario' && this.frame%117<4){i.special=true;f.aiWait=35}
  }
  return i;
 }
 startMove(f,key){f.attack=key;f.act=key;f.age=0;f.hit=false;f.shielding=false}
 tick(input=none){
  if(this.over)return;this.frame++;this.cue='';
  if(this.countdown){this.countdown--;return}
  this.time--;this.fx=this.fx.filter(e=>--e.life>0);
  const [p,c]=this.fighters;
  const command=this.ai(c,p);
  this.advance(p,input);this.advance(c,command);
  // Resolve both attack opportunities before applying either impact so simultaneous hits can trade.
  const pending=[];
  for(const [a,b] of [[p,c],[c,p]]){
   if(!a.attack||a.hit||a.stun||a.removed||b.inv||b.removed)continue;
   const m=moves[a.ch][a.attack], dx=(b.x-a.x)*a.face;
   if(a.age<m.first||a.age>m.last||!m.reach)continue;
   const omni=a.attack==='air'||a.attack==='up';
   if((omni?Math.abs(dx)<m.reach+3:dx>=-2&&dx<m.reach+3)&&Math.abs((b.y+params[b.ch].height*.48)-(a.y+params[a.ch].height*.5))<10){
    pending.push([a,b,m,a.face,a.attack]);a.hit=true;
   }
  }
  for(const args of pending)this.impact(...args);
  for(const s of this.shots){
   s.x+=s.vx;s.vy-=.09;s.y+=s.vy;s.life--;
   for(const [l,r,y] of floors)if(s.vy<0&&s.y<y+1&&s.y-s.vy>=y+1&&s.x>=l&&s.x<=r){s.y=y+1;s.vy=.95}
   const other=this.fighters[1-s.owner];
   if(!other.removed&&!other.inv&&Math.abs(s.x-other.x)<6&&s.y>=other.y-1&&s.y<=other.y+params[other.ch].height+1){this.impact(this.fighters[s.owner],other,moves.mario.special,Math.sign(s.vx),'fire');s.life=0}
  }
  this.shots=this.shots.filter(s=>s.life>0);
  for(const f of this.fighters){
   if(!f.removed && (f.x < -240||f.x>240||f.y < -140||f.y>192.0001)){
    f.stocks--;this.effect('ko',f.x,f.y,f.face);
    if(f.stocks>0){const stock=f.stocks;Object.assign(f,spawn(f.ch,f.index,stock),{removed:65,inv:120,x:0,y:52,ground:-1})}
    else f.removed=1;
   }
  }
  if(p.stocks===0||c.stocks===0||this.time===0){
   this.over=true;this.winner=p.stocks===c.stocks?(p.damage===c.damage?-1:p.damage<c.damage?0:1):p.stocks>c.stocks?0:1;
  }
 }
 impact(a,b,m,dir,type){
  if(b.shielding){b.shield-=m.damage*.85+1;b.freeze=4;if(b.shield<=0){b.shield=10;b.shielding=false;b.stun=100;pose(b,'hurt')}this.effect('block',b.x,b.y+6);return}
  const damage=m.damage*(type==='air'&&a.age>12?.66:1);
  b.damage=Math.round((b.damage+damage*1.2)*10)/10;
  const strength=(m.base+b.damage*m.growth)*200/(100+params[b.ch].weight);
  const angle=m.angle*Math.PI/180;
  b.vx=dir*Math.cos(angle)*strength;b.vy=Math.sin(angle)*strength+.25;b.ground=-1;
  b.stun=Math.round(7+strength*5.6);b.launch=b.stun;b.freeze=4;a.freeze=type==='fire'?0:4;
  b.attack=null;b.squat=0;b.shielding=false;b.act='hurt';b.age=0;
  if(type==='special'&&a.ch==='kirby'){b.x=a.x+dir*6;b.y=a.y+4}
  this.effect('hit',b.x,b.y+params[b.ch].height*.6,dir);
 }
 advance(f,inp){
  const p=params[f.ch];if(f.removed){f.removed--;return}
  const axis=limit(inp.axis||0,-1,1);
  if(Math.abs(axis)>.8 && (Math.abs(f.prevAxis)<.4||Math.sign(axis)!==Math.sign(f.prevAxis)))f.flick=this.frame;
  f.prevAxis=axis;
  if(inp.attack||inp.special||inp.jump)f.buffer={attack:inp.attack,special:inp.special,jump:inp.jump,heavy:inp.heavy,up:inp.up,expires:this.frame+6};
  if(f.freeze){f.freeze--;return}
  if(f.inv)f.inv--;if(f.drop)f.drop--;f.age++;
  const grounded=f.ground>=0;
  if(f.stun){f.stun--;f.buffer=null;f.vx=approach(f.vx,0,.038);f.vx+=axis*.009;f.shielding=false}
  else{
   if(f.attack && f.age>moves[f.ch][f.attack].end){f.attack=null;pose(f,'idle')}
   f.shielding=!!(inp.guard&&grounded&&!f.attack&&!f.squat&&f.shield>1);
   if(f.shielding){f.shield-=.125;pose(f,'guard');if(f.shield<=1){f.shielding=false;f.stun=90;pose(f,'hurt')}}
   else f.shield=Math.min(50,f.shield+.085);
   const b=f.buffer;const ready=!f.attack&&!f.squat&&!f.shielding&&!f.stun;
   if(ready&&b&&b.expires>=this.frame){
    if(b.jump&&f.jumps<p.jump_count_max){
     if(grounded){f.squat=p.jump_squat_frame}
     else{f.vy=Math.sqrt(2*p.air_accel_y*p.jump_aerial_y);f.jumps++;f.act='airjump';f.age=0}
    }else if(b.special && (!b.up||!f.usedUp)){
     this.startMove(f,b.up?'up':'special');
     if(b.up){f.usedUp=true;f.ground=-1;f.vy=3.3;f.jumps=p.jump_count_max}
    }else if(b.attack){if(axis)f.face=Math.sign(axis);this.startMove(f,!grounded?'air':b.heavy||axis&&this.frame-f.flick<=3?'smash':axis?'tilt':'jab')}
    f.buffer=null;
   }
   if(f.squat && --f.squat===0){f.ground=-1;f.jumps=1;f.vy=Math.sqrt(2*p.air_accel_y*p.jump_y);f.act='jump';f.age=0}
   if(grounded&&inp.down&&f.ground>0&&!f.attack){f.ground=-1;f.drop=9;f.y-=.45;f.vy=-.5}
   if(!f.attack&&!f.shielding&&!f.squat){
    if(axis)f.face=Math.sign(axis);
    const speed=f.ground>=0?(Math.abs(axis)<.68?p.walk_speed_max:p.run_speed_max):p.air_speed_x_stable;
    const gain=f.ground>=0?(axis?p.run_accel_mul+p.run_accel_add:p.ground_brake):(axis?p.air_accel_x_add+p.air_accel_x_mul:p.air_brake_x);
    f.vx=approach(f.vx,axis*speed,gain);
    if(f.ground>=0)pose(f,Math.abs(f.vx)>.18?'run':'idle');
    else if(f.vy<0)pose(f,'fall');
   }else if(f.ground>=0)f.vx=approach(f.vx,0,p.ground_brake*2);
   if(f.attack==='special'&&f.ch==='mario'&&f.age===moves.mario.special.first){this.shots.push({owner:f.index,x:f.x+6*f.face,y:f.y+7,vx:1.55*f.face,vy:.18,life:90});this.cue='fire'}
  }
  const oldY=f.y;f.x+=f.vx;
  if(f.ground>=0){const [l,r]=floors[f.ground];if(f.x<l||f.x>r){f.ground=-1;f.jumps=Math.max(1,f.jumps)}}
  if(f.ground<0){
   f.vy=Math.max(-(inp.down&&!f.stun?p.dive_speed_y:p.air_speed_y_stable),f.vy-p.air_accel_y);f.y+=f.vy;
   if(f.vy<=0){for(let j=floors.length-1;j>=0;j--){const [l,r,y]=floors[j];if((!f.drop||j===0)&&f.x>=l&&f.x<=r&&oldY>=y-.001&&f.y<=y){f.y=y;f.vy=0;f.ground=j;f.jumps=0;f.usedUp=false;if(f.attack==='up'||f.attack==='air')f.attack=null;break}}}
  }
 }
}
