"""Start explicitly provisioned account runtimes alongside the business gateway."""
from pathlib import Path
import os, signal, subprocess, time
from prepare_openclaw import prepare
from openclaw_runtime import account_key

def main():
 accounts=list(dict.fromkeys(a.strip().lower() for a in os.environ.get('SUIFENG_OPENCLAW_ACCOUNTS','').split(',') if a.strip()))
 if not accounts:raise RuntimeError('Set SUIFENG_OPENCLAW_ACCOUNTS to explicitly provisioned website accounts')
 if len(accounts)>20:raise RuntimeError('This small deployment template supports at most 20 account runtimes')
 root=Path(os.environ.get('SUIFENG_OPENCLAW_ROOT','/data/openclaw')).resolve();root.mkdir(parents=True,exist_ok=True)
 entry=Path(os.environ.get('SUIFENG_OPENCLAW_ENTRY','/opt/openclaw/node_modules/openclaw/openclaw.mjs'))
 if not entry.is_file():raise RuntimeError('Pinned OpenClaw runtime entry is missing')
 index=os.environ.get('SUIFENG_SKILL_INDEX')
 if index and not Path(index).is_file():raise RuntimeError('Configured private skill index is missing; extract the runtime retrieval bundle first')
 children=[]
 def stop(signum,frame):raise KeyboardInterrupt
 signal.signal(signal.SIGTERM,stop)
 try:
  for account in accounts:
   folder=root/account_key(account)
   if not folder.exists():
    import json
    occupied={int(json.loads(p.read_text())['url'].rsplit(':',1)[1]) for p in root.glob('*/runtime.json')}
    port=next(p for p in range(19001,19101) if p not in occupied)
    prepare(root,account,port,os.environ.get('SUIFENG_INFERENCE_URL','http://inference:8000/v1'),os.environ.get('SUIFENG_MODEL_ID','suifeng'))
   env={k:v for k,v in os.environ.items() if k in {'PATH','HOME','LANG','TMPDIR','NODE_EXTRA_CA_CERTS'}}
   env.update({'OPENCLAW_STATE_DIR':str(folder),'OPENCLAW_CONFIG_PATH':str(folder/'openclaw.json'),'DO_NOT_TRACK':'1','OPENCLAW_DISABLE_TELEMETRY':'1'})
   children.append(subprocess.Popen(['node',str(entry),'gateway','run'],env=env,cwd=folder))
  children.append(subprocess.Popen(['uvicorn','gateway:app','--host','0.0.0.0','--port','8080','--no-access-log']))
  while all(p.poll() is None for p in children):time.sleep(.5)
  raise RuntimeError('A required runtime exited; restart the deployment after inspecting its logs')
 except KeyboardInterrupt:pass
 finally:
  for child in children:
   if child.poll() is None:child.terminate()
  for child in children:
   try:child.wait(timeout=10)
   except subprocess.TimeoutExpired:child.kill();child.wait()

if __name__=='__main__':main()
