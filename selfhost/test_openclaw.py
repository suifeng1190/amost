import asyncio,json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import httpx
from openclaw_runtime import OpenClawRuntime,SkillIndex,account_key
from prepare_openclaw import prepare

class OpenClawTests(unittest.TestCase):
 def setUp(self):self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
 def tearDown(self):self.tmp.cleanup()
 def test_profiles_and_port_are_separate(self):
  a=prepare(self.root,'a@example.invalid',19001);b=prepare(self.root,'b@example.invalid',19002)
  aa=json.loads((a/'runtime.json').read_text());bb=json.loads((b/'runtime.json').read_text());self.assertNotEqual(aa['token'],bb['token']);self.assertNotEqual(a,b)
  with self.assertRaises(ValueError):prepare(self.root,'c@example.invalid',19001)
  with self.assertRaises(ValueError):prepare(self.root,'a@example.invalid',19005)
  with self.assertRaises(RuntimeError):OpenClawRuntime(self.root).tenant('not-provisioned')
 def test_no_vendor_model_and_no_public_admin(self):
  with self.assertRaises(ValueError):prepare(self.root,'a',19001,'https://api.deepseek.com/v1')
  a=prepare(self.root,'a',19001);p=a/'runtime.json';cfg=json.loads(p.read_text());cfg['url']='https://public.invalid';p.write_text(json.dumps(cfg))
  with self.assertRaises(RuntimeError):OpenClawRuntime(self.root).tenant('a')
 def test_adapter_routes_mode_thread_without_browser_credentials(self):
  folder=prepare(self.root,'a',19001);cfg=json.loads((folder/'runtime.json').read_text());calls=[]
  def handler(request):
   calls.append(request);return httpx.Response(200,json={'choices':[{'message':{'content':'自己的模型回答'}}]})
  original=httpx.AsyncClient
  async def run():
   with patch('openclaw_runtime.httpx.AsyncClient',side_effect=lambda **kw:original(transport=httpx.MockTransport(handler),**kw)):
    return await OpenClawRuntime(self.root).infer('a',[{'role':'user','content':'之前的问题'},{'role':'assistant','content':'之前答案'},{'role':'user','content':'生成代码'}],'规则',128,'work','thread-one')
  self.assertEqual(asyncio.run(run()),'自己的模型回答');request=calls[0];body=json.loads(request.content);self.assertEqual(body['model'],'openclaw/work');self.assertEqual(body['messages'][-1]['content'],'生成代码');self.assertEqual(request.headers['authorization'],'Bearer '+cfg['token']);self.assertNotIn('x-openclaw-model',request.headers)
 def test_skill_retrieval_is_bounded(self):
  p=self.root/'catalog.json';p.write_text(json.dumps({'skills':[{'id':str(i),'name':'browser weather','slug':'weather','description':'天气查询','source':'https://example.invalid'} for i in range(10)]}))
  self.assertEqual(len(SkillIndex(p).search('天气',3)),3);self.assertEqual(SkillIndex(p).search('unmatched'),[])

class ChineseRetrievalTests(unittest.TestCase):
 def test_long_chinese_request_matches_aliases_and_tags(self):
  with tempfile.TemporaryDirectory() as directory:
   p=Path(directory)/'index.json';p.write_text(json.dumps({'skills':[{'id':'translate','name':'Translator','slug':'translator','description':'Translate text'},{'id':'voice','name':'Speech','slug':'speech','tags':['配音']}]}))
   self.assertEqual(SkillIndex(p).search('帮我查找一个翻译工具')[0]['id'],'translate')
   self.assertEqual(SkillIndex(p).search('给这段视频配音')[0]['id'],'voice')

if __name__=='__main__':unittest.main()
