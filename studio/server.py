"""柿子小狗贺卡 · 单机及局域网体验版。运行目录限定在项目中。"""
import base64
import hmac
import io
import json
import mimetypes
import os
import re
import secrets
import socket
import sqlite3
import sys
import threading
import time
from contextlib import closing
from datetime import datetime
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'.runtime'/'lib'))
from PIL import Image, ImageDraw, ImageFont
from reportlab.graphics.barcode import qrencoder

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'studio'
UI = ROOT / 'frontend'
DATA = ROOT / 'data'
PORT = 5218
LAN = next((x for x in socket.gethostbyname_ex(socket.gethostname())[2]
            if re.match(r'^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)',x)), '127.0.0.1')
PUBLIC = f'http://{LAN}:{PORT}'
HOSTS = {f'{ip}:{PORT}' for ip in ('localhost','127.0.0.1',LAN)}
FONT = Path(os.getenv('LOCALAPPDATA',''))/'Microsoft/Windows/Fonts/HYLeMiaoTiW.ttf'
SESSIONS = {}
ATTEMPTS = {}
KEY = r'[A-Za-z0-9_-]{24}'
EMPTY = dict(name='', sender='', message='', photos=['',''])
META = 'id,number,edit,view,kind,locked,disabled,rev,updated,recipient,live is not null as published'
FILES = {'/'+f: APP/f for f in ['style.css','app.js','hero.svg']}
FILES.update({'/'+f:UI/f for f in ['card.css','card.js','lettering.js']})
FILES.update({'/图片素材/'+f+'.png':ROOT/'图片素材'/(f+'.png')
              for f in ['0-1','1-1','6-1','7-1','7-2','7-3','7-4','7-5','按钮样式']})

def connect():
    db=sqlite3.connect(DATA/'cards.sqlite3',timeout=10)
    db.row_factory=sqlite3.Row
    return db

def setup(merchant=True):
    DATA.mkdir(parents=True,exist_ok=True)
    with closing(connect()) as db:
        db.execute('''create table if not exists orders (
           id integer primary key autoincrement, number text unique not null,
           edit text unique not null, view text unique not null, kind text not null,
           draft text not null, live text, locked integer default 0, disabled integer default 0,
           rev integer default 1, updated text not null, recipient text default '')''')
        db.commit()
    if not merchant:
        return
    pw=DATA/'商家登录码.txt'
    if not pw.exists():
        pw.write_text(secrets.token_hex(6),encoding='utf-8')
    return pw.read_text(encoding='utf-8').strip()

def qr(url):
    code=qrencoder.QRCode(None,qrencoder.QRErrorCorrectLevel.M)
    code.addData(url)
    code.make()
    size=code.getModuleCount()+8
    image=Image.new('RGB',(size,size),'white')
    for y,row in enumerate(code.modules):
        for x,dark in enumerate(row):
            if dark:
                image.putpixel((x+4,y+4),(54,33,17))
    out=io.BytesIO()
    image.resize((size*10,size*10),Image.Resampling.NEAREST).save(out,'PNG')
    return out.getvalue()

def data_uri(data,fmt):
    return 'data:image/'+fmt+';base64,'+base64.b64encode(data).decode()

def greeting(name):
    if not FONT.exists() or not name:
        return None
    font=ImageFont.truetype(str(FONT),160)
    text='Hi,\u2009'+name
    x,y,w,h=font.getbbox(text,stroke_width=2)
    img=Image.new('RGBA',(w-x+16,h-y+16))
    ImageDraw.Draw(img).text((8-x,8-y),text,font=font,fill='#fb7b0b',stroke_width=2)
    buf=io.BytesIO()
    img.save(buf,'PNG')
    return dict(name=name,src=data_uri(buf.getvalue(),'png'))

def card_html(content):
    config=dict(content, message=content['message'].splitlines(), greeting=greeting(content['name']))
    js=json.dumps(config,ensure_ascii=True).replace('<',r'\u003c')
    page=(UI/'index.html').read_text(encoding='utf8')
    page=page.replace('<script src="content.js"></script>','<script>const birthday='+js+';</script>')
    page=page.replace('<head>','<head><base href="/">')
    page=page.replace('src="../图片素材/7.png"','').replace('在生日气球前比心','生日照片一').replace('抱着星星的生日合照','生日照片二')
    return page.replace('世界上多了一个笑起来像小太阳一样的女孩','世界上多了一个笑起来像小太阳的你').replace('做一只无忧无虑的小露猪～','做自由自在、无忧无虑的自己～')

def sample_html():
    return card_html(dict(name='小橘子',sender='柿子小狗',
                          message='新的一岁\n愿你被温柔环绕\n有热爱可追\n有美梦可期\n每一天都有小惊喜\n愿你岁岁平安，年年欢喜',
                          photos=['/图片素材/7-2.png','/图片素材/6-1.png']))

class Problem(Exception):
    def __init__(self,message,status=400):
        self.status=status
        super().__init__(message)

