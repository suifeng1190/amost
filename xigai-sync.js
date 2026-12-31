import {api} from './auth-client.js?v=20261220-session2';

// Each browser writes its own snapshot. A delayed phone write cannot erase
// answers saved on the computer while the phone was disconnected.
const prefix='study.xigai.v1.';
const legacyKey='xg-review-bv1jy-v1';
const blank=()=>({rec:{},session:null,reading:null});
const stamp=v=>Number.isSafeInteger(v)&&v>0&&v<Date.now()+86400000?v:1;
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
function remove(k){try{localStorage.removeItem(k)}catch{}}
const uuid=()=>crypto.randomUUID();
const deadline=()=>typeof AbortSignal.timeout==='function'?AbortSignal.timeout(12000):undefined;
const pack=state=>({
  v:1,rec:state.rec,reading:state.reading||null,
  session:state.session?{...state.session,items:state.session.items.map(x=>({
    id:x.id,at:stamp(x.at),done:!!x.done,ok:!!x.ok,pass:!!x.pass,
    o:x.o.map(v=>bank[x.id].o.indexOf(v)),
    ans:bank[x.id].kind===2?x.ans:x.ans.map(v=>bank[x.id].o.indexOf(v))
  }))}:null
});
let bank;
function clean(raw,legacy=false){
  const state=blank();
  if(!raw||(!legacy&&raw.v!==1))return state;
  for(const q of bank){
    const v=raw.rec?.[q.id];
    if(typeof v?.ok==='boolean')state.rec[q.id]={ok:v.ok,at:stamp(v.at)};
  }
  const r=raw.reading;
  if(Number.isInteger(r?.ch)&&r.ch>=0&&r.ch<17){
    state.reading={ch:r.ch,frame:Number.isInteger(r.frame)&&r.frame>=0&&r.frame<=4?r.frame:0,
      ...(Number.isInteger(r.para)&&r.para>=-1&&r.para<80?{para:r.para}:{}),
      offset:Number.isInteger(r.offset)?Math.max(0,Math.min(1000,r.offset)):0,at:stamp(r.at)};
  }
  const s=raw.session;
  if(!Array.isArray(s?.items)||!s.items.length||s.items.length>bank.length)return state;
  const ids=new Set(),items=[];
  for(const x of s.items){
    if(!Number.isInteger(x?.id)||!bank[x.id]||ids.has(x.id))return state;
    ids.add(x.id);
    const q=bank[x.id],choice=v=>legacy?v:Number.isInteger(v)?q.o[v]:null;
    const order=Array.isArray(x.o)&&x.o.length===q.o.length?x.o.map(choice):[];
    const o=new Set(order).size===q.o.length&&order.every(v=>q.o.includes(v))?order:q.o.slice();
    const a=Array.isArray(x.ans)?x.ans:[];
    const ans=q.kind===2?q.a.map((_,i)=>typeof a[i]==='string'?a[i].slice(0,100):''):
      [...new Set(a.slice(0,o.length).map(choice).filter(v=>o.includes(v)))];
    items.push({id:x.id,at:stamp(x.at),o,ans,done:x.done===true,ok:x.ok===true,pass:x.pass===true});
  }
  const run=typeof s.run==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(s.run)?s.run:uuid();
  state.session={run,created:stamp(s.created),at:stamp(s.at),items,
    i:Number.isInteger(s.i)&&items[s.i]?s.i:0,done:s.done===true&&items.every(x=>x.done),
    name:typeof s.name==='string'?s.name.slice(0,90):'综合练习'};
  return state;
}
function newer(a,b){
  return (stamp(a.at)-stamp(b.at))||JSON.stringify(a).localeCompare(JSON.stringify(b));
}
function merge(a,b){
  const rec={...a.rec};
  for(const [id,r] of Object.entries(b.rec))if(!rec[id]||newer(r,rec[id])>0)rec[id]=r;
  // Reading moves independently from the quiz, even on different devices.
  const reading=!a.reading||!b.reading?a.reading||b.reading:newer(a.reading,b.reading)>=0?a.reading:b.reading;
  const x=a.session,y=b.session;
  if(!x||!y)return {rec,reading,session:x||y};
  if(x.run!==y.run){
    const order=x.created-y.created||x.run.localeCompare(y.run);
    return {rec,reading,session:order>=0?x:y};
  }
  const latest=x.at>y.at||x.at===y.at&&x.i>=y.i?x:y;
  const others=new Map((latest===x?y:x).items.map(i=>[i.id,i]));
  const items=latest.items.map(l=>{
    const r=others.get(l.id);
    if(!r)return l;
    if(l.done!==r.done)return l.done?l:r;
    return newer(l,r)>=0?l:r;
  });
  return {rec,reading,session:{...latest,done:(x.done||y.done)&&items.every(i=>i.done),items}};
}
const same=(a,b)=>JSON.stringify(pack(a))===JSON.stringify(pack(b));
const latestTime=s=>Math.max(1,s.reading?.at||0,s.session?.at||0,s.session?.created||0,...Object.values(s.rec).map(r=>stamp(r.at)));
const nonempty=s=>s.reading||s.session||Object.keys(s.rec).length;

