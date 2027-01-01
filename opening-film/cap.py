# usage: cap.py KIND f0 f1 [step]   frames at 24 a second -> lay/KIND_NNN_i.jpg
import sys,base64,time; sys.path.insert(0,'/home/claude/work'); from sc import *
k,f0,f1=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); st=int(sys.argv[4]) if len(sys.argv)>4 else 1
with sync_playwright() as p:
    b,pg=page(p,1600,900,serve('/home/claude'),'/work/cine/cap.html'); t=time.time()
    while not pg.evaluate('!!window.ready') and time.time()-t<90: time.sleep(.3)
    print('ready',round(time.time()-t,1))
    for f in range(0,f1+1):
        if f<f0 or (f-f0)%st: continue
        t=time.time(); r=pg.evaluate('([k,t])=>shoot(k,t)',[k,f/24]); 
        if f>=f0 and (f-f0)%st==0:
            for i,s in enumerate(r): open(f'/home/claude/work/cine/lay/{k}_{f:03d}_{i}.jpg','wb').write(base64.b64decode(s.split(',')[1]))
            print(k,f,round(time.time()-t,1),flush=True)
    b.close()
