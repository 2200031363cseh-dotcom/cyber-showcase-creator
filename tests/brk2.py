# usage: brk2.py WxH tag t1,t2,... [siteDir] : pictures of the live opening at given times
import sys,time; sys.path.insert(0,'/home/claude/work'); from sc import *
import cv2,numpy as np
w,h=map(int,sys.argv[1].split('x')); tag=sys.argv[2]; T=[float(x) for x in sys.argv[3].split(',')]; port=serve(sys.argv[4] if len(sys.argv)>4 else '/home/claude/site2')
with sync_playwright() as p:
    k=dict(has_touch=True,is_mobile=True) if w<600 else {}
    b,pg=page(p,w,h,port,**k); pg.evaluate("()=>{}"); ready(pg)
    pg.evaluate("""()=>{document.getElementById('start').hidden=true;const s=window.__site;window.requestAnimationFrame=()=>0;const m=document.getElementById('movie');m.hidden=true;document.documentElement.classList.remove('cinema');s.cineOff?.();Object.assign(s.intro,{on:true,t:0,marks:0,since:performance.now()+1e7});document.documentElement.classList.add('opening');s.film.glass.reset()}""")
    t=0; o=[]
    for q in T:
        while t<q-1e-6:
            d=min(1/24,q-t); t+=d; pg.evaluate("([d,l])=>{window.__site.intro.since=performance.now();window.__site.advance(d,d,l)}",[d,t>=q-1e-6])
        pg.screenshot(path=f'/home/claude/work/n/{tag}.png'); x=cv2.imread(f'/home/claude/work/n/{tag}.png'); cv2.putText(x,f'{q:.2f}',(10,h-14),0,.8,(255,255,255),2); o.append(x)
    b.close()
c=int(sys.argv[5]) if len(sys.argv)>5 else 3; W=int(sys.argv[6]) if len(sys.argv)>6 else 640
o=[cv2.resize(x,(W,W*h//w),interpolation=cv2.INTER_AREA) for x in o]
while len(o)%c: o.append(o[0]*0)
cv2.imwrite('/home/claude/work/m.jpg',np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]))
