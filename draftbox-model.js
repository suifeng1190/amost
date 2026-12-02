import {api} from './auth-client.js?v=20261202-workspace23';
export function inTrash(items,node){const seen=new Set();while(node){if(node.deletedAt)return true;if(seen.has(node.id))return true;seen.add(node.id);node=items.find(x=>x.id===node.parent);}return false;}
export function rootSelection(items,ids){const set=new Set(ids);return items.filter(n=>set.has(n.id)).filter(n=>{let p=items.find(x=>x.id===n.parent);const seen=new Set();while(p){if(set.has(p.id))return false;if(seen.has(p.id))return false;seen.add(p.id);p=items.find(x=>x.id===p.parent);}return true;}).map(n=>n.id);}
export class DraftboxClient{
  document=null;pending=0;chain=Promise.resolve();
  constructor(onStatus=()=>{}){this.onStatus=onStatus;}
  async load(){const result=await api('draftbox');if(result?.format!=='amost-draftbox/1'||!Array.isArray(result.items))throw Error('草稿箱数据格式有误');this.document=result;return result;}
  mutate(operation){
    this.pending++;this.onStatus(this.pending);
    const job=this.chain.then(async()=>{
      if(!this.document)await this.load();
      for(let attempt=0;attempt<3;attempt++)try{
        const next=await api('draftbox',{method:'POST',body:JSON.stringify({revision:this.document.revision,operation}),headers:{'Content-Type':'application/json'},keepalive:true});this.document=next;return next;
      }catch(error){if(error.status!==412||attempt===2)throw error;await this.load();}
    }).finally(()=>{this.pending--;this.onStatus(this.pending);});this.chain=job.catch(()=>{});return job;
  }
}
