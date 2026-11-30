"""Local Windows identity, private storage and upload-review service."""
import hashlib
import hmac
import http.client
import io
import json
import math
import os
import re
import secrets
import sqlite3
import threading
import time
from contextlib import closing
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request as HTTPRequest, urlopen
from urllib.error import HTTPError, URLError
import win32crypt
from flask import Flask, abort, g, jsonify, request, send_file, send_from_directory
from werkzeug.exceptions import HTTPException
from review import MAX_FILE, Detection, Offline, ReviewError, Scanner, review

ROOT = Path(__file__).resolve().parents[1]
SITE_FILES = {p.name for p in ROOT.iterdir() if p.suffix in {".html",".js",".css",".svg"}} | {"catalog.json"}
VENDOR = {"three.js","zip.js","LICENSES.txt"}
COOKIE = "amost_session_v2"
PASSWORD_POLICY = "新密码至少 8 位，必须同时包含英文字母和数字，可加英文键盘符号。"
CODE_COOLDOWN = 60
CODE_TTL = 300
CODE_ATTEMPTS = 5


def protect(data):
    return win32crypt.CryptProtectData(data,None,None,None,None,1)


def reveal(data):
    return win32crypt.CryptUnprotectData(data,None,None,None,1)[1]


def derive(password, salt):
    return hashlib.scrypt(password.encode(),salt=salt,n=32768,r=8,p=1,maxmem=80*1024*1024)


def configured_mailer():
    api_key = os.getenv('RESEND_API_KEY')
    sender = os.getenv('AMOST_MAIL_FROM')
    if not api_key or not sender:
        return None

    def send(email, code):
        payload = json.dumps({
            'from': sender,
            'to': [email],
            'subject': '随风 amost 注册验证码',
            'text': f'你的 amost 注册验证码为 {code}，5 分钟内有效。若非本人操作，请忽略这封邮件。',
        }).encode()
        connection = http.client.HTTPSConnection('api.resend.com', timeout=8)
        try:
            connection.request('POST', '/emails', payload, {
                'Authorization': f'Bearer {api_key}',
                'Content-Type': 'application/json',
            })
            response = connection.getresponse()
            return 200 <= response.status < 300
        finally:
            connection.close()

    return send


