import sys,time,subprocess,shutil,socket,threading,http.server,socketserver,functools; sys.path.insert(0,'/home/claude/work'); from sc import *
LOG=[]
class C(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def end_headers(s): s.send_header('Access-Control-Allow-Origin','*'); super().end_headers()
    def do_GET(s): LOG.append(s.path); super().do_GET()
def srv(d):
    s=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(C,directory=d)); s.daemon_threads=True; threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_address[1]
good=srv('/home/claude/work/pages'); empty=srv('/home/claude/work/n'); hang=socket.socket(); hang.bind(('127.0.0.1',0)); hang.listen(50)
D='/home/claude/work/deploy-next/site'; src=open(D+'/index.html').read(); REAL='https://2200031363cseh-dotcom.github.io'
def wait(pg,js,t=30):
    t0=time.time()
    while time.time()-t0<t:
        if pg.evaluate(js): return round(time.time()-t0,1)
        time.sleep(.1)
    return False
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
    for name,port in (('github ok',good),('github down',1),('github hangs',hang.getsockname()[1]),('files missing',empty)):
        T=f'/home/claude/work/n/far'; shutil.rmtree(T,ignore_errors=True); shutil.copytree(D,T); open(T+'/index.html','w').write(src.replace(REAL+'/cyber-showcase-creator/v3/',f'http://127.0.0.1:{port}/v3/').replace(REAL,f'http://127.0.0.1:{port}')); home=serve(T); LOG.clear()
        c=b.new_context(viewport={'width':1366,'height':768}); pg=c.new_page(); pg.add_init_script("window.MADE=0;window.SPOKE=0;const go=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer?.sampleRate===22050)MADE++;return go.apply(this,a)};const sp=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis.speak=(u)=>{SPOKE++;sp(u)}"); err=[]; pg.on('pageerror',lambda e:err.append(str(e)[:150])); pg.on('console',lambda m:err.append(m.text[:160]) if m.type=='error' and ('Content Security' in m.text or 'CORS' in m.text) else None); got=[]; pg.on('response',lambda r:got.append(r.url) if r.ok else None)
        pg.goto(f'http://127.0.0.1:{home}/index.html#debug'.replace('#debug','')); wait(pg,"!document.getElementById('start').hidden",20); pg.click('#start-on'); f=wait(pg,"document.querySelector('#movie video').currentTime>.6",20); s=pg.evaluate("document.querySelector('#movie video').currentSrc"); pg.click('#movie-skip') if pg.evaluate("!document.getElementById('movie').hidden") else None
        g=wait(pg,"document.documentElement.className.includes('gl')",120); br=wait(pg,"document.documentElement.classList.contains('opening')&&document.getElementById('caption').classList.contains('on')",30); time.sleep(3); pg.evaluate("document.getElementById('break-skip').click()"); time.sleep(.6); pg.click('#meet'); pg.fill('#ask input','why should i hire him'); pg.keyboard.press('Enter'); q=wait(pg,"document.querySelector('#log').lastElementChild?.textContent.startsWith('Because')",15); pg.fill('#ask input','tell me about his splunk work'); pg.keyboard.press('Enter'); mv=wait(pg,'MADE>0',25); time.sleep(3)
        pg.click('#leave'); pg.evaluate("document.documentElement.style.scrollBehavior='auto'")
        for id in ('astragate','neuroqueue','keys'): pg.evaluate(f"document.getElementById('{id}').scrollIntoView()"); time.sleep(2.5)
        far=[u for u in got if f':{port}/' in u]; near=[u.split('/',3)[3] for u in got if f':{home}/' in u and any(k in u for k in('film/open','voice/','models/'))]
        print(f'{name}: film after {f}s from {"github" if f":{port}/" in s else "render"}; 3D after {g}s; glass break {'yes' if br is not False else 'NO'}; answer {q}s; made-up answer in robot voice {'after %ss'%mv if mv is not False else 'NO'}, browser voice used {pg.evaluate('SPOKE')} times; heavy files from github {len(far)}, from render {len(near)}; errors {err}',flush=True); c.close()
    b.close()
