import sys,time; sys.path.insert(0,'/home/claude/work'); from sc import *
ok=[];bad=[]
def ck(n,v): (ok if v else bad).append(n); print('ok ' if v else 'BAD',n,flush=True)
ON="!document.getElementById('movie').hidden"; CLS="document.documentElement.className"; T="document.querySelector('#movie video').currentTime"
def wait(pg,js,t=30):
    t0=time.time()
    while time.time()-t0<t:
        if pg.evaluate(js): return True
        time.sleep(.1)
    return False
def go(p,w=1536,h=730,url='/index.html',route=None,**k):
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=[a for a in ARGS if 'autoplay' not in a]); c=b.new_context(viewport={'width':w,'height':h},**k); pg=c.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    if route: pg.route(*route)
    pg.goto(f'http://127.0.0.1:{port}{url}'); return b,pg
port=serve()
with sync_playwright() as p:
    b,pg=go(p); ck('start screen asks',wait(pg,"!document.getElementById('start').hidden",10)); pg.click('#start-on'); ck('film plays with sound',wait(pg,f'{ON}&&{T}>.3',15) and not pg.evaluate("document.querySelector('#movie video').muted")); ck('captions show',wait(pg,"document.getElementById('film-say').className.startsWith('on')",8)); ck('page behind is out of reach',pg.evaluate("document.querySelector('main').inert&&document.querySelector('header').inert"))
    pg.click('#movie-sound'); time.sleep(.3); ck('sound off',pg.evaluate("document.querySelector('#movie video').muted&&document.getElementById('movie-sound').textContent==='Sound on'")); pg.click('#movie-sound'); a=pg.evaluate(T); time.sleep(.6); ck('still running with sound',pg.evaluate(T)>a or not pg.evaluate(ON))
    ck('ends into the live opening',wait(pg,f'!({ON})&&{CLS}.includes("opening")',45)); ck('voice is on after it',pg.get_attribute('#speaker','aria-pressed')=='true'); ck('then the page',wait(pg,f'!{CLS}.includes("opening")&&!document.querySelector("main").inert',40)); ck('it speaks on the first page',wait(pg,"document.getElementById('caption').classList.contains('on')",10)); ck('words show',wait(pg,"document.querySelector('.hero').classList.contains('on')",10))
    pg.evaluate("document.getElementById('again').click()"); ck('watch again',wait(pg,f'{ON}&&{T}>.2&&{T}<4',10)); ck('remembers sound',pg.evaluate("!document.querySelector('#movie video').muted")); pg.keyboard.press('Escape'); ck('escape skips to the page',wait(pg,f'!({ON})&&!{CLS}.includes("opening")',5)); ck('no errors',not pg.errs); print(pg.errs); b.close()
    b,pg=go(p); wait(pg,"!document.getElementById('start').hidden"); pg.click('#start-off'); wait(pg,f'{T}>.2'); ck('enter without sound is silent',pg.evaluate("document.querySelector('#movie video').muted")); pg.click('#movie-skip'); ck('skip button',wait(pg,f'!({ON})&&!{CLS}.includes("cinema")',5)); wait(pg,f'{CLS}.includes("gl")',40); ck('skipping the film still gives the glass break',wait(pg,f'{CLS}.includes("opening")&&document.getElementById("caption").classList.contains("on")',20)); ck('silent but captioned',pg.text_content('#break-sound')=='Sound on'); pg.click('#break-skip'); time.sleep(1); ck('second skip lands on the page',pg.evaluate(f'!{CLS}.includes("opening")&&scrollY<5&&getComputedStyle(document.getElementById("break-row")).display==="none"')); ck('no errors after skip',not pg.errs); ck('and the voice stays off',pg.get_attribute('#speaker','aria-pressed')=='false'); b.close()
    b,pg=go(p); wait(pg,"!document.getElementById('start').hidden"); pg.mouse.move(700,300); pg.mouse.wheel(0,200); ck('wheel leaves the film',wait(pg,f'!({ON})',5)); b.close()
    b,pg=go(p,route=('**/film/*',lambda r:r.abort())); ck('no film file: goes on',wait(pg,f'!({ON})',12)); ck('and the live opening plays',wait(pg,f'{CLS}.includes("gl")',40)); ck('no script errors',not pg.errs); b.close()
    b,pg=go(p,reduced_motion='reduce'); time.sleep(2); ck('calm: no film',not pg.evaluate(ON)); b.close()
    b,pg=go(p,url='/index.html#work'); time.sleep(2); ck('link to a section: no film',not pg.evaluate(ON)); b.close()
    b,pg=go(p,390,844,has_touch=True,is_mobile=True,device_scale_factor=2); ck('phone start',wait(pg,"!document.getElementById('start').hidden",15)); pg.screenshot(path='/home/claude/work/n/phone_start.png'); pg.tap('#start-on'); ck('phone film',wait(pg,f'{ON}&&{T}>.3',15)); ck('phone gets the tall one',pg.evaluate("document.querySelector('#movie video').currentSrc.includes('tall')")); time.sleep(.5); pg.screenshot(path='/home/claude/work/n/phone_film.png'); pg.evaluate("document.getElementById('movie').dispatchEvent(new Event('touchmove'))"); ck('swipe leaves the film',wait(pg,f'!({ON})',3)); b.close()
print(len(ok),'ok',len(bad),'bad',bad)
