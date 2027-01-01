import sys,re; sys.path.insert(0,'/home/claude/work/break'); import times as B
src=open('/home/claude/work/trailer/score.py').read(); src=src[:src.index('# ---------------------------------------------------- the film')]; END0=B.END
src=src.replace('from plan import *','END=%f'%(B.END+1.4)); exec(src)
V='/home/claude/work/break/vo/'
def plate(k=1.,d=.9): t=T(d); return sum(np.sin(2*np.pi*f*k*t+rs.rand()*6)*np.exp(-t/q)*a for f,q,a in((238,.10,1),(410,.12,.9),(655,.09,.8),(1010,.08,.65),(1560,.06,.5),(2380,.045,.4),(3650,.03,.3),(5400,.02,.2)))*.28
def ticks(d,n,p=1.6,lo=1500,hi=9000):           # glass giving way, splinter by splinter
    x=np.zeros(int(d*SR))
    for _ in range(n):
        i=int(rs.rand()**p*(d-.05)*SR); L=rs.uniform(.004,.03); t=T(L); y=(filt(nz(L),lo,hi)*np.exp(-t/(L*.18))+np.sin(2*np.pi*rs.uniform(2200,7200)*t)*np.exp(-t/(L*.3))*.7)*rs.uniform(.15,1)**2; x[i:i+len(y)]+=y
    return x
def hit(at,g,pan):
    put('fx',boom(1.3,135,42,13),at,.85*g,pan*.4,.35); put('fx',plate(rs.uniform(.9,1.1)),at,.75*g,pan,.45); t=T(.25); put('fx',filt(nz(.25),500,9000)*env(t,.0006,.022),at,.75*g,pan,.35); put('fx',ticks(.55,int(70*g+20)),at+.004,.62*g,pan,.35); put('fx',shards(.9,int(46*g),.5),at+.05,.16*g,pan*.8,.5)
# the room, and a heart
t=T(B.BURST-.05); a=sum(saw(f,t)*g for f,g in((36.7,.5),(55.1,.4),(73.6,.22),(110.2,.08))); a=filt(a,None,190)*np.minimum(1,t/.8)*(.55+.45*(t/B.BURST)); put('mus',a,0,.30,0,.2)
x=.15; gap=.95
while x<12.6:
    if not(11.25<x<12.9): put('mus',boom(.42,64,36,17),x,.34,0,.12); put('mus',boom(.36,58,35,17),x+.21,.19,0,.12)
    x+=gap; gap=max(.60,gap*.965)
