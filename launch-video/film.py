from roll import *; from plan import *
T={n:(a,b) for n,a,b in SHOTS}; N=lambda n:round((T[n][1]-T[n][0])*FPS); only=sys.argv[1:]
with sync_playwright() as p:
    r=Roll(p); js=r.js; mood=lambda m:js("m=>{__site.voice.mood=m}",m); want=lambda n:not only or n in only
    js("()=>{window.BUSY=false; Object.defineProperty(__site.voice,'busy',{get:()=>window.BUSY,configurable:true})}"); shot=lambda n,**k:r.shoot(n,N(n),vt=T[n][0],**k)
    if want('intro'):
        js("()=>{const S=__site;scrollTo(0,0);S.beats[0].el.classList.remove('on');Object.assign(S.intro,{on:true,t:0,marks:0,since:0,line:null});S.film.glass.reset();S.now.text=-2;document.documentElement.classList.add('opening')}"); mood('cold'); js("()=>document.head.insertAdjacentHTML('beforeend','<style>#caption,#break-row{visibility:hidden!important}</style>')")
        shot('intro')
    if want('lock'):
        r.go('lock'); mood('cold'); r.run(.35)
        shot('lock',each=lambda f:js("()=>__site.turned(1)") if f==44 else None); js("()=>__site.turned(0)")
    if want('cage'):
        r.go('out'); mood('angry'); r.run(1.6); shot('cage',each=lambda f:js("()=>__site.toBeat('cage')") if f==5 else None)
    if want('index'):
        r.go('index'); mood('angry'); r.run(.5); shot('index',each=lambda f:js("i=>__site.choosePick(i)",(f//6)%8) if f%6==0 else None)
    for n in ['astragate','neuroqueue','redline','assistant','pocketful','ghost','virus','cyberlock']:
        if want(n): r.go(n); r.run(.62); js("n=>{const b=document.querySelector('#'+n+' .act');b&&b.click()}",n); shot(n)
    if want('eyes'):
        r.go('eyes'); mood('cold'); js("()=>__site.chooseBug(0)"); r.run(.35); shot('eyes',each=lambda f:js("i=>__site.chooseBug(i)",f//32) if f in(32,64) else None)
    if want('keys'):
        r.go('keys'); mood('angry'); r.run(.35); shot('keys',each=lambda f:js("i=>document.querySelectorAll('#keys-list button')[i].click()",f//9) if f%9==0 and f<90 else None)
    if want('apart'):
        r.go('study'); mood('angry'); r.run(1.4); shot('apart',each=lambda f:js("()=>__site.toBeat('apart')") if f==3 else None)
    if want('talk'):
        r.go('hero'); mood('cold'); r.run(1.6); Q='Why should I hire him?'
        def e(f):
            if f==4: js("()=>{BUSY=true;__site.chat.show();document.querySelector('#log').replaceChildren()}")
            if f==38: js("BUSY=false")
            if 42<=f<=42+len(Q)*1.35+2: js("t=>{document.querySelector('#ask input').value=t}",Q[:int((f-41)/1.35)])
            if f==77: js("()=>{const i=document.querySelector('#ask input'),q=i.value;i.value='';__site.chat.ask(q)}")
            if f==86: js("()=>{BUSY=true;__site.voice.mood='angry'}")
        shot('talk',each=e); js("()=>{BUSY=false;__site.chat.hide()}")
    if want('shake'):
        r.go('ranks'); r.run(.3); r.go('shake'); js("()=>{document.head.insertAdjacentHTML('beforeend','<style>a.mail,a[href^=\"tel:\"]{display:none!important}</style>')}"); mood('angry'); r.run(.5); shot('shake')
    if want('end'):      # the dark figure that comes slowly closer behind the end card
        r.go('hero'); js("()=>{const S=__site;scrollTo(0,0);const st=document.createElement('style');st.textContent='header,#dock,#reel,.beat,#back,#chat{visibility:hidden!important}';document.head.append(st);Object.assign(S.intro,{on:true,t:0,marks:0,since:0,line:null});S.film.glass.reset();S.now.text=-2;document.documentElement.classList.add('opening')}"); mood('whisper'); r.run(.5)
        r.shoot('end',144,vt=60.5,each=lambda f:js("t=>{__site.intro.t=t-1/24}",.62+.70*(f/143)))
    print('errors',r.err); r.b.close()
