import asyncio,json,os,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from core import ExperienceStore,redact,check_code,validate_dataset

class CoreTests(unittest.TestCase):
 def setUp(self): self.tmp=tempfile.TemporaryDirectory();self.path=Path(self.tmp.name);self.store=ExperienceStore(self.path/'test.sqlite3')
 def tearDown(self): self.tmp.cleanup()
 def test_account_isolation(self):
  rid=self.store.record('alice','Python 文件整理','work',learn=True)
  self.assertEqual(self.store.summary('bob')['counts'],[]);self.assertFalse(self.store.feedback('bob',rid,1))
  for _ in range(2): self.store.record('alice','Python 文件整理','work',learn=True)
  self.assertEqual(self.store.summary('alice')['candidates'][0]['uses'],3)
 def test_opt_in_and_feedback(self):
  rid=self.store.record('a','私密问题','chat',learn=False);self.assertTrue(self.store.feedback('a',rid,1));self.assertEqual(self.store.summary('a')['candidates'],[])
 def test_redaction(self):
  self.assertNotIn('abc@example.com',redact('abc@example.com'));self.assertNotIn('sk-abcdefgh123456',redact('sk-abcdefgh123456'));self.assertNotIn('13822230958',redact('13822230958'))
 def test_training_requires_approval(self):
  with self.assertRaises(ValueError):self.store.approve_sample('a','问题','答案')
  self.store.approve_sample('a','联系 abc@example.com','答案',True);self.assertNotIn('abc@example.com',self.store.export('a'));self.assertEqual(self.store.export('b'),'')
 def test_clear_is_scoped(self):
  self.store.record('a','one','chat');self.store.record('b','two','chat');self.store.clear('a');self.assertEqual(self.store.summary('a')['counts'],[]);self.assertTrue(self.store.summary('b')['counts'])
 def test_static_review_does_not_execute(self):
  self.assertEqual(check_code('def x(:','python')['syntax'],'failed');self.assertFalse(check_code('import os; os.remove("x")','python')['executed'])
 def test_dataset_dedup_and_approval(self):
  f=self.path/'data.jsonl';r={'approved':True,'messages':[{'role':'user','content':'一'},{'role':'assistant','content':'二'}]};f.write_text(json.dumps(r)+'\n'+json.dumps(r),encoding='utf8')
  with self.assertRaises(ValueError):validate_dataset(f,2)
 def test_gateway_routes_to_openclaw(self):
  os.environ['SUIFENG_DATA_DIR']=str(self.path);os.environ['SUIFENG_GATEWAY_TOKEN']='x'*32
  import httpx
  import gateway
  from fastapi.testclient import TestClient
  headers={'Authorization':'Bearer '+'x'*32,'X-Suifeng-Account':'alice'}
  with TestClient(gateway.app) as c:
   self.assertEqual(c.post('/v1/chat',json={'messages':[{'role':'user','content':'你好'}]}).status_code,401)
   r=c.post('/v1/chat',headers=headers,json={'messages':[{'role':'user','content':'今天几号'}]});self.assertEqual(r.status_code,200);self.assertIn('北京时间',r.json()['content'])
   r=c.post('/v1/chat',headers=headers,json={'messages':[{'role':'user','content':'政治问题'}]});self.assertIn('暂不讨论',r.json()['content'])
  from unittest.mock import AsyncMock
  with TestClient(gateway.app) as c,patch.object(gateway.runtime,'infer',new=AsyncMock(return_value='自己的模型回答')) as model:
   r=c.post('/v1/chat',headers=headers,json={'messages':[{'role':'user','content':'你好'}]})
   self.assertEqual(r.status_code,200);self.assertEqual(r.json()['content'],'自己的模型回答');self.assertEqual(r.json()['runtime'],'openclaw');self.assertEqual(model.call_args.args[0],'alice')

if __name__=='__main__':unittest.main()
