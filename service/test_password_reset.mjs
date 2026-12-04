import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {pbkdf2Sync} from 'node:crypto';
import {readFileSync} from 'node:fs';
import auth from '../worker/amost-api.js';
import files from '../worker/amost-files.js';

const passwordHash=(password,salt)=>pbkdf2Sync(password,Buffer.from(salt,'hex'),100000,32,'sha256').toString('hex');
function fixture(){
  const db=new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE users(id TEXT PRIMARY KEY,account TEXT UNIQUE,email TEXT,salt TEXT,hash TEXT,warnings INTEGER,created INTEGER,credential_version INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE sessions(token TEXT PRIMARY KEY,uid TEXT,exp INTEGER);
    CREATE TABLE attempts(bucket TEXT PRIMARY KEY,hits INTEGER,start INTEGER);`);
  db.exec(readFileSync(new URL('../worker/password-reset-schema.sql',import.meta.url),'utf8'));
  const adapter={
    prepare(sql){
      const statement=db.prepare(sql);
      const bound=(...args)=>({
        first:async()=>statement.get(...args),
        all:async()=>({results:statement.all(...args)}),
        run:async()=>({meta:{changes:Number(statement.run(...args).changes)}}),
        execute:()=>({meta:{changes:Number(statement.run(...args).changes)}})
      });
      return {...bound(),bind:bound};
    },
    async batch(statements){
      db.exec('BEGIN');
      try{const results=statements.map(statement=>statement.execute());db.exec('COMMIT');return results;}
      catch(error){db.exec('ROLLBACK');throw error;}
    }
  };
  const kv=new Map();
  const legacy=new Map();
  const messages=[];
  const env={DB:adapter,AUTH_DB:adapter,CODE_SECRET:'fixture',ALLOWED_ORIGINS:'https://withwind.cn',RESEND_API_KEY:'fixture',MAIL_FROM:'fixture@example.test',
    SESSIONS:{get:async key=>kv.get(key)||null,put:async(key,value)=>kv.set(key,value),delete:async key=>kv.delete(key)},
    LEGACY_ACCOUNTS:{get:async key=>legacy.get(key)||null}};
  function add(account='member',email='member@example.test'){
    const salt='11'.repeat(16);
    db.prepare('INSERT INTO users(id,account,email,salt,hash,warnings,created) VALUES(?,?,?,?,?,?,?)').run(account,account,email,salt,passwordHash('Before123',salt),0,Date.now());
  }
  const request=(route,payload,cookie)=>new Request('https://auth.withwind.cn/api/'+route,{
    method:payload?'POST':'GET',headers:{Origin:'https://withwind.cn','X-Amost-Request':'1','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},
    body:payload?JSON.stringify(payload):undefined
  });
  const call=(route,payload,cookie)=>auth.fetch(request(route,payload,cookie),env);
  const identity={email:'member@example.test',account:'member'};
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{
    if(String(url).includes('api.resend.com')){messages.push(JSON.parse(options.body));return Response.json({id:'fixture'});}
    return Response.json({total:0});
  };
  const issue=async(value=identity)=>{
    const response=await call('password-reset-code',value);
    assert.equal(response.status,200,await response.clone().text());
    return messages.at(-1)?.text.match(/\b\d{6}\b/)[0];
  };
  const reset=(code,extra={})=>call('password-reset',{...identity,code,password:'After1234',confirmPassword:'After1234',...extra});
  return {db,env,kv,legacy,messages,add,call,identity,issue,reset,
    close(){db.close();globalThis.fetch=originalFetch;}};
}

test('Reset changes the password once and revokes auth and file sessions',async()=>{
  const f=fixture();
  try{
    f.add();
    const login=await f.call('login',{account:'member',password:'Before123'});
    assert.equal(login.status,200);
    const cookie=login.headers.get('set-cookie').split(';')[0];
    const code=await f.issue();
    assert.match(f.messages[0].subject,/密码重置/);
    assert.equal((await f.reset(code)).status,200);
    assert.equal((await f.reset(code)).status,400);
    assert.equal((await f.call('login',{account:'member',password:'Before123'})).status,401);
    const newLogin=await f.call('login',{account:'member',password:'After1234'});
    assert.equal(newLogin.status,200);
    assert.match(newLogin.headers.get('set-cookie'),/Max-Age=31536000/);
    assert.equal((await f.call('me',null,cookie)).status,401);
    const fileRequest=value=>new Request('https://files.withwind.cn/api/member-catalog/catalog.json',{headers:{Origin:'https://withwind.cn',Cookie:value}});
    assert.equal((await files.fetch(fileRequest(cookie),f.env)).status,401);
    assert.equal((await files.fetch(fileRequest(newLogin.headers.get('set-cookie').split(';')[0]),f.env)).status,200);
  }finally{f.close();}
});

test('Unknown and mismatched accounts return the same response without email',async()=>{
  const f=fixture();
  try{
    f.add();
    const known=await (await f.call('password-reset-code',f.identity)).json();
    const unknown=await (await f.call('password-reset-code',{email:'unknown@example.test'})).json();
    const mismatch=await (await f.call('password-reset-code',{...f.identity,email:'other@example.test'})).json();
    assert.deepEqual(known,unknown);
    assert.deepEqual(known,mismatch);
    assert.equal(f.messages.length,1);
    assert.equal((await f.call('password-reset-code',f.identity)).status,429);
  }finally{f.close();}
});

test('Wrong codes exhaust attempts and expired codes fail',async()=>{
  const f=fixture();
  try{
    f.add();const code=await f.issue();const wrong=code==='000000'?'111111':'000000';
    for(let i=0;i<5;i++)assert.equal((await f.reset(wrong)).status,400);
    assert.equal((await f.reset(code)).status,400);
    f.db.exec('UPDATE password_resets SET remaining=5,expires=0');
    assert.equal((await f.reset(code)).status,400);
  }finally{f.close();}
});

test('Concurrent reset submissions consume a code only once',async()=>{
  const f=fixture();
  try{
    f.add();const code=await f.issue();
    const results=await Promise.all([f.reset(code),f.reset(code)]);
    assert.deepEqual(results.map(r=>r.status).sort(),[200,400]);
  }finally{f.close();}
});

test('Ambiguous email uses an explicit account and a legacy email can be recovered',async()=>{
  const f=fixture();
  try{
    f.add();f.add('second');
    await f.issue({email:'member@example.test'});
    assert.equal(f.messages.length,0);
    const code=await f.issue();
    assert.equal((await f.reset(code)).status,200);
    const email='legacy@example.test',salt='22'.repeat(16);
    f.legacy.set('acct:'+email,JSON.stringify({account:email,channel:'email',salt,hash:passwordHash('Before123',salt),createdAt:Date.now()}));
    const legacyCode=await f.issue({email});
    assert.equal((await f.reset(legacyCode,{email,account:''})).status,200);
    assert.equal((await f.call('login',{account:email,password:'After1234'})).status,200);
  }finally{f.close();}
});

test('Password policy and confirmation reject before consuming the code',async()=>{
  const f=fixture();
  try{
    f.add();const code=await f.issue();
    assert.equal((await f.reset(code,{password:'short',confirmPassword:'short'})).status,400);
    assert.equal((await f.reset(code,{confirmPassword:'Different123'})).status,400);
    assert.equal((await f.reset(code)).status,200);
  }finally{f.close();}
});

test('An in-flight login cannot issue a session after its password was reset',async()=>{
  const f=fixture();
  try{
    f.add();const code=await f.issue();
    const prepare=f.env.DB.prepare.bind(f.env.DB);
    f.env.DB.prepare=sql=>{
      const statement=prepare(sql);
      if(!sql.startsWith('INSERT INTO sessions'))return statement;
      return {...statement,bind(...args){
        const bound=statement.bind(...args);
        return {...bound,async run(){
          assert.equal((await f.reset(code)).status,200);
          return bound.run();
        }};
      }};
    };
    assert.equal((await f.call('login',{account:'member',password:'Before123'})).status,409);
    assert.equal(f.db.prepare('SELECT COUNT(*) AS count FROM sessions').get().count,0);
  }finally{f.close();}
});

test('A failed credential transaction leaves the password and reset code retryable',async()=>{
  const f=fixture();
  try{
    f.add();const code=await f.issue();const batch=f.env.DB.batch;
    f.env.DB.batch=async()=>{throw Error('fixture transaction failure');};
    assert.equal((await f.reset(code)).status,500);
    assert.equal((await f.call('login',{account:'member',password:'Before123'})).status,200);
    f.env.DB.batch=batch;
    assert.equal((await f.reset(code)).status,200);
  }finally{f.close();}
});
