const PREFIX='amost.pending.v1.';
const privateKeys=new Set(['agent.connections']);
const clone=value=>JSON.parse(JSON.stringify(value));
export class PreferenceSync{
  constructor({accountId,initial,send,storage,onStatus=()=>{}}){
    this.accountId=accountId;this.prefs=Object.assign(Object.create(null),clone(initial));this.send=send;this.storage=storage;this.onStatus=onStatus;this.pending=new Map();this.serialized=new Map(Object.entries(initial).map(([k,v])=>[k,JSON.stringify(v)]));this.closed=false;this.timer=null;this.running=null;this.lastError='';
    const prefix=PREFIX+accountId+'.';
    try{for(let i=0;i<storage.length;i++){const key=storage.key(i);if(!key?.startsWith(prefix))continue;try{
      const item=JSON.parse(storage.getItem(key));if(!item||item.accountId!==accountId||!/^\w[\w.-]{0,63}$/.test(item.name)||privateKeys.has(item.name)||typeof item.body!=='string'||item.body.length>524288||typeof item.id!=='string')continue;
      const value=JSON.parse(item.body);if(this.serialized.get(item.name)===item.body){storage.removeItem(key);i--;continue;}
      this.pending.set(item.name,item);this.prefs[item.name]=value;
    }catch{}}}catch{}
    this.notify();
  }
  key(name){return PREFIX+this.accountId+'.'+name;}
  persist(item){if(privateKeys.has(item.name))return;try{this.storage.setItem(this.key(item.name),JSON.stringify(item));}catch{this.lastError='临时恢复存储不可用，请保持页面打开直到云端同步成功';}}
  notify(){this.onStatus({state:this.pending.size?(this.running?'syncing':'pending'):this.lastError?'error':'saved',pending:this.pending.size,error:this.lastError});}
  read(key,fallback){return Object.hasOwn(this.prefs,key)&&this.prefs[key]!=null?clone(this.prefs[key]):fallback;}
  write(name,value){
    if(this.closed||!/^\w[\w.-]{0,63}$/.test(name))return false;
    let body;try{body=JSON.stringify(value);if(body===undefined||new Blob([body]).size>512*1024)throw Error('内容超过云端单项保存限制');}catch(e){this.lastError=e.message;this.notify();return false;}
    if(this.serialized.get(name)===body&&!this.pending.has(name))return true;
    if(this.pending.get(name)?.body===body)return true;
    const item={accountId:this.accountId,name,body,id:crypto.randomUUID(),at:Date.now()};this.prefs[name]=JSON.parse(body);this.pending.set(name,item);this.lastError='';this.persist(item);this.notify();void this.flush();return true;
  }
  async flush(){
    if(this.closed)return false;if(this.running)return this.running;if(!this.pending.size)return true;
    clearTimeout(this.timer);
    this.running=Promise.resolve().then(async()=>{
      this.notify();
      try{while(this.pending.size&&!this.closed){
        const [name,item]=this.pending.entries().next().value;
        await this.send(name,item.body);
        this.serialized.set(name,item.body);
        if(this.pending.get(name)?.id===item.id){this.pending.delete(name);if(!privateKeys.has(name))try{const saved=JSON.parse(this.storage.getItem(this.key(name))||'null');if(saved?.id===item.id)this.storage.removeItem(this.key(name));}catch{}}
      }this.lastError='';return !this.pending.size;
      }catch(error){this.lastError=error.message||'云端同步失败';if(![401,403,409,423].includes(error.status)&&!this.closed)this.timer=setTimeout(()=>{void this.flush();},5000);return false;}
    }).finally(()=>{this.running=null;this.notify();if(this.pending.size&&!this.lastError&&!this.closed)queueMicrotask(()=>{void this.flush();});});return this.running;
  }
  dispose(){this.closed=true;clearTimeout(this.timer);}
}
