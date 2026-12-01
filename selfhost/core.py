"""Account-scoped experience and training-data utilities; never execute model-generated code."""
from __future__ import annotations
import ast
import hashlib
import json
import re
import sqlite3
import time
import uuid
from datetime import datetime
from zoneinfo import ZoneInfo
from contextlib import contextmanager

POLITICS = re.compile(r'政治|政党|选举|执政|政权|地缘政治|总统|总理|\bpolitic|\belection|\bgeopolitic', re.I)
ALIASES = {'rb':'React Bits', 'reactbits':'React Bits', 'gpt':'GPT', 'js':'JavaScript', 'py':'Python', '随风':'suifeng', '隨風':'suifeng', '剪映':'Jianying', '魔法链接':'VPN', '草稿':'draft'}
STEPS = {'chat':['理解问题','检索资料','组织回答','核对来源'], 'work':['确认范围','检索现有技能','制定最小改动','生成代码','结构与风险检查']}

def redact(value: str) -> str:
    text=str(value)
    text=re.sub(r'(?i)\b(?:sk-|re_|gh[pousr]_)[A-Za-z0-9_-]{8,}', '[REDACTED]', text)
    text=re.sub(r'(?im)(?:api[_ -]?key|authorization|password|密码|token|secret)\s*[:=]\s*[^\s,;]+', '[REDACTED]', text)
    text=re.sub(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[EMAIL]', text)
    return re.sub(r'(?<!\d)1[3-9]\d{9}(?!\d)', '[PHONE]', text)

def keywords(query: str) -> list[str]:
    text=redact(query).lower()
    words=re.findall(r'[a-z][a-z0-9+#.-]{1,25}|[\u4e00-\u9fff]{2,12}', text)
    return list(dict.fromkeys(ALIASES.get(w,w) for w in words if w not in {'redacted','email','phone'}))[:10]

def check_code(code: str, language: str) -> dict:
    result={'syntax':'not_checked','risks':[],'executed':False}
    try:
        if language in {'python','py'}: ast.parse(code); result['syntax']='passed'
        elif language=='json': json.loads(code); result['syntax']='passed'
    except (SyntaxError, ValueError) as error: result['syntax']='failed'; result['message']=str(error)[:240]
    if re.search(r'(?i)rm\s+-rf|format\s+[a-z]:|powershell.+-enc|eval\(|exec\(|curl.+\|.+(?:sh|bash)',code): result['risks'].append('需要人工检查的执行或删除操作')
    if redact(code)!=code: result['risks'].append('疑似密钥或个人信息；不能作为训练样本直接发布')
    return result

def date_answer(query: str) -> str | None:
    if not re.search(r'今天几号|现在几点|今天.*星期|当前日期|what.*(?:date|time)',query,re.I): return None
    return datetime.now(ZoneInfo('Asia/Shanghai')).strftime('现在是北京时间 %Y年%m月%d日 %H:%M，星期')+'一二三四五六日'[datetime.now(ZoneInfo('Asia/Shanghai')).weekday()]

class ExperienceStore:
    def __init__(self, path):
        self.path=str(path)
        with self.connect() as db:
            db.executescript('''CREATE TABLE IF NOT EXISTS runs(owner TEXT,id TEXT,mode TEXT,topic TEXT,words TEXT,steps TEXT,feedback INTEGER DEFAULT 0,at INTEGER,PRIMARY KEY(owner,id));
            CREATE TABLE IF NOT EXISTS samples(owner TEXT,id TEXT,prompt TEXT,answer TEXT,at INTEGER,PRIMARY KEY(owner,id));''')
    @contextmanager
    def connect(self):
        db=sqlite3.connect(self.path,timeout=10);db.row_factory=sqlite3.Row
        try:
            with db:yield db
        finally:db.close()
    def record(self,owner,query,mode,steps=None,learn=False):
        words=keywords(query) if learn else []
        topic=hashlib.sha256('|'.join(sorted(words)).encode()).hexdigest()[:20] if words else 'unrecorded'
        rid=str(uuid.uuid4())
        with self.connect() as db:
            db.execute('INSERT INTO runs(owner,id,mode,topic,words,steps,at) VALUES(?,?,?,?,?,?,?)',(owner,rid,mode,topic,json.dumps(words,ensure_ascii=False),json.dumps(steps or STEPS[mode],ensure_ascii=False),int(time.time())))
            db.execute('DELETE FROM runs WHERE owner=? AND id NOT IN(SELECT id FROM runs WHERE owner=? ORDER BY at DESC LIMIT 500)',(owner,owner))
        return rid
    def feedback(self,owner,rid,value):
        if value not in (-1,1): raise ValueError('feedback must be -1 or 1')
        with self.connect() as db: return db.execute('UPDATE runs SET feedback=? WHERE owner=? AND id=?',(value,owner,rid)).rowcount>0
    def summary(self,owner):
        with self.connect() as db:
            totals=[dict(r) for r in db.execute('SELECT mode,COUNT(*) AS count FROM runs WHERE owner=? GROUP BY mode',(owner,))]
            repeat=[dict(r) for r in db.execute("SELECT topic,words,COUNT(*) AS uses,SUM(feedback=1) AS successes FROM runs WHERE owner=? AND topic!='unrecorded' GROUP BY topic,words HAVING COUNT(*)>=3 ORDER BY uses DESC LIMIT 30",(owner,))]
        return {'counts':totals,'candidates':[{**r,'words':json.loads(r['words']),'status':'ready_for_review' if r['successes']>=3 else 'needs_feedback','workflow':STEPS['work']} for r in repeat]}
    def approve_sample(self,owner,prompt,answer,approved=False):
        if not approved: raise ValueError('Explicit approval is required')
        if not prompt.strip() or not answer.strip() or len(prompt)+len(answer)>50000: raise ValueError('Invalid sample length')
        prompt,answer=redact(prompt),redact(answer)
        if POLITICS.search(prompt): raise ValueError('This site does not collect political training samples')
        rid=str(uuid.uuid4())
        with self.connect() as db: db.execute('INSERT INTO samples VALUES(?,?,?,?,?)',(owner,rid,prompt,answer,int(time.time())))
        return rid
    def export(self,owner):
        with self.connect() as db: rows=list(db.execute('SELECT prompt,answer FROM samples WHERE owner=? ORDER BY at',(owner,)))
        return '\n'.join(json.dumps({'approved':True,'messages':[{'role':'user','content':r['prompt']},{'role':'assistant','content':r['answer']}]},ensure_ascii=False) for r in rows)
    def clear(self,owner):
        with self.connect() as db:
            db.execute('DELETE FROM runs WHERE owner=?',(owner,)); db.execute('DELETE FROM samples WHERE owner=?',(owner,))

def validate_dataset(path,min_samples=20):
    records=[]; seen=set()
    from pathlib import Path
    for line in Path(path).read_text(encoding='utf-8').splitlines():
        if not line.strip(): continue
        row=json.loads(line); messages=row.get('messages')
        if row.get('approved') is not True or not isinstance(messages,list) or len(messages)!=2: raise ValueError('Only explicitly approved user/assistant pairs may be trained')
        if [m.get('role') for m in messages]!=['user','assistant'] or any(not isinstance(m.get('content'),str) or not m['content'].strip() for m in messages): raise ValueError('Invalid conversation sample')
        clean=[{'role':m['role'],'content':redact(m['content'])} for m in messages]
        if POLITICS.search(clean[0]['content']): continue
        fingerprint=hashlib.sha256(json.dumps(clean,sort_keys=True).encode()).hexdigest()
        if fingerprint not in seen: records.append({'messages':clean}); seen.add(fingerprint)
    if len(records)<min_samples: raise ValueError(f'Need at least {min_samples} distinct approved samples; found {len(records)}')
    return records
