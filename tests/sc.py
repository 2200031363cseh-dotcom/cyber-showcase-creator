# usage: sc.py 1536x730 tag name[@sec],name,...   : stand in each scene and take its picture
import sys,time,http.server,threading,socketserver,functools
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
def serve(d='/home/claude/site2'):
    H.extensions_map={**H.extensions_map,'.js':'text/javascript','.webp':'image/webp','.avif':'image/avif'}
    s=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=d)); s.daemon_threads=True; threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_address[1]
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--hide-scrollbars']
def page(p,w,h,port,url='/index.html#debug',**k):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); c=b.new_context(viewport={'width':w,'height':h},**k); pg=c.new_page(); pg.errs=[]
    pg.on('console',lambda m:(pg.errs.append(m.text[:900]),print('LOG',m.text[:900])) if m.type in('error','warning') and 'GPU stall' not in m.text and 'favicon' not in m.text else None); pg.on('pageerror',lambda e:(pg.errs.append(str(e)),print('ERR',(e.stack or str(e))[:900])))
    pg.goto(f'http://127.0.0.1:{port}{url}'); return b,pg
def ready(pg,t=90):
    t0=time.time()
    while time.time()-t0<t and not pg.evaluate('!!window.__site?.booted'): time.sleep(.3)
    return time.time()-t0
if __name__=='__main__':
    w,h=map(int,sys.argv[1].split('x')); tag=sys.argv[2]; names=sys.argv[3].split(',')
    with sync_playwright() as p:
        b,pg=page(p,w,h,serve(),has_touch=w<800,is_mobile=w<800); print('ready',round(ready(pg),1)); pg.evaluate("window.requestAnimationFrame=()=>0;__site.lightsOn()"); time.sleep(.3)
        for q in names:
            n,_,s=q.partition('@'); t=time.time(); pg.evaluate("async([n,s])=>{await __site.at(n,s)}",[n,float(s or 1.6)]); time.sleep(1.5); pg.screenshot(path=f'/home/claude/work/n/{tag}_{q}.jpg',type='jpeg',quality=88); print(q,round(time.time()-t,1))
        b.close()
