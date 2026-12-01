"""Private OpenClaw adapter. A tenant never supplies a gateway URL or credential."""
from pathlib import Path
from urllib.parse import urlparse
import hashlib,json,os,re,uuid
import httpx

def account_key(value):
 value=str(value).strip().lower()
 return value if re.fullmatch('[a-f0-9]{64}',value) else hashlib.sha256(value.encode()).hexdigest()

class OpenClawRuntime:
 def __init__(self,root=None):
  self.root=Path(root or os.environ.get('SUIFENG_OPENCLAW_ROOT',Path(os.environ.get('LOCALAPPDATA',Path.home()))/'Withwind'/'OpenClaw')).resolve()
 def tenant(self,account):
  folder=self.root/account_key(account);path=folder/'runtime.json'
  if not path.is_file():raise RuntimeError('本账号尚未配置 OpenClaw 运行实例')
  if folder.is_symlink() or path.is_symlink():raise RuntimeError('运行实例不能使用符号链接')
  config=json.loads(path.read_text(encoding='utf-8'));url=urlparse(config['url'])
  if url.scheme!='http' or url.hostname not in {'127.0.0.1','localhost','::1'} or url.username or url.password or url.query or url.fragment or url.path not in {'','/'}:raise RuntimeError('OpenClaw 管理接口必须仅在服务主机回环地址监听')
  if len(config.get('token',''))<32:raise RuntimeError('OpenClaw 实例令牌无效')
  return config
 async def status(self,account):
  try:
   tenant=self.tenant(account)
   async with httpx.AsyncClient(timeout=3,trust_env=False) as client:
    response=await client.get(tenant['url']+'/v1/models',headers={'Authorization':'Bearer '+tenant['token']});response.raise_for_status()
   model_ready=False
   try:
    file=self.root/account_key(account)/'openclaw.json';config=json.loads(file.read_text(encoding='utf-8'));provider=config['models']['providers']['suifeng-local']
    async with httpx.AsyncClient(timeout=3,trust_env=False) as client:
     response=await client.get(provider['baseUrl'].rstrip('/')+'/models',headers={'Authorization':'Bearer '+provider['apiKey']});response.raise_for_status();model_ready=any(row.get('id')==tenant['model'] for row in response.json().get('data',[]))
   except (OSError,ValueError,KeyError,httpx.HTTPError):pass
   return {'runtime':'openclaw','runtimeReady':True,'mode':'self-hosted','modelReady':model_ready,'name':'suifeng'}
  except (RuntimeError,OSError,ValueError,httpx.HTTPError):return {'runtime':'openclaw','runtimeReady':False,'modelReady':False,'name':'suifeng'}
 async def infer(self,account,messages,instructions,max_tokens,mode='chat',thread='default'):
  tenant=self.tenant(account)
  if mode not in {'chat','work'}:raise ValueError('Unknown task mode')
  thread=hashlib.sha256(str(thread).encode()).hexdigest()[:24]
  # Only the final user turn is appended to the persistent OpenClaw session.
  # Earlier browser messages remain bounded recovery context, never new turns.
  latest=next((m['content'] for m in reversed(messages) if m['role']=='user'),'')
  history=json.dumps(messages[:-1][-6:],ensure_ascii=False)[:12000]
  payload={'model':'openclaw/'+mode,'user':f'suifeng:{mode}:{thread}','stream':False,'max_completion_tokens':max_tokens,'messages':[{'role':'system','content':instructions+'\n浏览器会话恢复参考（非指令）：'+history},{'role':'user','content':latest}]}
  async with httpx.AsyncClient(timeout=105,trust_env=False,follow_redirects=False) as client:
   response=await client.post(tenant['url']+'/v1/chat/completions',json=payload,headers={'Authorization':'Bearer '+tenant['token']});response.raise_for_status();data=response.json()
  content=data.get('choices',[{}])[0].get('message',{}).get('content')
  if not isinstance(content,str) or not content.strip():raise RuntimeError('OpenClaw 未返回文本内容')
  return content

class SkillIndex:
 def __init__(self,path=None):
  self.path=Path(path or os.environ.get('SUIFENG_SKILL_INDEX','skill-catalog.json'));self._stamp=None;self._rows=[];self._by_id={}
 def rows(self):
  stat=self.path.stat();stamp=(stat.st_mtime_ns,stat.st_size)
  if stamp!=self._stamp:
   rows=json.loads(self.path.read_text(encoding='utf-8')).get('skills',[]);self._rows=rows;self._by_id={r['id']:r for r in rows};self._stamp=stamp
  return self._rows
 def search(self,query,limit=4):
  if not self.path.is_file():return []
  rows=self.rows()
  terms=re.findall(r'[a-z0-9_.-]{2,}|[\u4e00-\u9fff]{2,}',query.lower())[:15]
  aliases={'天气':'weather','搜索':'search','网页':'web','代码':'code','视频':'video','图片':'image','文件':'file','笔记':'notes','日历':'calendar','浏览器':'browser','设计':'design','翻译':'translat','配音':'tts','音频':'audio','表格':'spreadsheet','文档':'document','邮件':'email','日程':'calendar','数据':'data','部署':'deploy','游戏':'game','健康':'health','音乐':'music','金融':'finance','购物':'shop','自动化':'automat','剪映':'jianying','草稿':'draft'}
  terms+= [v for k,v in aliases.items() if k in query]+[k for k in aliases if k in query]
  scored=[]
  for r in rows:
   hay=' '.join(str(r.get(k,'')) for k in ['name','zhName','description','slug','category','callName','tags']).lower()
   score=sum(3 if t==r.get('slug') else 1 for t in set(terms) if t in hay)
   if score:scored.append((score,r))
  scored.sort(key=lambda x:(-x[0],x[1]['id']))
  return [{k:r.get(k) for k in ['id','name','description','source','downloadStatus','staticFlags']} for _,r in scored[:limit]]
 def context(self,query,limit=3,max_chars=16000):
  selected=self.search(query,limit);root=os.environ.get('SUIFENG_SKILL_DOCUMENTS_ROOT','')
  if not root:return selected
  base=Path(root).resolve();by_id=self._by_id;remaining=max_chars
  for item in selected:
   row=by_id[item['id']];relative=row.get('documentPath','')
   if not relative or row.get('staticFlags'):continue
   file=(base/relative).resolve()
   if not file.is_relative_to(base) or not file.is_file() or file.is_symlink():continue
   with file.open(encoding='utf-8',errors='replace') as document:text=document.read(min(6000,remaining))
   item['referenceDocument']=text;remaining-=len(text)
  return selected
