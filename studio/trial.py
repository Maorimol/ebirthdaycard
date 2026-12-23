"""Temporary public test. No merchant routes, no access to the local order database."""
import json
import re
import secrets
import subprocess
import sys
import threading
import time
from collections import deque
from contextlib import closing
from http import HTTPStatus
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
RUN = ROOT / '.runtime'
sys.path.insert(0, str(RUN/'lib'))
from waitress import create_server
import server as core

HTML = 'text/html; charset=utf-8'
PORT = 5229
SESSION = secrets.token_hex(6)
TEST_DIR = ROOT/'data'/'public-test'/SESSION
MAX_BYTES = 256*1024**2

class Trial:
    def __init__(self, url):
        if not re.fullmatch(r'https://[a-z0-9-]+\.trycloudflare\.com', url):
            raise ValueError('Invalid temporary hostname')
        self.url = url
        self.host = urlsplit(url).netloc
        self.writes = deque()
        self.lock = threading.Lock()
        core.DATA = TEST_DIR
        core.setup(merchant=False)

    def save(self, env):
        if env.get('HTTP_ORIGIN') != self.url or env.get('CONTENT_TYPE','').split(';')[0] != 'application/json':
            raise core.Problem('请在制作页操作',403)
        with self.lock:
            now = time.monotonic()
            while self.writes and now-self.writes[0]>60:
                self.writes.popleft()
            if len(self.writes)>=50:
                raise core.Problem('试用请求过多，请稍后再试',429)
            self.writes.append(now)
        size = int(env.get('CONTENT_LENGTH') or 0)
        if not 0<size<=5000000:
            raise core.Problem('照片过大，请重新选择',413)
        body = json.loads(env['wsgi.input'].read(size))
        if not isinstance(body,dict) or not isinstance(body.get('data'),dict) or body.get('staff'):
            raise core.Problem('请求无效',400)
        if body.get('edit') is not None and not re.fullmatch(core.KEY,str(body['edit'])):
            raise core.Problem('制作链接无效',400)
        with closing(core.connect()) as db:
            with db:
                db.execute('begin immediate')
                if (TEST_DIR/'cards.sqlite3').stat().st_size>MAX_BYTES:
                    raise core.Problem('本轮测试空间已满',507)
                return core.Handler.update(db,'/api/save',body,False)

    def dispatch(self,env):
        if env.get('HTTP_HOST')!=self.host:
            raise core.Problem('访问地址不正确',403)
        path=env['PATH_INFO'].encode('latin1').decode('utf8')
        method=env['REQUEST_METHOD']
        if method=='POST' and path=='/api/save':
            return self.save(env),None
        if method not in ('GET','HEAD'):
            raise core.Problem('未开放此操作',405)
        if path in ('/','/make') or re.fullmatch('/edit/'+core.KEY,path):
            return (core.APP/'index.html').read_bytes(),HTML
        if path=='/api/info':
            return dict(public=self.url,admin=False,local=False,trial=True),None
        if path=='/sample':
            return core.sample_html(),HTML
        if path in core.FILES:
            f=core.FILES[path]
            return f.read_bytes(),{'.svg':'image/svg+xml','.png':'image/png',
                    '.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[f.suffix]
        if re.fullmatch('/qr/view/'+core.KEY,path):
            return core.qr(self.url+path[3:]),'image/png'
        if re.fullmatch('/(api/edit|view|preview)/'+core.KEY,path):
            mode,token=path[1:].rsplit('/',1)
            with closing(core.connect()) as db:
                r=core.order(db,token,'view' if mode=='view' else 'edit')
                if mode=='api/edit':
                    return core.details(r,False),None
                content=r['live'] if mode=='view' or r['locked'] else r['draft']
                if not content or r['disabled']:
                    raise core.Problem('找不到这张贺卡',404)
                return core.card_html(json.loads(content)),HTML
        raise core.Problem('页面不存在',404)

    def __call__(self,env,start):
        code=200
        try:
            data,kind=self.dispatch(env)
        except core.Problem as error:
            code=error.status
            data,kind={'error':str(error)},None
        except (TypeError,ValueError,AttributeError,RecursionError):
            code,data,kind=400,{'error':'请检查输入内容'},None
        except Exception:
            code,data,kind=500,{'error':'服务暂时不可用'},None
        if kind is None:
            data=json.dumps(data)
            kind='application/json; charset=utf-8'
        if isinstance(data,str):
            data=data.encode()
        cache='public,max-age=900' if kind.startswith(('text/css','text/javascript','image/')) and code==200 else 'no-store'
        start(str(code)+' '+HTTPStatus(code).phrase,[
            ('Content-Type',kind),('Content-Length',str(len(data))),('Cache-Control',cache),
            ('X-Robots-Tag','noindex, nofollow'),('Referrer-Policy','no-referrer'),
            ('X-Content-Type-Options','nosniff'),('X-Frame-Options','SAMEORIGIN'),
            ('Content-Security-Policy',"default-src 'self'; base-uri 'self'; frame-ancestors 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'")])
        return [] if env['REQUEST_METHOD']=='HEAD' else [data]

def run():
    RUN.mkdir(exist_ok=True)
    trial=None
    def route(env,start):
        if trial is None:
            start('503 Service Unavailable',[('Content-Type','text/plain')])
            return [b'Starting']
        return trial(env,start)
    listener=create_server(route,host='127.0.0.1',port=PORT,threads=4,max_request_body_size=5000000,
                           max_request_header_size=16384,channel_timeout=30,connection_limit=40)
    threading.Thread(target=listener.run,daemon=True).start()
    client=RUN/'cloudflared.exe'
    proc=subprocess.Popen([str(client),'tunnel','--no-autoupdate','--protocol','http2','--url',
                           f'http://127.0.0.1:{PORT}'],cwd=RUN,stderr=subprocess.STDOUT,stdout=subprocess.PIPE,
                          encoding='utf8',errors='replace')
    stop=RUN/'stop-trial'
    stop.unlink(missing_ok=True)
    def monitor():
        while proc.poll() is None:
            if stop.exists():
                proc.terminate()
                break
            time.sleep(.5)
    threading.Thread(target=monitor,daemon=True).start()
    limited=False
    try:
        for line in proc.stdout:
            if 'status 429' in line:
                limited=True
            match=re.search(r'https://[a-z0-9-]+\.trycloudflare\.com',line)
            if match and not trial:
                trial=Trial(match.group())
                link=trial.url+'/make'
                (RUN/'trial-url.txt').write_text(link,encoding='utf8')
                (ROOT/'公网测试二维码.png').write_bytes(core.qr(link))
                print('Test URL:',link,flush=True)
                print('Ctrl+C to close. Keep this computer online.',flush=True)
            elif 'Registered tunnel' in line:
                print('Connected',flush=True)
            elif ' ERR ' in line or not trial:
                print(line.strip()[:350],flush=True)
    finally:
        if proc.poll() is None:
            proc.terminate()
        proc.wait()
        listener.close()
    if limited:
        print('Cloudflare HTTP 429. Try again later.',flush=True)
        raise SystemExit(29)
    if not trial:
        raise SystemExit('Tunnel did not start')

if __name__=='__main__':
    run()