export function connect({questions,get,set,host}){
  bank=questions;
  let owner='',name='',slot='',cache='',checked=false,stopped=false;
  let pending=false,writing=false,reading=false,failed=false,timer,clock=1;
  let disk=true,full=false;
  const guest=clean(read(legacyKey),true);
  set(guest);
  const tick=()=>clock=Math.max(Date.now(),clock+1,latestTime(get())+1);
  function status(){
    const el=document.createElement(owner||failed?'button':checked?'a':'span');
    if(failed){
      el.textContent=full?'账号存储已满，点击重试':disk?'同步失败，点击重试':'保存失败，点击重试';
      el.className='sync-error';
      el.onclick=()=>refresh(true);
    }else if(owner){
      el.textContent=writing||pending?'正在同步…':reading?'检查进度…':'已同步 · '+name;
      el.title='点击读取其他设备上的最新进度';
      el.onclick=()=>refresh(true);
    }else if(checked){
      el.textContent=disk?'登录同步进度':'本机保存失败，登录同步';
      el.href='./login.html?next=xigai-review.html';
    }else el.textContent='检查登录状态…';
    host.replaceChildren(el);
  }
  function remember(){
    if(owner)disk=write(cache,{slot,pending,data:pack(get())});
    else disk=write(legacyKey,get());
    status();
  }
  function invalidate(){
    stopped=true;clearTimeout(timer);
    set(blank());location.reload();
  }
  function rejected(e){
    if(owner&&[401,403,409,423].includes(e.status)){invalidate();return}
    full=e.status===413;failed=true;status();
  }
  function schedule(ms=500){
    clearTimeout(timer);timer=setTimeout(push,ms);
  }
  async function push(){
    if(!owner||!pending||stopped||writing)return;
    clearTimeout(timer);writing=true;status();
    const body=JSON.stringify(pack(get()));
    try{
      const response=await api('pref/'+slot,{method:'POST',headers:{
        'Content-Type':'application/json','X-Amost-Account':owner
      },body,keepalive:new Blob([body]).size<60000,signal:deadline()});
      if(!response.ok)throw Error('进度写入失败');
      failed=false;full=false;
      pending=JSON.stringify(pack(get()))!==body;
      remember();
    }catch(e){rejected(e)}
    finally{
      writing=false;status();
      if(!stopped&&pending&&!full)schedule(failed?15000:150);
    }
  }
  async function refresh(manual=false){
    if(stopped||reading)return;
    if(full&&!manual)return;
    reading=true;
    if(manual)status();
    try{
      const u=await api('me',{signal:deadline()});
      if(!u.accountId||!u.account||!u.prefs||Array.isArray(u.prefs)||typeof u.prefs!=='object')throw Error('账号信息不可用');
      if(owner&&u.accountId!==owner){invalidate();return}
      const first=!owner,prev=get();
      let cloud=blank();
      for(const [k,v] of Object.entries(u.prefs)){
        if(k.startsWith(prefix))cloud=merge(cloud,clean(v));
      }
      let merged=cloud;
      if(first){
        owner=u.accountId;name=String(u.account).split('@')[0].slice(0,20);
        cache=legacyKey+'.account.'+owner;
        const saved=read(cache);
        slot=typeof saved?.slot==='string'&&saved.slot.startsWith(prefix)&&/^[\w.-]{1,64}$/.test(saved.slot)?saved.slot:prefix+uuid();
        if(saved?.data)merged=merge(merged,clean(saved.data));
        // A local record without a timestamp predates any online practice.
        merged=merge(merged,prev);
        pending=!!saved?.pending||!same(cloud,merged);
      }else merged=merge(cloud,prev);
      checked=true;failed=false;
      clock=Math.max(clock,latestTime(merged));
      if(!same(prev,merged))set(merged);
      remember();
      if(first&&nonempty(prev)&&disk)remove(legacyKey);
      if(pending)void push();
    }catch(e){
      checked=true;
      if(!owner&&e.status===401)failed=false;
      else rejected(e);
    }finally{reading=false;status()}
  }
  function save(action){
    if(stopped)return;
    const s=get().session;
    if(action==='reading')get().reading.at=tick();
    else if(s){
      const now=tick();s.at=now;
      if(!s.run){s.run=uuid();s.created=now;for(const x of s.items)x.at=now}
      const current=s.items[s.i];
      if(action==='answer'||action==='draft')current.at=now;
      if(action==='answer')get().rec[current.id].at=now;
    }
    if(owner)pending=true;
    remember();
    if(owner&&!full)schedule(action==='answer'?40:450);
  }
  function away(){if(pending&&!full)void push()}
  function resume(){if(!document.hidden)void refresh()}
  window.addEventListener('pagehide',away);
  window.addEventListener('online',resume);
  window.addEventListener('focus',resume);
  window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
  document.addEventListener('visibilitychange',()=>document.hidden?away():resume());
  setInterval(()=>{if(!document.hidden&&(owner||failed))void refresh()},35000);
  status();void refresh();
  return save;
}