def clean(body,publish):
    result={}
    for field,limit in [('name',12),('sender',16),('message',180)]:
        s=body.get(field,'')
        if not isinstance(s,str) or len(s)>limit or ('\n' in s and field!='message'):
            raise Problem('请检查姓名、署名和寄语的长度')
        result[field]=s.strip()
    photos=body.get('photos')
    if not isinstance(photos,list) or len(photos)!=2:
        raise Problem('请添加两张照片')
    result['photos']=[]
    for src in photos:
        if src=='':
            result['photos'].append('')
            continue
        try:
            if not src.startswith('data:image/jpeg;base64,') or len(src)>2200000:
                raise ValueError()
            raw=base64.b64decode(src.split(',')[1],validate=True)
            with Image.open(io.BytesIO(raw),formats=['JPEG']) as img:
                if img.size!=(1080,630):
                    raise ValueError()
                img.load()
            result['photos'].append(src)
        except Exception:
            raise Problem('照片格式不正确，请重新上传并裁剪')
    if publish and (not all(photos) or not result['name'] or not result['message']):
        raise Problem('请先填写收礼人、两张照片和生日寄语')
    return result

def stamp():
    return datetime.now().strftime('%Y-%m-%d %H:%M')

def new_order(db,number,kind,data,publish=False):
    number=number.strip() if isinstance(number,str) else ''
    if len(number)>32:
        raise Problem('订单号最多 32 个字符')
    number=number or datetime.now().strftime('BD%y%m%d')+secrets.token_hex(3).upper()
    draft=json.dumps(data,ensure_ascii=False)
    edit=secrets.token_urlsafe(18)
    db.execute('''insert into orders(number,edit,view,kind,draft,live,locked,updated,recipient)
      values(?,?,?,?,?,?,?,?,?)''',(number,edit,secrets.token_urlsafe(18),kind,draft,
      draft if publish else None,int(publish),stamp(),data['name']))
    return edit

def order(db,token,field='edit'):
    r=db.execute('select * from orders where '+field+'=?',(token,)).fetchone()
    if not r:
        raise Problem('找不到这张贺卡，请检查链接',404)
    return r

def details(r,staff):
    if r['disabled'] and not staff:
        raise Problem('这张贺卡已停用，请联系商家',403)
    obj={k:r[k] for k in ('number','rev','locked','disabled','edit','kind','updated')}
    obj['view']=r['view'] if r['live'] else ''
    if not r['locked'] or staff:
        obj['data']=json.loads(r['draft'])
    return obj

