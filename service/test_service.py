import os
import io
import json
import secrets
import tempfile
import unittest
import uuid
import zipfile
from unittest.mock import patch
from server import create_app
from review import Detection, Offline, Scanner
from flask import abort

ORIGIN='http://localhost:8846'
MARK=b'unit-test simulated scanner verdict'


class FixtureScanner(Scanner):
    # Hosted Windows runners may lack a registered AMSI provider. Only the
    # injected test double uses synthetic verdicts. Local tests exercise AMSI.
    synthetic = os.environ.get("WITHWIND_TEST_SCANNER") == "fixture"

    def __enter__(self):
        return self if self.synthetic else super().__enter__()

    def __exit__(self, *args):
        if not self.synthetic:
            super().__exit__(*args)

    def check(self,name,data):
        if data==MARK: raise Detection()
        if data==b'unavailable-fixture': raise Offline()
        if not self.synthetic:
            super().check(name,data)


class VaultTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.mail={}
        def mailer(email, code):
            self.mail[email]=code
            return True
        self.app=create_app(self.temp.name,FixtureScanner,mailer=mailer)
        self.a=self.app.test_client()
        self.b=self.app.test_client()
        self.pw='A7'+secrets.token_urlsafe(20)
        for client, name in [(self.a,'user-a'),(self.b,'user-b')]:
            self.assertEqual(self.register(client,name,self.pw).status_code,200)

    def register(self, client, name, password):
        email=name+'@example.com'
        result=self.post(client,'register-code',json={'account':name,'email':email})
        self.assertEqual(result.status_code,200,result.json)
        return self.post(client,'register',json={
            'account':name,'password':password,'confirmPassword':password,
            'email':email,'code':self.mail[email],
        })

    def post(self,client,route,headers=None,**kwargs):
        return client.post('/api/'+route,base_url=ORIGIN,headers={'Origin':ORIGIN,'X-Amost-Request':'1',**(headers or {})},**kwargs)

    def upload(self,content,name='note.txt',uid=None,kind='file'):
        return self.post(self.a,'upload',query_string={'name':name,'kind':kind},data=content,
                         headers={'X-Upload-ID':uid or str(uuid.uuid4())})

    def test_scan_repair_and_isolation(self):
        response=self.upload(b'{"ok":true,}','config.json')
        self.assertEqual(response.status_code,201,response.json)
        url='/api/file/'+response.json['id']
        self.assertEqual(json.loads(self.a.get(url,base_url=ORIGIN).data),{'ok':True})
        self.assertEqual(self.b.get(url,base_url=ORIGIN).status_code,404)
        self.assertTrue(response.json['notes'])
        self.assertEqual(self.upload(b'incomplete','bad.zip').status_code,422)
        self.assertEqual(self.upload(b'def fail(','error.py').status_code,422)
        self.assertEqual(self.upload(b'unavailable-fixture').status_code,503)
        self.assertEqual(self.a.get('/api/me',base_url=ORIGIN).json['warnings'],0)
        self.assertEqual(self.post(self.a,'pref/drafts.current',json={'a':1}).status_code,200)
        self.assertEqual(self.b.get('/api/me',base_url=ORIGIN).json['prefs'],{})
        package=io.BytesIO()
        with zipfile.ZipFile(package,'w',zipfile.ZIP_DEFLATED) as z:
            z.writestr('SKILL.md','---\nname: unit-skill\ndescription: test\n---\n')
            z.writestr('data.json','[1,2,]')
        result=self.upload(package.getvalue(),'test.zip',kind='skill')
        self.assertEqual(result.status_code,201,result.json)
        blob=self.a.get('/api/file/'+result.json['id'],base_url=ORIGIN)
        with zipfile.ZipFile(io.BytesIO(blob.data)) as z:
            self.assertEqual(z.read('data.json'),b'[1,2]')

    def test_freeze_on_third_confirmed_event(self):
        prior=self.upload(b'hello').json['id']
        retry=str(uuid.uuid4())
        for uid,expected in [(retry,1),(retry,1),(str(uuid.uuid4()),2),(str(uuid.uuid4()),3)]:
            r=self.upload(MARK,uid=uid)
            self.assertEqual(r.json['warnings'],expected)
        for url in ['/api/me','/api/files','/api/file/'+prior]:
            self.assertEqual(self.a.get(url,base_url=ORIGIN).status_code,423)
        self.assertEqual(self.post(self.a,'pref/favorites',json=[]).status_code,423)
        self.assertEqual(self.upload(b'normal').status_code,423)
        self.assertEqual(self.post(self.a,'login',json={'account':'user-a','password':self.pw}).status_code,423)
        self.assertEqual(self.b.get('/api/files',base_url=ORIGIN).status_code,200)

    def test_sessions(self):
        self.assertEqual(self.a.post('/api/logout',base_url=ORIGIN).status_code,403)
        self.assertEqual(self.post(self.a,'logout').status_code,200)
        self.assertEqual(self.a.get('/api/files',base_url=ORIGIN).status_code,401)
        self.assertEqual(self.post(self.a,'login',json={'account':'user-a','password':'wrong'}).status_code,401)
        r=self.post(self.a,'login',json={'account':'user-a','password':self.pw})
        self.assertIn('HttpOnly',r.headers['Set-Cookie'])

    def test_registration_password_rules(self):
        for password in ('A123456', 'abcdefgh', '12345678', 'abc123 4', '随风abc123', 'Ab1⁕2345'):
            with self.subTest(password=password):
                self.assertEqual(self.post(self.a,'register',json={'account':'test-password','password':password}).status_code,400)
        for account,password in [('eight-letter-number','abcd1234'), ('eight-with-symbol','Abc12!#?')]:
            self.assertEqual(self.register(self.a,account,password).status_code,200)
            self.assertEqual(self.post(self.a,'login',json={'account':account,'password':password}).status_code,200)

    def test_confirmation_and_code_lifecycle(self):
        name='code-lifecycle'
        email=name+'@example.com'
        sent=self.post(self.a,'register-code',json={'account':name,'email':email})
        self.assertEqual(sent.status_code,200)
        code=self.mail[email]
        cooldown=self.post(self.b,'register-code',json={'account':'different-account','email':email})
        self.assertEqual(cooldown.status_code,429)
        self.assertTrue(1<=cooldown.json['retryAfter']<=60)
        payload={'account':name,'email':email,'password':'abcd1234','confirmPassword':'abcd1234','code':code}
        self.assertEqual(self.post(self.a,'register',json={**payload,'confirmPassword':'abcd1235'}).status_code,400)
        self.assertEqual(self.post(self.a,'register',json={**payload,'account':'stolen-code'}).status_code,400)
        self.assertEqual(self.post(self.a,'register',json=payload).status_code,200)
        self.assertEqual(self.post(self.a,'register',json=payload).status_code,400)

    def test_code_attempt_limit_expiry_and_resend(self):
        email='limit@example.com'
        name='limit-user'
        now=__import__('time').time()
        payload={'account':name,'email':email,'password':'abcd1234','confirmPassword':'abcd1234'}
        with patch('server.time.time',return_value=now):
            self.post(self.a,'register-code',json={'account':name,'email':email})
            code=self.mail[email]
            wrong='000001' if code=='000000' else '000000'
            for _ in range(5):
                self.assertEqual(self.post(self.a,'register',json={**payload,'code':wrong}).status_code,400)
            self.assertEqual(self.post(self.a,'register',json={**payload,'code':code}).status_code,400)
        with patch('server.time.time',return_value=now+61):
            self.assertEqual(self.post(self.a,'register-code',json={'account':name,'email':email}).status_code,200)
        with patch('server.time.time',return_value=now+362):
            self.assertEqual(self.post(self.a,'register',json={**payload,'code':self.mail[email]}).status_code,400)

    def test_failed_delivery_and_unconfigured_service(self):
        with tempfile.TemporaryDirectory() as folder:
            client=create_app(folder,FixtureScanner,mailer=lambda *_:False).test_client()
            result=self.post(client,'register-code',json={'account':'delivery-user','email':'delivery@example.com'})
            self.assertEqual(result.status_code,503)
            self.assertEqual(result.json['retryAfter'],60)
        with tempfile.TemporaryDirectory() as folder,patch.dict('os.environ',{'RESEND_API_KEY':'','AMOST_MAIL_FROM':''}):
            client=create_app(folder,FixtureScanner).test_client()
            result=self.post(client,'register-code',json={'account':'delivery-user','email':'delivery@example.com'})
            self.assertEqual(result.status_code,503)
            self.assertNotIn('code',result.json)


class PublicVaultTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.subjects={'fixture-a':'public-a@example.invalid','fixture-b':'public-b@example.invalid'}
        def authenticate(token):
            if token not in self.subjects: abort(401)
            return self.subjects[token]
        with patch.dict('os.environ',{'AMOST_PUBLIC_ORIGIN':'https://files.withwind.cn','AMOST_WEB_ORIGIN':'https://withwind.cn'}):
            self.app=create_app(self.temp.name,FixtureScanner,cloud_identity=authenticate)
        self.client=self.app.test_client()

    def call(self,path,method='GET',token='fixture-a',**kwargs):
        headers={'Origin':'https://withwind.cn','X-Amost-Request':'1'}
        if token:headers['Authorization']='Bearer '+token
        headers.update(kwargs.pop('headers',{}))
        return self.client.open(path,method=method,base_url='https://files.withwind.cn',headers=headers,**kwargs)

    def upload(self,data,nonce=None):
        return self.call('/api/upload?name=sample.json',method='POST',data=data,
                         headers={'X-Upload-ID':nonce or str(uuid.uuid4())})

    def test_private_storage_and_freeze(self):
        self.assertEqual(self.call('/api/files',token='invalid').status_code,401)
        self.assertEqual(self.call('/api/files',token=None).status_code,401)
        response=self.upload(b'{"value":1,}')
        self.assertEqual(response.status_code,201,response.json)
        fileid=response.json['id']
        self.assertEqual(json.loads(self.call('/api/file/'+fileid).data),{'value':1})
        self.assertEqual(self.call('/api/file/'+fileid,token='fixture-b').status_code,404)
        self.assertEqual(self.call('/api/pref/favorites',method='POST',json=['one']).status_code,200)
        self.assertEqual(self.call('/api/me').json['prefs']['favorites'],['one'])
        self.assertEqual(self.call('/api/me',token='fixture-b').json['prefs'],{})
        nonce=str(uuid.uuid4())
        for expected,attempt in [(1,nonce),(1,nonce),(2,str(uuid.uuid4())),(3,str(uuid.uuid4()))]:
            result=self.upload(MARK,attempt)
            self.assertEqual(result.json['warnings'],expected)
        for endpoint in ['/api/me','/api/status','/api/files','/api/file/'+fileid]:
            self.assertEqual(self.call(endpoint).status_code,423)
        self.assertEqual(self.call('/api/pref/favorites',method='POST',json=[]).status_code,423)
        self.assertEqual(self.call('/api/files',token='fixture-b').status_code,200)
        self.assertEqual(self.call('/service/server.py',token=None).status_code,404)
        self.assertEqual(self.call('/api/register',method='POST',json={}).status_code,404)

    def test_public_cors(self):
        response=self.call('/api/upload',method='OPTIONS',token=None)
        self.assertEqual(response.status_code,204)
        self.assertIn('Authorization',response.headers['Access-Control-Allow-Headers'])
        self.assertEqual(response.headers['Access-Control-Allow-Origin'],'https://withwind.cn')


if __name__=='__main__': unittest.main()