def registration_email(value):
    if isinstance(value, str):
        email = value.strip().lower()
        local, _, domain = email.partition('@')
        if (len(email) <= 254 and len(local) <= 64
            and re.fullmatch(r"[a-z0-9!#$%&'*+/=?^_`{|}~\-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~\-]+)*", local)
            and re.fullmatch(r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?', domain)):
            return email
    abort(400, "请输入有效的邮箱地址。")

def verified_cloud_identity(token):
    if not token or len(token)>512:
        abort(401, "请登录邮箱账号")
    req = HTTPRequest("https://auth.withwind.cn/api/me", headers={
        "Authorization": "Bearer " + token,
        "Origin": "https://withwind.cn",
        "User-Agent": "AmostVault/1.0 (+https://withwind.cn)",
    })
    try:
        with urlopen(req, timeout=8) as response:
            payload = json.loads(response.read(16384))
    except HTTPError as error:
        if error.code in (401,403):
            abort(401, "登录已失效，请重新登录")
        abort(503, "认证服务暂时不可用，请稍后重试")
    except (URLError,TimeoutError,ValueError,OSError):
        abort(503, "暂时无法校验登录，请稍后重试")
    identity = payload.get('session', {})
    account = identity.get('account')
    if not payload.get('ok') or not isinstance(account,str) or not account or len(account)>254:
        abort(401, "登录凭证有误")
    return account.strip().casefold()


def create_app(folder=None, scanner=Scanner, port=8846, *, mailer=None, cloud_identity=None):
    app = Flask(__name__,static_folder=None)
    app.config['MAX_CONTENT_LENGTH'] = MAX_FILE
    folder = Path(folder or Path(os.environ["LOCALAPPDATA"])/"Amost"/"vault-v2")
    if folder.resolve().is_relative_to(ROOT):
        raise ValueError("Private data must be outside the site directory.")
    folder.mkdir(parents=True,exist_ok=True)
    database = folder/"vault.sqlite3"
    site_origin=os.environ.get("AMOST_PUBLIC_ORIGIN","").rstrip("/")
    if site_origin and (urlsplit(site_origin).scheme!="https" or urlsplit(site_origin).path):
        raise ValueError("AMOST_PUBLIC_ORIGIN requires an HTTPS origin.")
    origins = {f"http://localhost:{port}", f"http://127.0.0.1:{port}"}
    if site_origin:
        origins.add(site_origin)
    web_origin=os.environ.get('AMOST_WEB_ORIGIN','').rstrip('/')
    if web_origin:
        if not site_origin or urlsplit(web_origin).scheme!='https' or urlsplit(web_origin).path:
            raise ValueError('A separate front end requires HTTPS site and API origins.')
        origins.add(web_origin)
    hosts={f'localhost:{port}',f'127.0.0.1:{port}',urlsplit(site_origin).netloc}
    public_mode = os.getenv('AMOST_CLOUD_IDENTITY')=='1' or cloud_identity is not None
    authenticate = cloud_identity or verified_cloud_identity
    if public_mode and folder.name=='vault-v2':
        raise ValueError("Public storage requires its own private data directory.")

    def connect():
        db=sqlite3.connect(database,timeout=10)
        db.row_factory=sqlite3.Row
        return db

    with closing(connect()) as db, db:
        db.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS config(key TEXT PRIMARY KEY,value BLOB);
        CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,tag BLOB UNIQUE,credential BLOB,warnings INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS sessions(token BLOB PRIMARY KEY,uid TEXT,expires REAL);
        CREATE TABLE IF NOT EXISTS prefs(uid TEXT,key TEXT,value BLOB,PRIMARY KEY(uid,key));
        CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,uid TEXT,name TEXT,data BLOB,meta TEXT,notes TEXT);
        CREATE INDEX IF NOT EXISTS owner_files ON files(uid);
        CREATE TABLE IF NOT EXISTS actions(uid TEXT,nonce TEXT,result TEXT,status INTEGER,PRIMARY KEY(uid,nonce));
        CREATE TABLE IF NOT EXISTS attempts(bucket TEXT PRIMARY KEY,hits INTEGER,start REAL);
        CREATE TABLE IF NOT EXISTS registration_codes(
            tag BLOB PRIMARY KEY, digest BLOB NOT NULL, sent_at REAL NOT NULL,
            expires REAL NOT NULL, remaining INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS account_emails(uid TEXT PRIMARY KEY, address BLOB NOT NULL);
        """)
        db.execute("INSERT OR IGNORE INTO config VALUES('lookup',?)",(protect(secrets.token_bytes(32)),))
        key=reveal(db.execute("SELECT value FROM config WHERE key='lookup'").fetchone()[0])
    pending=threading.BoundedSemaphore(3)
    send_mail = configured_mailer() if mailer is None else mailer

    @app.before_request
    def boundary():
        if request.host not in hosts:
            abort(403)
        if public_mode and not request.path.startswith('/api/'):
            if request.path=='/health':
                return jsonify(ok=True,service='amost-vault')
            abort(404)
        if request.path.startswith('/api/'):
            if request.method=='OPTIONS':
                if request.headers.get('Origin') not in origins: abort(403)
                return '',204
            if request.method!='GET' and (request.headers.get('X-Amost-Request')!='1' or request.headers.get('Origin') not in origins):
                abort(403)
            g.db=connect()
            if public_mode:
                allowed = request.path in {'/api/me','/api/status','/api/files','/api/upload'}
                allowed = allowed or request.path.startswith(('/api/pref/','/api/file/'))
                if not allowed:
                    abort(404)
                authorization = request.headers.get('Authorization','')
                if not authorization.startswith('Bearer '):
                    abort(401, "请登录邮箱账号")
                identity = authenticate(authorization[7:])
                tag = hmac.digest(key, b'cloud-account\0'+identity.encode(), 'sha256')
                g.cloud_uid = tag.hex()
                with g.db:
                    g.db.execute("""INSERT OR IGNORE INTO users(id,tag,credential) VALUES(?,?,?)""",
                        (g.cloud_uid,tag,protect(json.dumps([identity,'','']).encode())))
                user()

    @app.teardown_request
    def close_db(_error):
        if 'db' in g:
            g.db.close()

    @app.after_request
    def headers(response):
        response.headers['X-Content-Type-Options']='nosniff'
        response.headers['Referrer-Policy']='same-origin'
        if request.path.startswith('/api/'):
            response.headers['Cache-Control']='no-store'
            if web_origin and request.headers.get('Origin')==web_origin:
                response.headers.update({'Access-Control-Allow-Origin':web_origin,'Access-Control-Allow-Credentials':'true',
                    'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
                    'Access-Control-Allow-Headers':'Authorization, Content-Type, X-Amost-Request, X-Amost-Account, X-Upload-ID',
                    'Access-Control-Expose-Headers':'Content-Disposition','Vary':'Origin'})
        return response

    @app.errorhandler(HTTPException)
    def error(err):
        if not request.path.startswith('/api/'):
            return err
        return jsonify(message=err.description if err.code not in (404,500) else "资源不存在或暂不可用"),err.code

    def user():
        if public_mode:
            row=g.db.execute("SELECT * FROM users WHERE id=?", (g.cloud_uid,)).fetchone()
        else:
            raw=request.cookies.get(COOKIE,'')
            row=g.db.execute("""SELECT users.* FROM users JOIN sessions ON users.id=sessions.uid
                WHERE token=? AND expires>?""",(hashlib.sha256(raw.encode()).digest(),time.time())).fetchone()
        if row is None:
            abort(401,"请登录账号。")
        if row['warnings']>=3:
            abort(423,"账号已封禁，数据已冻结。")
        expected=request.headers.get('X-Amost-Account')
        if expected and expected!=row['id']:
            abort(409,"账号已切换，请重新打开此页。")
        return row

    def throttle(bucket,limit,seconds):
        now=time.time()
        with g.db:
            g.db.execute("DELETE FROM attempts WHERE start<?",(now-86400,))
            r=g.db.execute("SELECT * FROM attempts WHERE bucket=?",(bucket,)).fetchone()
            if r and now-r['start']<seconds and r['hits']>=limit:
                abort(429,"操作过于频繁，请稍后重试。")
            hits,start=(r['hits']+1,r['start']) if r and now-r['start']<seconds else (1,now)
            g.db.execute("INSERT OR REPLACE INTO attempts VALUES(?,?,?)",(bucket,hits,start))

    def email_tag(email):
        return hmac.digest(key, b'registration-email\0' + email.encode(), 'sha256')

    def code_digest(tag, email_key, code):
        return hmac.digest(key, b'registration-code\0' + tag + email_key + code.encode(), 'sha256')

    @app.post('/api/register-code')
    def register_code():
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            abort(400, "请输入账号和邮箱。")
        account = payload.get('account')
        name = account.strip().casefold() if isinstance(account, str) else ''
        if not re.fullmatch(r'[\w.@+-]{3,64}', name):
            abort(400, "请先输入 3–64 位有效账号。")
        email = registration_email(payload.get('email'))
        if send_mail is None:
            abort(503, "邮箱验证码暂不可用，站点尚未配置发信服务。")
        throttle('register-code:' + str(request.remote_addr), 20, 600)
        tag = hmac.digest(key, name.encode(), 'sha256')
        email_key = email_tag(email)
        code = f'{secrets.randbelow(1_000_000):06}'
        digest = code_digest(tag, email_key, code)
        with g.db:
            g.db.execute('BEGIN IMMEDIATE')
            now = time.time()
            previous = g.db.execute("SELECT sent_at FROM registration_codes WHERE tag=?", (email_key,)).fetchone()
            if previous:
                wait = math.ceil(previous['sent_at'] + CODE_COOLDOWN - now)
                if wait > 0:
                    return jsonify(message="发送过于频繁，请等待倒计时。", retryAfter=wait), 429, {'Retry-After': str(wait)}
            g.db.execute("DELETE FROM registration_codes WHERE expires<=?", (now,))
            g.db.execute("INSERT OR REPLACE INTO registration_codes VALUES(?,?,?,?,0)",
                         (email_key, digest, now, now + CODE_TTL))
        try:
            delivered = send_mail(email, code)
        except (OSError, http.client.HTTPException):
            delivered = False
        if not delivered:
            return jsonify(message="验证码发送失败，请稍后重试。", retryAfter=CODE_COOLDOWN), 503
        accepted = time.time()
        with g.db:
            g.db.execute("""UPDATE registration_codes SET sent_at=?,expires=?,remaining=?
                WHERE tag=? AND digest=?""",
                (accepted, accepted + CODE_TTL, CODE_ATTEMPTS, email_key, digest))
        return jsonify(ok=True, retryAfter=CODE_COOLDOWN)

    def create_verified_account(name, tag, password, payload):
        email = registration_email(payload.get('email'))
        code = payload.get('code')
        if not isinstance(code, str) or not re.fullmatch(r'[0-9]{6}', code):
            abort(400, "请输入 6 位邮箱验证码。")
        email_key = email_tag(email)
        digest = code_digest(tag, email_key, code)
        uid = secrets.token_hex(16)
        try:
            with g.db:
                g.db.execute('BEGIN IMMEDIATE')
                record = g.db.execute("""SELECT digest FROM registration_codes
                    WHERE tag=? AND remaining>0 AND expires>?""", (email_key, time.time())).fetchone()
                if record is None:
                    abort(400, "验证码已用完或过期，请重新发送。")
                matched = hmac.compare_digest(record['digest'], digest)
                if matched:
                    salt = secrets.token_bytes(16)
                    cred = protect(json.dumps([name,salt.hex(),derive(password,salt).hex()]).encode())
                    g.db.execute("INSERT INTO users(id,tag,credential) VALUES(?,?,?)", (uid, tag, cred))
                    g.db.execute("INSERT INTO account_emails VALUES(?,?)", (uid, protect(email.encode())))
                    g.db.execute("UPDATE registration_codes SET remaining=0 WHERE tag=?", (email_key,))
                else:
                    g.db.execute("UPDATE registration_codes SET remaining=remaining-1 WHERE tag=?", (email_key,))
        except sqlite3.IntegrityError:
            abort(409, "这个账号名已被使用。")
        if not matched:
            abort(400, "验证码不匹配，请核对账号、邮箱和验证码。")
        return uid

    @app.post('/api/<any(login,register):action>')
    def login(action):
        payload=request.get_json(silent=True)
        if not isinstance(payload,dict):
            abort(400,"请输入账号和密码。")
        name=payload.get('account')
        password=payload.get('password')
        if not isinstance(name,str) or not isinstance(password,str):
            abort(400,"请输入账号和密码。")
        name=name.strip().casefold()
        if not re.fullmatch(r'[\w.@+-]{3,64}',name) or not 1<=len(password)<=256:
            abort(400,"账号需要 3–64 位字母、数字或 . @ + - _，密码最长 256 位。")
        if action=='register' and not (
            re.fullmatch(r'[!-~]{8,256}', password)
            and re.search(r'[A-Za-z]', password)
            and re.search(r'[0-9]', password)
        ):
            abort(400, PASSWORD_POLICY)
        if action=='register' and payload.get('confirmPassword') != password:
            abort(400, "两次输入的密码不一致。")
        tag=hmac.digest(key,name.encode(),'sha256')
        throttle(action+':'+str(request.remote_addr),10 if action=='register' else 60,600)
        throttle(action+':'+tag.hex(),10,300)
        if action=='register':
            uid = create_verified_account(name, tag, password, payload)
        else:
            row=g.db.execute("SELECT * FROM users WHERE tag=?",(tag,)).fetchone()
            _,salt,expected=json.loads(reveal(row['credential'])) if row else ('',key[:16].hex(),'00'*64)
            if not hmac.compare_digest(derive(password,bytes.fromhex(salt)),bytes.fromhex(expected)) or not row:
                abort(401,"账号或密码有误。")
            if row['warnings']>=3:
                abort(423,"账号已封禁，数据已冻结。")
            uid = row['id']
        token=secrets.token_urlsafe(32)
        with g.db:
            g.db.execute("DELETE FROM sessions WHERE expires<=?",(time.time(),))
            g.db.execute("INSERT INTO sessions VALUES(?,?,?)",(hashlib.sha256(token.encode()).digest(),uid,time.time()+43200))
        response=jsonify(ok=True)
        origin=request.headers.get('Origin')
        cross=bool(web_origin and origin==web_origin and web_origin!=site_origin)
        response.set_cookie(COOKIE,token,max_age=43200,httponly=True,secure=origin.startswith('https://'),
                            samesite='None' if cross else 'Strict',path='/api/')
        return response

    @app.post('/api/logout')
    def logout():
        with g.db:
            g.db.execute("DELETE FROM sessions WHERE token=?",(hashlib.sha256(request.cookies.get(COOKIE,'').encode()).digest(),))
        response=jsonify(ok=True)
        response.delete_cookie(COOKIE,path='/api/')
        return response

    @app.get('/api/me')
    def me():
        row=user()
        prefs={p['key']:json.loads(reveal(p['value'])) for p in g.db.execute("SELECT key,value FROM prefs WHERE uid=?",(row['id'],))}
        return jsonify(account=json.loads(reveal(row['credential']))[0],accountId=row['id'],method='password',warnings=row['warnings'],prefs=prefs)

    @app.get('/api/status')
    def status():
        row=user()
        return jsonify(accountId=row['id'],warnings=row['warnings'])

    @app.post('/api/pref/<keyname>')
    def pref(keyname):
        raw=request.get_data()
        if not re.fullmatch(r'[\w.-]{1,64}',keyname) or len(raw)>512*1024:
            abort(400,"设置过大或名称有误。")
        try:
            json.loads(raw)
        except (ValueError,RecursionError):
            abort(400,"设置不是有效 JSON。")
        user()
        if keyname in {'drafts.current','recognized'}:
            try:
                with scanner() as engine:
                    engine.check(keyname+'.txt',raw)
            except Detection:
                abort(422,"草稿未保存：本机扫描器报告风险。")
            except (Offline,OSError):
                abort(503,"本机扫描器未就绪，草稿尚未保存。")
        with g.db:
            g.db.execute('BEGIN IMMEDIATE')
            uid=user()['id']
            if g.db.execute("SELECT count(*) FROM prefs WHERE uid=? AND key<>?",(uid,keyname)).fetchone()[0]>=48:
                abort(413,"沙盒设置已满。")
            g.db.execute("INSERT OR REPLACE INTO prefs VALUES(?,?,?)",(uid,keyname,protect(raw)))
        return jsonify(ok=True)

    @app.get('/api/files')
    def files():
        uid=user()['id']
        rows=g.db.execute("SELECT id,name,meta,notes FROM files WHERE uid=? ORDER BY rowid DESC",(uid,))
        return jsonify(files=[dict(id=r['id'],filename=r['name'],skill=json.loads(r['meta']),notes=json.loads(r['notes'])) for r in rows])

    @app.get('/api/file/<fileid>')
    def download(fileid):
        row=g.db.execute("SELECT name,data FROM files WHERE id=? AND uid=?",(fileid,user()['id'])).fetchone()
        if not row:
            abort(404)
        return send_file(io.BytesIO(row['data']),as_attachment=True,download_name=row['name'],mimetype='application/octet-stream')

    @app.post('/api/upload')
    def upload():
        uid=user()['id']
        nonce=request.headers.get('X-Upload-ID','')
        name=request.args.get('name','')
        if not re.fullmatch(r'[a-f0-9-]{32,36}',nonce) or not re.fullmatch(r'[^<>:"/\\|?*\x00-\x1f]{1,128}',name):
            abort(400,"文件名或上传编号有误。")
        def cached():
            rec=g.db.execute("SELECT result,status FROM actions WHERE uid=? AND nonce=?",(uid,nonce)).fetchone()
            return (jsonify(json.loads(rec[0])),rec[1]) if rec else None
        previous=cached()
        if previous:return previous
        throttle('upload:'+uid,60,600)
        if not pending.acquire(blocking=False):
            abort(503,"扫描器繁忙，请稍后重试。")
        try:
            raw=request.get_data()
            try:
                with scanner() as engine:
                    data,notes,meta=review(name,raw,engine,request.args.get('kind')=='skill')
                detected=False
            except Detection:
                detected=True
            except (Offline,OSError):
                abort(503,"本机病毒扫描未完成。未保存文件，也未计入警告。")
            except ReviewError as err:
                abort(422,str(err))
            with g.db:
                g.db.execute('BEGIN IMMEDIATE')
                row=user()
                previous=cached()
                if previous:return previous
                if detected:
                    count=row['warnings']+1
                    g.db.execute("UPDATE users SET warnings=? WHERE id=?",(count,uid))
                    status=423 if count>=3 else 422
                    msg=f"病毒引擎命中恶意内容，已拦截。第 {count} 次警告。"
                    result=dict(message=msg+("账号已封禁，数据已冻结。" if count>=3 else ""),warnings=count)
                else:
                    used=g.db.execute("SELECT count(*),coalesce(sum(length(data)),0) FROM files WHERE uid=?",(uid,)).fetchone()
                    if used[0]>=500 or used[1]+len(data)>128*1024*1024:
                        abort(413,"已达到个人文件额度。")
                    fid=secrets.token_hex(16)
                    if meta:
                        meta.update(id=fid,bytes=len(data),owner=uid)
                    g.db.execute("INSERT INTO files VALUES(?,?,?,?,?,?)",(fid,uid,name,data,json.dumps(meta),json.dumps(notes)))
                    result=dict(id=fid,filename=name,skill=meta,notes=notes)
                    status=201
                g.db.execute("INSERT INTO actions VALUES(?,?,?,?)",(uid,nonce,json.dumps(result),status))
            return jsonify(result),status
        finally:
            pending.release()

    @app.get('/')
    @app.get('/<path:filename>')
    def static(filename='index.html'):
        if filename not in SITE_FILES and not (filename.startswith('vendor/') and filename[7:] in VENDOR):
            abort(404)
        return send_from_directory(ROOT,filename)
    return app


if __name__=='__main__':
    from waitress import serve
    port=int(os.getenv('AMOST_PORT','8846'))
    serve(create_app(port=port),host='127.0.0.1',port=port,threads=6,max_request_body_size=MAX_FILE)