class Handler(BaseHTTPRequestHandler):
    def log_request(self,code='-',size='-'):
        pass

    def send(self,data,ctype='application/json; charset=utf-8',code=200,cookie=None):
        if isinstance(data,dict):
            data=json.dumps(data,ensure_ascii=False)
        if isinstance(data,str):
            data=data.encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type',ctype)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('X-Frame-Options','SAMEORIGIN')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Robots-Tag','noindex, nofollow')
        if cookie:
            self.send_header('Set-Cookie','studio='+cookie+'; Path=/; HttpOnly; SameSite=Strict')
        self.end_headers()
        if self.command!='HEAD':
            self.wfile.write(data)

    def dispatch(self):
        host=self.headers.get('Host')
        if host not in HOSTS:
            raise Problem('无效的访问地址',403)
        path=unquote(urlsplit(self.path).path)
        cookies=SimpleCookie(self.headers.get('Cookie',''))
        session=cookies['studio'].value if 'studio' in cookies else ''
        local=self.client_address[0]=='127.0.0.1' and host.split(':')[0] in ('localhost','127.0.0.1')
        admin=(local and not session) or SESSIONS.get(session,0)>time.time()
        if self.command=='POST':
            if self.headers.get('Origin')!='http://'+host or self.headers.get_content_type()!='application/json':
                raise Problem('请在原页面操作',403)
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=5000000:
                raise Problem('请求大小不合适')
            body=json.loads(self.rfile.read(size))
            if not isinstance(body,dict):
                raise Problem('数据格式错误')
            if path=='/api/login':
                ip=self.client_address[0]
                now=time.time()
                tries=[t for t in ATTEMPTS.get(ip,[]) if now-t<60]
                if len(tries)>=8:
                    raise Problem('尝试次数过多，请稍后再试',429)
                if not hmac.compare_digest(str(body.get('code','')).strip().encode(),PASSWORD.encode()):
                    ATTEMPTS[ip]=tries+[now]
                    raise Problem('登录码不正确')
                key=secrets.token_urlsafe(30)
                SESSIONS[key]=now+3600*12
                return self.send({'ok':True},cookie=key)
            if path=='/api/logout':
                SESSIONS.pop(session,None)
                return self.send({'ok':True},cookie='locked')
            with closing(connect()) as db:
                with db:
                    db.execute('begin immediate')
                    obj=self.update(db,path,body,admin)
                return self.send(obj)
        if path in FILES:
            f=FILES[path]
            return self.send(f.read_bytes(),mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
        if path=='/sample' and not (ROOT/'生日贺卡.html').is_file():
            return self.send(sample_html(),'text/html; charset=utf-8')
        if path=='/sample':
            return self.send((ROOT/'生日贺卡.html').read_bytes(),'text/html; charset=utf-8')
        if path in ['/','/make','/admin'] or re.fullmatch(r'/(edit|staff)/'+KEY,path):
            return self.send((APP/'index.html').read_bytes(),'text/html; charset=utf-8')
        if path=='/api/info':
            return self.send(dict(public=PUBLIC,admin=admin,local=local))
        if re.fullmatch(r'/qr/(view|edit)/'+KEY,path):
            return self.send(qr(PUBLIC+path[3:]),'image/png')
        with closing(connect()) as db:
            if path=='/api/orders':
                if not admin:
                    raise Problem('请登录商家后台',401)
                rows=db.execute('select '+META+' from orders order by updated desc,id desc')
                return self.send({'orders':[dict(r) for r in rows]})
            if re.fullmatch('/api/(edit|staff)/'+KEY,path):
                staff=path.startswith('/api/staff/')
                if staff and not admin:
                    raise Problem('请登录商家后台',401)
                return self.send(details(order(db,path.split('/')[-1]),staff))
            if re.fullmatch('/(view|preview|check)/'+KEY,path):
                _,mode,token=path.split('/')
                r=order(db,token,'view' if mode=='view' else 'edit')
                if mode=='check' and not admin:
                    raise Problem('请登录商家后台',401)
                if mode!='check' and r['disabled']:
                    raise Problem('这张贺卡已停用',403)
                content=r['live'] if mode=='view' or (mode=='preview' and r['locked']) else r['draft']
                if not content:
                    raise Problem('这张贺卡还未发布',404)
                return self.send(card_html(json.loads(content)),'text/html; charset=utf-8')
        raise Problem('页面不存在',404)

    @staticmethod
    def update(db,path,body,admin):
        if path=='/api/create' and admin:
            kind='商家代做' if body.get('kind')=='staff' else '客户自助'
            return details(order(db,new_order(db,body.get('number'),kind,EMPTY)),True)
        if path=='/api/manage' and admin:
            r=order(db,body.get('edit',''))
            action=body.get('action')
            if action=='delete':
                db.execute('delete from orders where id=?',(r['id'],))
            elif action in ('enable','disable','unlock'):
                locked=0 if action=='unlock' else r['locked']
                disabled=r['disabled'] if action=='unlock' else int(action=='disable')
                db.execute('update orders set locked=?,disabled=?,rev=rev+1,updated=? where id=?',
                           (locked,disabled,stamp(),r['id']))
            else:
                raise Problem('操作无效')
            return {'ok':True}
        if path=='/api/save':
            staff=body.get('staff') is True
            if staff and not admin:
                raise Problem('请登录商家后台',401)
            publish=body.get('publish') is True
            token=body.get('edit')
            if token:
                r=order(db,token)
                if r['disabled'] or (r['locked'] and not staff):
                    raise Problem('当前订单已锁定或停用，请刷新页面')
                if r['rev']!=body.get('rev'):
                    raise Problem('内容已经在其他页面更新，请刷新后再操作',409)
            content=clean(body.get('data',{}),publish)
            if not token:
                token=new_order(db,'','客户自助',content,publish)
            else:
                raw=json.dumps(content,ensure_ascii=False)
                db.execute('''update orders set draft=?,live=?,locked=?,rev=rev+1,
                      recipient=?, updated=? where edit=?''',
                      (raw, raw if publish else r['live'],1 if publish else r['locked'],
                       content['name'],stamp(),token))
            return details(order(db,token),staff)
        raise Problem('需要商家权限',403)

    def do_GET(self):
        try:
            self.dispatch()
        except Problem as e:
            if self.path.startswith('/api/'):
                self.send({'error':str(e)},code=e.status)
            else:
                self.send(str(e),'text/plain; charset=utf-8',e.status)
        except sqlite3.IntegrityError:
            self.send({'error':'订单号已经存在，请换一个订单号'},code=409)
        except (ValueError, TypeError, AttributeError):
            self.send({'error':'数据格式不正确'},code=400)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception:
            import traceback
            traceback.print_exc()
            self.send({'error':'服务暂时不可用'},code=500)
    do_POST=do_HEAD=do_GET

if __name__=='__main__':
    PASSWORD=setup()
    server=ThreadingHTTPServer(('127.0.0.1',PORT),Handler)
    if LAN!='127.0.0.1':
        network=ThreadingHTTPServer((LAN,PORT),Handler)
        threading.Thread(target=network.serve_forever,daemon=True).start()
    for route,title in [('make','客户自助制作'),('admin','商家管理')]:
        (ROOT/(title+'二维码.png')).write_bytes(qr(PUBLIC+'/'+route))
    print(f'Admin http://127.0.0.1:{PORT}/admin\nMake {PUBLIC}/make\nCtrl+C to stop.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
