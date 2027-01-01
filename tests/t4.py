# The glass break: sound, captions, blows, burst, and every way out of it
import sys,time; sys.path.insert(0,'/home/claude/work'); from sc import *
ok=[];bad=[]
def ck(n,v): (ok if v else bad).append(n); print('ok ' if v else 'BAD',n,flush=True)
def wait(pg,js,t=30):
    t0=time.time()
    while time.time()-t0<t:
        if pg.evaluate(js): return True
        time.sleep(.05)
    return False
OP="document.documentElement.classList.contains('opening')"; port=serve(sys.argv[1] if len(sys.argv)>1 else '/home/claude/site2')
def go(p,w=1366,h=768,**k):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=[a for a in ARGS if 'autoplay' not in a]); c=b.new_context(viewport={'width':w,'height':h},**k); pg=c.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e)[:200])); pg.on('console',lambda m:pg.errs.append(m.text[:200]) if m.type=='error' else None); pg.goto(f'http://127.0.0.1:{port}/index.html#debug'); wait(pg,"!!window.__site?.booted||!document.getElementById('start').hidden",60); return b,pg
with sync_playwright() as p:
    b,pg=go(p); wait(pg,"!!window.__site?.booted",90); pg.evaluate("__site.lightsOn()"); time.sleep(.5); pg.click('#speaker'); ck('voice is on',pg.evaluate('__site.voice.on')); time.sleep(.3); pg.evaluate("document.getElementById('again').click()"); wait(pg,"!document.getElementById('movie').hidden",8); time.sleep(1); pg.click('#movie-skip'); ck('opening runs after the film is skipped',wait(pg,OP+"&&__site.intro.t>0",30)); ck('the recording plays',wait(pg,'!!__site.tape.src',12)); ck('first words',wait(pg,"/You are still there|Only this glass/.test(document.getElementById('caption').textContent)",6))
    a=pg.evaluate('__site.intro.t'); time.sleep(1.2); d=pg.evaluate('__site.intro.t')-a; ck(f'clock follows the sound ({d:.2f}s in about 1.2)',.9<d<2.2)
    pg.click('#break-sound'); time.sleep(.4); ck('sound off stops it',not pg.evaluate('!!__site.tape.src||__site.voice.on')); pg.click('#break-sound'); ck('sound on joins again',wait(pg,'!!__site.tape.src',3)); ck('blow leaves cracks',wait(pg,'__site.intro.marks>=1&&__site.film.glass.live',12)); ck('developer is heard',wait(pg,"document.getElementById('caption').textContent.startsWith('Abhishek')",12)); ck('bursts',wait(pg,'__site.intro.marks>=6',30)); ck('name arrives',wait(pg,"__site.intro.marks>=7",10)); ck('ends by itself',wait(pg,'!'+OP,20)); ck('glass is gone',not pg.evaluate('__site.film.glass.live')); ck('then it speaks on the first page',wait(pg,"document.getElementById('caption').textContent.includes('nothing between us')",12)); ck('no errors',not pg.errs); print(pg.errs)
    pg.evaluate("document.getElementById('again').click()"); wait(pg,"!document.getElementById('movie').hidden",5); pg.click('#movie-skip'); ck('watch again gives the break again',wait(pg,OP+"&&__site.intro.marks>=1",25)); pg.mouse.move(600,300); pg.mouse.wheel(0,200); ck('scrolling leaves it',wait(pg,'!'+OP,4)); ck('and the sound with it',not pg.evaluate('!!__site.tape.src')); ck('header is back',wait(pg,"+getComputedStyle(document.querySelector('header')).opacity>.95",4)); ck('still no errors',not pg.errs); b.close()
    b,pg=go(p,390,844,has_touch=True,is_mobile=True,device_scale_factor=2); wait(pg,"!!window.__site?.booted",90); wait(pg,"__site.intro.marks>=1",40); ck('phone: caption and buttons apart',pg.evaluate("(()=>{const a=document.getElementById('caption').getBoundingClientRect(),b=document.getElementById('break-row').getBoundingClientRect();return a.bottom<=b.top&&b.left>=0&&b.right<=innerWidth&&a.left>=0&&a.right<=innerWidth})()")); pg.tap('#break-skip'); ck('phone: skip',wait(pg,'!'+OP,4)); ck('phone: no errors',not pg.errs); b.close()
print(len(ok),'ok',len(bad),'bad',bad)