put('mus',pad((26,33,38,39),11.2,420),0,.55,0,.4); put('fx',riser(1.9),8.25,.16,0,.3)
# creaks while it pushes, and while nothing happens
put('fx',ticks(1.9,90,.9),8.3,.34,.15,.35); put('fx',ticks(2.3,46,.8),10.9,.26,-.2,.5)
for i in range(7): d=rs.uniform(.10,.24); t=T(d); f=rs.uniform(260,520)*(1+.5*t/d); put('fx',filt(saw(f,t),240,2600)*np.sin(np.pi*t/d)*.16,8.4+i*.24,.5,rs.uniform(-.5,.5),.4)
for at,h,g in B.HITS: hit(at,g,{'L':.35,'R':-.35,'B':0}[h])
put('fx',plate(.8),B.HITS[-1][0]+.06,.5,.3,.5); put('mus',braam((26,27,33,38),1.3),B.HITS[-1][0],.35,0,.4)
# breath in, and it bursts
rv=shards(.8,120,.7)[::-1]*np.linspace(0,1,int(.8*SR))**2; put('fx',rv,B.BURST-.8,.20,0,.3); put('fx',riser(.75),B.BURST-.75,.34,0,.2)
b=B.BURST; put('fx',boom(2.6,150,30,8),b,1.25,0,.4); t=T(1.6); put('fx',filt(nz(1.6),300,11000)*env(t,.0008,.16),b,.85,-.25,.4); put('fx',filt(nz(1.6),500,12000)*env(t,.0008,.20),b+.006,.75,.25,.4); put('fx',plate(.75,1.3),b,.8,0,.5)
for p,d,o in((-.6,2.9,0),(.6,2.9,.03),(0,2.2,.12)): put('fx',shards(d,300,2.3),b+.02+o,.20,p,.5)
put('fx',ticks(2.6,260,2.2),b+.01,.42,0,.4); put('fx',whoosh(.8),b+.25,.5,-.4,.3); put('fx',whoosh(.7),b+.55,.4,.5,.3)
put('mus',braam((26,33,38,41),2.6),b+.02,.75,0,.45); o=b+1.90; put('fx',boom(2.2,120,33,9),o,.9,0,.35); put('mus',braam((22,34,38,46),2.8),o,.85,0,.5)
# voices
duck=np.zeros(N); jaw=np.zeros(N); G={'r1':.66,'r2':.9,'r3':1.08,'r4':1.1,'r5':1.15,'h1':.95,'h2':1.0,'h3':.95}
for k,at in B.SAYS:
    x,_=sf.read(V+k+'.wav'); x=resample_poly(x,2,1); g=G[k]; put('vo',x,at,g*1.1,-.05 if k[0]=='r' else .22,.12); i=int(at*SR); e=np.convolve(np.abs(x),np.ones(1200)/1200,'same'); e=e[:N-i]; duck[i:i+len(e)]=np.maximum(duck[i:i+len(e)],np.clip(e*g/.10,0,1))
    if k[0]=='r': jaw[i:i+len(e)]=np.maximum(jaw[i:i+len(e)],np.clip((e-.018)/.13,0,1))
dk=np.convolve(duck,np.ones(5000)/5000,'same'); ir=np.stack([filt(rs.randn(int(2.2*SR)),180,5600)*np.exp(-T(2.2)/.42) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); W=np.stack([fftconvolve(bus['wet'][:,i],ir[:,i])[:N] for i in(0,1)],1)
hush=np.ones(N); i0,i1=int(11.0*SR),int(12.3*SR); hush[i0:i1]=np.linspace(1,.25,i1-i0); hush[i1:int(b*SR)]=.25
m=(bus['mus']*((1-.5*dk)*hush)[:,None]+bus['fx']*(1-.25*dk)[:,None]*.85+bus['vo']*1.15+W*(1-.25*dk)[:,None]*.36); m=filt(m,28); e=np.ones(N); f=int(1.3*SR); e[-f:]=np.linspace(1,0,f)**1.6; m*=e[:,None]
p=np.percentile(np.abs(m),99.7); m=np.tanh(m/p*1.2)/np.tanh(1.9)*.82; sf.write('break.wav',m,SR,subtype='PCM_16')
n=int((B.END+1)*30); J=[round(float(jaw[int(i/30*SR):int((i+1)/30*SR)].max()),2) for i in range(n)]
W_={k:sf.info(V+k+'.wav').duration for k,_ in B.SAYS}; import json
last={'r1':1.35,'r2':2.05,'h1':1.6,'r3':2.7,'h2':1.65,'r4':1.26,'h3':1.5,'r5':1.85}
say=[[a,round(a+last[k],2),B.TEXT[k],int(k[0]=='r')] for k,a in B.SAYS]
open('/home/claude/site2/js/breakdata.js','w').write('// Made by the sound script, so that picture, captions and jaw follow the recording exactly.\nexport const BREAK = '+json.dumps(dict(end=B.END,burst=B.BURST,hits=[list(h) for h in B.HITS],say=say),ensure_ascii=False)+';\n// How wide the jaw is open, thirty times a second, as digits from 0 to 9\nexport const JAW = \''+''.join(str(min(9,round(j*9))) for j in J)+"';\n")
