"""Run the private vault and its authenticated Cloudflare connector on Windows."""
import json
import getpass
import msvcrt
import os
import subprocess
import sys
import time
from pathlib import Path
import win32crypt

HERE=Path(__file__).resolve().parent
STATE=Path(os.environ['LOCALAPPDATA'])/'Amost'/'public-service'
CONFIG=STATE/'connector.dpapi'
PORT=8850


def configure():
    settings=json.loads(getpass.getpass('Connector configuration (hidden): ')) if sys.stdin.isatty() else json.load(sys.stdin)
    token=settings.get('token')
    if not isinstance(token,str) or len(token)<40:
        raise ValueError('Missing connector credential')
    connector=Path(settings.get('connector',''))
    if not connector.is_file() or connector.name!='cloudflared.exe':
        raise ValueError('Invalid connector executable')
    STATE.mkdir(parents=True,exist_ok=True)
    encrypted=win32crypt.CryptProtectData(json.dumps(settings).encode(),None,None,None,None,1)
    pending=STATE/'connector.new'
    pending.write_bytes(encrypted)
    pending.replace(CONFIG)
    print('Saved encrypted connector configuration.')


def settings():
    return json.loads(win32crypt.CryptUnprotectData(CONFIG.read_bytes(),None,None,None,1)[1])


def serve_vault():
    from server import create_app
    from waitress import serve
    os.environ['AMOST_CLOUD_IDENTITY']='1'
    os.environ['AMOST_PUBLIC_ORIGIN']='https://files.withwind.cn'
    os.environ['AMOST_WEB_ORIGIN']='https://withwind.cn'
    app=create_app(STATE/'data',port=PORT)
    serve(app,host='127.0.0.1',port=PORT,threads=6,max_request_body_size=8*1024*1024)


def supervise():
    STATE.mkdir(parents=True,exist_ok=True)
    with (STATE/'supervisor.lock').open('a+b') as lock:
        lock.seek(0)
        if lock.read(1)==b'':
            lock.write(b'1')
            lock.flush()
        lock.seek(0)
        try:
            msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
        except OSError:
            return
        config=settings()
        env={**os.environ,'TUNNEL_TOKEN':config['token']}
        commands=[
            ([sys.executable,str(HERE/'public_service.py'),'server'],os.environ.copy()),
            ([config['connector'],'tunnel','--no-autoupdate','--protocol','http2',
              '--loglevel','warn','run'],env),
        ]
        processes=[None,None]
        retry=[0,0]
        try:
            while True:
                for index,(command,environment) in enumerate(commands):
                    process=processes[index]
                    if (process is None or process.poll() is not None) and time.monotonic()>=retry[index]:
                        logfile=STATE/('vault.log' if index==0 else 'connector.log')
                        if logfile.exists() and logfile.stat().st_size>2*1024*1024:
                            logfile.replace(logfile.with_suffix('.previous.log'))
                        with logfile.open('ab') as output:
                            processes[index]=subprocess.Popen(command,cwd=HERE,env=environment,
                                stdout=output,stderr=output,creationflags=subprocess.CREATE_NO_WINDOW)
                        retry[index]=time.monotonic()+10
                time.sleep(2)
        finally:
            for process in processes:
                if process is not None and process.poll() is None:
                    process.terminate()


if __name__=='__main__':
    action=sys.argv[1] if len(sys.argv)>1 else 'run'
    if action=='configure':
        configure()
    elif action=='server':
        serve_vault()
    elif action=='run':
        supervise()
    else:
        raise ValueError('Unknown public service command')
