import {Battle,names} from './battle.js';
import {Renderer,loadArt} from './render.js';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
let selected='mario',phase='menu',artPromise,view,game,raf=0,last=0,acc=0,overBudget=0;
const held=new Set(),pressed=new Set(),padEdges=new Set();
let padHeld=new Set(),padAxis=0,sound=true,audio;
const controls=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyZ','KeyX','KeyC','KeyV','KeyQ','KeyE','KeyA','KeyS'];
function choose(ch){selected=ch;for(const btn of all('.fighter')){const me=btn.dataset.ch===ch;btn.setAttribute('aria-pressed',me);btn.querySelector('.slot').textContent=me?'P1':'CPU'}}
all('.fighter').forEach(b=>b.onclick=()=>choose(b.dataset.ch));
$('#controls').onclick=()=>$('#manual').showModal();
function tone(kind){
 if(!sound||!audio||audio.state!=='running')return;
 const settings={hit:[225,68,.085,'sawtooth'],block:[540,300,.065,'triangle'],ko:[390,42,.23,'sawtooth'],fire:[420,170,.09,'triangle'],go:[680,1060,.18,'sine'],tick:[460,520,.065,'sine']};
 const s=settings[kind];if(!s)return;const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type=s[3];o.frequency.setValueAtTime(s[0],now);o.frequency.exponentialRampToValueAtTime(s[1],now+s[2]);g.gain.setValueAtTime(.045,now);g.gain.exponentialRampToValueAtTime(.0001,now+s[2]);o.connect(g).connect(audio.destination);o.start(now);o.stop(now+s[2]);
}
$('#sound').onclick=()=>{sound=!sound;$('#sound').textContent='音效 '+(sound?'开':'关');$('#sound').setAttribute('aria-pressed',sound)};
function clearInput(){held.clear();pressed.clear();padEdges.clear();padHeld.clear();padAxis=0}
function forwardKey(key){if(!held.has(key))pressed.add(key);held.add(key)}
document.addEventListener('keydown',e=>{
 if($('#manual').open)return;
 if(phase==='play'||phase==='paused'){
  if((e.code==='Escape'||e.code==='Enter')&&!e.repeat){e.preventDefault();if(phase==='play')pause();else resume();return}
  if(controls.includes(e.code)){e.preventDefault();if(phase==='play'&&!e.repeat)forwardKey(e.code)}
 }else if(phase==='menu'&&!e.repeat&&e.target===document.body){if(e.code==='Enter')start();if(e.code==='ArrowLeft')choose('mario');if(e.code==='ArrowRight')choose('kirby')}
});
document.addEventListener('keyup',e=>held.delete(e.code));
for(const b of all('[data-key]')){b.onpointerdown=e=>{e.preventDefault();if(phase!=='play')return;b.setPointerCapture(e.pointerId);forwardKey(b.dataset.key)};b.onlostpointercapture=()=>held.delete(b.dataset.key);b.onpointerup=b.onpointercancel=()=>held.delete(b.dataset.key)}
function pollPad(){
 let pad;try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.mapping==='standard')}catch{}
 const buttons=pad?.buttons||[],keys=new Set();
 for(const [i,k] of [[0,'special'],[1,'attack'],[2,'jump'],[3,'jump'],[4,'guard'],[5,'guard'],[6,'guard'],[7,'guard'],[9,'pause'],[12,'up'],[13,'down']])if(buttons[i]?.pressed)keys.add(k);
 const x=pad?.axes[0]||0,y=pad?.axes[1]||0;
 padAxis=buttons[14]?.pressed?-1:buttons[15]?.pressed?1:Math.abs(x)>.17?x:0;
 if(y<-.55)keys.add('up');if(y>.55)keys.add('down');
 for(const k of keys)if(!padHeld.has(k))padEdges.add(k);padHeld=keys;
}
function input(){
 const dir=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
 const edge=(key,button)=>pressed.has(key)||padEdges.has(button);
 const i={axis:dir||padAxis,up:held.has('ArrowUp')||padHeld.has('up'),down:held.has('ArrowDown')||padHeld.has('down'),jump:edge('KeyC','jump')||pressed.has('KeyV'),attack:edge('KeyZ','attack'),special:edge('KeyX','special'),guard:['KeyA','KeyS','KeyQ','KeyE'].some(k=>held.has(k))||padHeld.has('guard')};
 pressed.clear();padEdges.clear();return i;
}
const hud=$('#hud');let oldHUD='',oldTime='',oldCall='';
function updateHUD(){
 const str=game.fighters.map(f=>f.ch+f.damage+'|'+f.stocks).join('/');
 if(str!==oldHUD){
  oldHUD=str;for(const f of game.fighters){const el=hud.children[f.index],damage=f.damage.toFixed(1).split('.');el.querySelector('strong').innerHTML=damage[0]+'<small>.'+damage[1]+'%</small>';el.querySelector('strong').style.color=f.damage>100?'#ff4e36':f.damage>60?'#ffb13f':'#fff';el.querySelector('.stocks').textContent='●'.repeat(f.stocks);el.setAttribute('aria-label',names[f.ch]+'，伤害 '+f.damage+'%，剩余 '+f.stocks+' 条命')}
 }
 const sec=Math.ceil(game.time/60),clock=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
 if(oldTime!==clock){$('#timer').textContent=clock;oldTime=clock}
 const call=game.countdown?String(Math.ceil(game.countdown/45)):game.frame<169?'GO!':'';
 if(oldCall!==call){$('#callout').textContent=call;oldCall=call;if(call)tone(call==='GO!'?'go':'tick')}
}
function frame(t){
 if(phase!=='play')return;
 const delta=last?Math.min((t-last)/1000,.1):0;last=t;acc+=delta;pollPad();
 if(padEdges.has('pause')){pause();return}
 const before=game.frame;
 while(acc>=1/60 && !game.over){game.tick(input());if(game.cue)tone(game.cue);acc-=1/60}
 if(game.frame===before){raf=requestAnimationFrame(frame);return}
 const begin=performance.now();view.draw(game,(game.frame-before)/60);updateHUD();
 if(performance.now()-begin>12)overBudget++;else overBudget=Math.max(0,overBudget-1);
 if(overBudget>20&&view.ratio>.76){view.ratio=Math.max(.75,view.ratio-.25);view.resize();overBudget=0}
 if(game.over){const win=game.winner;overlay('result',win<0?'平局':win===0?'你获胜了！':'电脑获胜');return}
 raf=requestAnimationFrame(frame);
}
function overlay(mode,text){phase=mode;cancelAnimationFrame(raf);clearInput();$('#message').textContent=text;$('#overlay').hidden=false;$('#resume').hidden=mode==='result';(mode==='result'?$('#rematch'):$('#resume')).focus()}
function pause(){if(phase==='play')overlay('paused','对战暂停')}
function resume(){if(phase!=='paused')return;phase='play';$('#overlay').hidden=true;last=0;acc=0;clearInput();pollPad();padEdges.clear();$('canvas').focus();raf=requestAnimationFrame(frame)}
function newBattle(){
 cancelAnimationFrame(raf);game=new Battle(selected);$('#overlay').hidden=true;
 hud.replaceChildren(...game.fighters.map(f=>{const el=document.createElement('div');el.className='stat';el.style.setProperty('--team',f.index?'#64a6ff':'#ff6856');el.innerHTML='<img alt="" src="assets/'+f.ch+'.webp"><div><strong></strong><br><label>'+names[f.ch]+' <span class="stocks"></span></label></div>';return el}));
 oldHUD=oldTime=oldCall='';clearInput();view.reset();view.resize();overBudget=0;last=acc=0;phase='play';$('canvas').focus();raf=requestAnimationFrame(frame);
}
async function start(){
 if(phase==='loading')return;phase='loading';$('#start').disabled=true;$('#start').textContent='加载对战中…';$('#notice').textContent='';
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(sound&&AC){audio??=new AC();audio.resume().catch(()=>{})}
  artPromise??=loadArt();const art=await artPromise;
  $('#select').hidden=true;$('#match').hidden=false;document.body.classList.add('play');
  view??=new Renderer($('canvas'),art);newBattle();
 }catch{artPromise=null;phase='menu';$('#select').hidden=false;$('#match').hidden=true;document.body.classList.remove('play');$('#notice').textContent='对战资源加载失败，请检查网络后再试。'}
 finally{$('#start').disabled=false;$('#start').innerHTML='准备开战 <b>→</b>'}
}
function menu(){cancelAnimationFrame(raf);phase='menu';clearInput();$('#overlay').hidden=true;$('#match').hidden=true;$('#select').hidden=false;document.body.classList.remove('play');if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});$('#start').focus()}
$('#start').onclick=start;$('#resume').onclick=resume;$('#rematch').onclick=newBattle;$('#return').onclick=menu;$('#pause').onclick=pause;
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('#match').requestFullscreen()}catch{$('#notice').textContent='当前浏览器未提供全屏模式。'}};
addEventListener('resize',()=>{if(view&&phase!=='menu'){view.resize();view.draw(game,0)}});
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

for(const button of all('.fighter, #start'))button.disabled=false;
