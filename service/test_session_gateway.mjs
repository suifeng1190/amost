import test from 'node:test';
import assert from 'node:assert/strict';
import gateway from '../worker/session-gateway.mjs';

const origin = 'https://withwind.cn';
function entry(route, method, extra={}) {
  return new Request(origin+'/_session/'+route, {
    method, headers:{'X-Amost-Request':'1', 'Sec-Fetch-Site':'same-origin',
      ...(method==='POST'?{Origin:origin,'Content-Type':'application/json'}:{}),...extra},
    body:method==='POST'?'{}':undefined
  });
}

test('login sends only the required cookie and preserves server cookie flags',async()=>{
  const cookie='amost_session_v3=test; HttpOnly; Secure; SameSite=Lax; Path=/';
  let seen;
  const AUTH={fetch:async(url,opts)=>{
    seen=new Request(url,{...opts,duplex:'half'});
    return Response.json({ok:true},{headers:{'Set-Cookie':cookie}});
  }};
  const r=await gateway.fetch(entry('login','POST',{Cookie:'other=x; amost_session_v3=old','CF-Connecting-IP':'192.0.2.8'}),{AUTH});
  assert.equal(seen.url,'https://auth.withwind.cn/api/login');
  assert.equal(seen.headers.get('Cookie'),'amost_session_v3=old');
  assert.equal(seen.headers.get('CF-Connecting-IP'),'192.0.2.8');
  assert.equal(r.headers.get('Set-Cookie'),cookie);
  assert.match(r.headers.get('Cache-Control'),/no-store/);
});

test('same-origin session and catalog reads preserve authentication failures',async()=>{
  const FILES={fetch:async(url,{headers})=>{
    assert.equal(headers.get('Origin'),origin);
    assert.equal(headers.get('X-Amost-Account'),'test');
    return Response.json({message:'expired'},{status:401});
  }};
  for(const route of ['status','me','files','member-catalog/catalog.json']){
    const response=await gateway.fetch(entry(route,'GET',{'X-Amost-Account':'test'}),{FILES});
    assert.equal(response.status,401);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'),null);
  }
});

test('reject foreign origins, unmarked requests and unrelated routes before forwarding',async()=>{
  for(const [req,status] of [
    [entry('login','POST',{Origin:'https://other.invalid'}),403],
    [entry('status','GET',{'Sec-Fetch-Site':'cross-site'}),403],
    [entry('me','GET',{'X-Amost-Request':'0'}),403],
    [entry('me','POST'),405], [entry('login','GET'),405],
    [entry('upload','POST'),404], [entry('member-catalog/unknown','GET'),404]
  ]) assert.equal((await gateway.fetch(req,{})).status,status);
});
