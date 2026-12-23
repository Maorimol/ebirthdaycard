import sys,io,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'studio'))
import trial as T
from tempfile import TemporaryDirectory
from PIL import Image
with TemporaryDirectory(dir=T.ROOT) as tmp:
 T.TEST_DIR=T.Path(tmp)
 app=T.Trial('https://local-test.trycloudflare.com')
 def call(p,body=None,expected=200):
    raw=json.dumps(body).encode()
    result=[]
    b=app(dict(HTTP_HOST=app.host,HTTP_ORIGIN=app.url,PATH_INFO=p.encode().decode('latin1'),REQUEST_METHOD='POST' if body else 'GET',CONTENT_TYPE='application/json',CONTENT_LENGTH=str(len(raw)),**{'wsgi.input':io.BytesIO(raw)}),lambda code,headers:result.append(code))[0]
    assert int(result[0][:3])==expected,(p,result)
    return b
 for p in ['/admin','/api/orders','/data/cards.sqlite3','/studio/server.py','/图片素材/7.png','/api/login']:call(p,expected=404)
 call('/api/create',{'kind':'self'},405)
 call('/make');call('/sample');call('/图片素材/7-2.png')
 pic=io.BytesIO();Image.new('RGB',(1080,630),'orange').save(pic,'JPEG')
 data={'name':'test','message':'Happy birthday','photos':[T.core.data_uri(pic.getvalue(),'jpeg')]*2}
 draft=json.loads(call('/api/save',{'data':data}))
 call('/preview/'+draft['edit'])
 payload={'data':data,'edit':draft['edit'],'rev':1,'publish':True}
 sent=json.loads(call('/api/save',payload));assert sent['view'] and 'data' not in sent
 page=call('/view/'+sent['view']);assert b'Happy birthday' in page and sent['edit'].encode() not in page
 call('/api/save',payload,400);call('/qr/view/'+sent['view'])
 print('OK: public endpoints, isolated uploads, preview, lock, share and QR')
