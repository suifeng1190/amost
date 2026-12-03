import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {allowedMcp,deskRoute} from '../worker/desk.js';
import worker from '../worker/amost-files.js';
const sql=readFileSync(new URL('../worker/desk-schema.sql',import.meta.url),'utf8');
const json=(status,obj)=>Response.json(obj,{status});
function fixture(){
 const db=new DatabaseSync(':memory:');db.exec(sql);db.exec('CREATE TABLE users(account TEXT PRIMARY KEY,warnings INTEGER DEFAULT 0); CREATE TABLE files(id TEXT,name TEXT,size INTEGER,at INTEGER,visibility TEXT);CREATE TABLE site_ai_usage(account TEXT,day TEXT,calls INTEGER);');
 const adapter={prepare(query){const s=db.prepare(query);function args(...values){return{first:async()=>s.get(...values),run:async()=>({meta:s.run(...values)}),all:async()=>({results:s.all(...values)})};}return {...args(),bind:args};},batch:async ss=>Promise.all(ss.map(s=>s.all()))};
 const request=(route,method='GET',body)=>new Request('https://files.withwind.cn/api/'+route,{method,body});
 return {db,adapter,call:(route,method,account='member',body)=>deskRoute('/api/'+route.split('?')[0],request(route,method,body),{DB:adapter,SKILL_OWNER:'owner'},account,json,{}),authorized:token=>allowedMcp(new Request('https://mcp.withwind.cn/mcp',{headers:{Authorization:'Bearer '+token}}),adapter)};
}
test('Issue, rotate, expire, freeze and revoke read-only credentials',async()=>{
 const f=fixture(),issue=async()=>(await (await f.call('mcp-key?action=issue','POST')).json()).token;
 const first=await issue();assert(await f.authorized(first));assert(!await f.authorized('invalid'));
 const second=await issue();assert(!await f.authorized(first));assert(await f.authorized(second));
 const expires=f.db.prepare('select expires from mcp_keys').get().expires;assert(Math.abs(expires-Date.now()-90*86400000)<30000);
 f.db.prepare('UPDATE mcp_keys SET expires=0').run();assert(!await f.authorized(second));
 const third=await issue();f.db.exec("INSERT INTO users VALUES('member',3)");assert(!await f.authorized(third));f.db.exec("UPDATE users SET warnings=0");await f.call('mcp-key?action=revoke','POST');assert(!await f.authorized(third));f.db.close();
});
test('Owner-only feedback and reversible upload moderation',async()=>{
 const f=fixture();assert.equal((await f.call('desk/summary','GET')).status,403);
 assert.equal((await f.call('feedback','POST','member',JSON.stringify({note:'示例意见'}))).status,201);
 const id='a'.repeat(32);f.db.prepare("INSERT INTO files VALUES(?,?,1,0,'public')").run(id,'demo.txt');
 const snapshot=await (await f.call('desk/summary','GET','owner')).json();assert.equal(snapshot.feedback[0].note,'示例意见');assert.equal(snapshot.files.length,1);
 assert.equal((await f.call('desk/review?kind=unlist&id='+id,'POST','owner')).status,200);assert.equal(f.db.prepare('SELECT visibility FROM files').get().visibility,'private');
 assert.equal((await f.call('desk/review?kind=resolve&id=1','POST','owner')).status,200);f.db.close();
});
test('Anonymous requests cannot read full catalog, issue credentials or use private endpoints',async()=>{
 for(const [path,method] of [['member-catalog/catalog.json','GET'],['desk/summary','GET'],['mcp-key?action=issue','POST'],['files','GET'],['upload','POST']]){
 const r=await worker.fetch(new Request('https://files.withwind.cn/api/'+path,{method,headers:{Origin:'https://withwind.cn','X-Amost-Request':'1'}}),{ALLOWED_ORIGINS:'https://withwind.cn',SESSIONS:{get:async()=>null}});assert.equal(r.status,401,path);}
});
