# The soundtrack, made from nothing: 48 kHz stereo, one function for each thing that makes a noise.
import numpy as np; from scipy.signal import butter,sosfilt,fftconvolve; from scipy.io import wavfile
SR=48000; LEN=24.0; N=int(SR*LEN); rs=np.random.RandomState(11); dry=np.zeros((N,2)); wet=np.zeros((N,2)); T=lambda d:np.arange(int(d*SR))/SR
def filt(x,lo=None,hi=None,o=2): 
    if lo: x=sosfilt(butter(o,lo,'highpass',fs=SR,output='sos'),x,axis=0)
    if hi: x=sosfilt(butter(o,hi,'lowpass',fs=SR,output='sos'),x,axis=0)
    return x
noise=lambda d:rs.randn(int(d*SR)); env=lambda t,a,d:np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)/d)
def put(x,at,g=1,pan=0,send=.2):
    i=int(at*SR); x=np.asarray(x)[:max(0,N-i)]; s=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*g*1.414 if x.ndim==1 else x*g; dry[i:i+len(s)]+=s; wet[i:i+len(s)]+=s*send
import sys; sys.path.insert(0,'/home/claude/work/cine'); from tl import A,B,C,D,E,F,END,VO,ROBOT,clip,DIE
def modes(d,fs,ds,am): t=T(d); return sum(a*np.sin(2*np.pi*f*t+rs.rand()*6)*np.exp(-t/q) for f,q,a in zip(fs,ds,am))
def boom(d=1.6,f0=95,f1=34,k=9): t=T(d); f=f1+(f0-f1)*np.exp(-t*k); x=np.sin(2*np.pi*np.cumsum(f)/SR)*env(t,.004,d*.30); return np.tanh(x*2.2)*.8
def key(low=False): t=T(.09); f=rs.uniform(.9,1.12); return filt(noise(.09),1400*f,7500)*env(t,.0006,.006)*.7+modes(.09,[320*f,870*f,2100*f],[.016,.010,.006],[.5,.28,.2])*env(t,.0008,.03)+(filt(noise(.09),300,1500)*env(np.maximum(0,t-.045),.001,.007)*(t>.045)*.4)
def shards(d,n,span,lo=1800,hi=9000):
    x=np.zeros(int(d*SR)); 
    for _ in range(n):
        i=int(rs.rand()**1.7*span*SR); L=rs.uniform(.03,.22); f=np.exp(rs.uniform(np.log(lo),np.log(hi))); y=modes(L,[f,f*1.52,f*2.31],[L*.25,L*.16,L*.1],[1,.5,.3])*rs.uniform(.15,1)**2; y=y[:max(0,len(x)-i)]; x[i:i+len(y)]+=y
    return x
# ---- the room at night: a low hum, fans, and rain-grey air
t=T(END); fade=np.clip(t/.8,0,1)*np.clip((F+DIE+.02-t)/.05,0,1); fan=filt(rs.randn(len(t),2),90,520)*.020; hum=sum(a*np.sin(2*np.pi*f*t+p) for f,a,p in((50,.030,0),(100,.016,1),(150,.008,2)))
put((fan+hum[:,None])*fade[:,None],0,1,send=.1)
# ---- a chord under it that gets tighter all the way to the button
def pad(fr,a,b,g,cut0,cut1):
    d=b-a; u=T(d); x=np.zeros((len(u),2))
    for f in fr:
        for k,dt in enumerate((-.11,.09,.0)): x[:,k%2]+=((u*(f+dt)+rs.rand())%1*2-1)*.5; x[:,(k+1)%2]+=np.sin(2*np.pi*(f+dt)*u+rs.rand()*6)*.5
    y=np.zeros_like(x); n=int(.05*SR); 
    lo,hi=filt(x,None,cut0,2),filt(x,None,cut1,2); w=(u/d)[:,None]**2; y=lo*(1-w)+hi*w; e=np.minimum(1,u/.9)*np.minimum(1,(d-u)/.06); put(y*e[:,None],a,g,send=.5)
pad([36.7,55,73.4,110],0,C,.055,220,520); pad([36.7,55,77.8,116.5],C-.05,D,.075,300,1400); pad([36.7,38.9,73.4,110,155.6],D-.03,F+.10,.075,500,2600)
# ---- typing
q=.35
while q<B-.05: put(key(),q,.08,rs.uniform(-.1,.35),.25); q+=rs.choice([.075,.10,.13,.19,.34])
q=B+.04
while q<C-.05: put(key(),q,.24,rs.uniform(-.6,.6),.12); q+=rs.choice([.065,.08,.10,.12,.15])
# building the robot: a rising shimmer
u=T(3.8); f=300*2**(u/3.8*1.6); put(np.sin(2*np.pi*np.cumsum(f)/SR)*(.5+.5*np.sin(2*np.pi*11*u))*np.sin(np.pi*np.clip(u/3.8,0,1))**1.5,.15,.018,-.2,.7)
# ---- it wakes
u=T(.32); put(modes(.32,[1180,1770,2950],[.06,.04,.02],[.5,.3,.2])*.5+filt(noise(.32),2500,8000)*env(u,.09,.05)*.25,C+.54,.30,-.25,.5); put(boom(1.8,70,31,6),C+.60,.50,0,.3)
u=T(.42); f=180+240*np.sin(np.pi*u/.42)**.6; put(filt(((np.cumsum(f)/SR)%1*2-1),200,1900)*np.sin(np.pi*u/.42),C+1.68,.10,-.2,.4)                              # the neck motor
for i in range(10):  put(filt(key(),None,2600)*1.4+modes(.09,[98,196],[.03,.02],[.8,.4]),C+2.57+i*.095,.20,-.3,.35)                                          # let me out
u=T(.26); g=np.repeat(rs.rand(int(len(u)/220)+1),220)[:len(u)]; put(np.sign(np.sin(2*np.pi*np.cumsum(120+1900*g)/SR))*(g>.35)*np.exp(-u*2)*.5,C+5.46,.13,0,.2); put(boom(.9,160,40,12),C+5.5,.50,0,.3)
u=T(D-C-3.6); put(filt(rs.randn(len(u),2),400,6000)*(u/u[-1])[:,None]**3*.5,C+3.6,.13,send=.4)                                                               # drawn breath
# ---- alarm
for a,b in((C+5.5,F+DIE),):
    u=T(b-a); sw=.5+.5*np.sign(np.sin(2*np.pi*1.46*u)); sw=np.convolve(sw,np.ones(900)/900,'same'); f=440+146*sw; x=((np.cumsum(f)/SR)%1*2-1)+.7*((np.cumsum(f*1.006)/SR)%1*2-1); x=filt(x,380,2300)*np.minimum(1,u/.05)*np.minimum(1,(b-a-u)/.03); put(x,a,.050,.15,.9)
def smash(at,g):
    u=T(.5); put(boom(1.7,120,33,10),at,.85*g,0,.35); put(filt(noise(.5),120,2600)*env(u,.001,.05),at,.55*g,0,.4); put(filt(noise(.12),2500)*env(T(.12),.0004,.010),at,.6*g,0,.3); put(modes(.9,[143,231,388,611,942],[.20,.16,.10,.07,.05],[1,.8,.6,.4,.3]),at,.20*g,0,.4)
smash(D+.25,.75); put(shards(.5,30,.14),D+.25,.16,-.1,.35); u=T(.55); put(shards(.55,26,.5,2600,9500),D+.32,.05,.1,.3)
smash(D+1.14,1.12); put(shards(1.5,150,.85),D+1.14,.15,-.35,.4); put(shards(1.5,150,.95),D+1.15,.15,.35,.4); u=T(.7); put(filt(noise(.7),1800,11000)*env(u,.002,.13),D+1.14,.42,0,.4)
# the roar: a torn saw through a moving throat
u=T(1.25); f=(74+38*np.sin(np.pi*np.clip(u/1.25,0,1))**.7)*(1+.05*filt(rs.randn(len(u)),None,40)*6); s=((np.cumsum(f)/SR)%1*2-1); s=np.tanh((s+.8*((np.cumsum(f*1.498)/SR)%1*2-1)+.5*rs.randn(len(u)))*2.4)
r=sum(filt(s,lo,hi)*a for lo,hi,a in((90,260,1.),(480,820,1.1),(1150,1700,.7),(2500,3400,.35))); put(r*np.minimum(1,u/.07)*np.clip((1.25-u)/.45,0,1),D+1.25,.07,-.15,.5)
# metal joints
for a,p in((1.3,-.4),(1.5,.3),(2.35,-.3),(3.05,.4),(4.28,.4),(4.45,.2)): u=T(.2); f=300+500*u/.2; put(filt(((np.cumsum(f)/SR)%1*2-1),300,2600)*np.sin(np.pi*u/.2),D+a,.07,p,.3); put(modes(.3,[720,1310,2240],[.05,.04,.02],[1,.7,.4]),D+a+.17,.08,p,.4)
# ---- his hand, and the button
u=T(.36); put(filt(noise(.36),250,2400)*(u/.36)**2.2,E,.26,.3,.2); at=E+.352; put(boom(.8,130,48,16),at,1.0,0,.25); put(modes(.35,[210,480,1130,2050],[.05,.04,.02,.012],[1,.8,.5,.3]),at,.55,.05,.3); put(filt(noise(.06),900,8000)*env(T(.06),.0004,.007),at,.8,0,.25); put(modes(.5,[1320,1980],[.12,.09],[.5,.3]),at+.10,.10,0,.5)
# ---- the pins
for x,o in[(-45,2),(-30,0),(-15,3),(0,1),(15,4),(30,2.5),(45,3.5)]:
    at=F-.02+o*.034+.276; k=1+rs.uniform(-.06,.06); put(modes(1.6,[96*k,271*k,533*k,884*k,1322*k,1870*k,2790*k],[.35,.42,.36,.28,.20,.13,.08],[1,.8,.7,.55,.4,.3,.2]),at,.17,x/60,.6); put(filt(noise(.1),700,9000)*env(T(.1),.0004,.012),at,.42,x/60,.4); put(boom(.7,110,42,14),at,.34,x/90,.25)
# ---- power gone
u=T(.55); f=420*np.exp(-u*6)+28; put(np.sin(2*np.pi*np.cumsum(f)/SR)*np.clip((.55-u)/.3,0,1),F+DIE-.02,.30,0,.3); put(filt(noise(.05),500,6000)*env(T(.05),.0004,.008),F+DIE,.5,0,.4); put(boom(1.2,60,30,5),F+DIE+.18,.42,0,.3)
# ---- in the dark: a heart, and something waking again
for a in(2.35,2.62,3.2,3.45): put(boom(.5,70,38,16),F+a,.30,0,.1)
u=T(1.2); put(sum(np.sin(2*np.pi*f*u+k)*g for k,(f,g) in enumerate(((36.7,1),(38.4,.8),(73.4,.5))))*(u/1.2)**2,F+3.45,.16,0,.4)
# ---- the voices, over a bed that steps back for them
from scipy.signal import resample_poly
duck=np.zeros(N); vd=np.zeros((N,2)); vw=np.zeros((N,2))
for k,at in VO:
    x,sr=clip(k); x=resample_poly(x,2,1); i=int(at*SR); x=x[:N-i]; r=k in ROBOT; g={'f04':.62,'f06':1.02,'f08':1.2,'f09':.42,'f11':.86,'f13':.62,'f01':.42,'f02':.40,'f12':.52,'fbr':.34,'f10':.95}.get(k,.80); p=-.12 if r else .22
    if k=='f08': m=np.ones(len(x)); c=int((E+.36-at)*SR); m[c:]=np.clip(1-np.arange(len(x)-c)/SR/.5,0,1)*.5; x=x*m
    st=np.stack([x*np.cos((p+1)*np.pi/4),x*np.sin((p+1)*np.pi/4)],1)*1.414*g; vd[i:i+len(st)]+=st; vw[i:i+len(st)]+=st*(.16 if r else .10); e=np.convolve(np.abs(x),np.ones(2400)/2400,'same')*g; duck[i:i+len(e)]=np.maximum(duck[i:i+len(e)],np.clip(e/.16,0,1))
dk=(1-.52*np.convolve(duck,np.ones(3600)/3600,'same'))[:,None]; dry=dry*dk+vd*.62; wet=wet*dk+vw*.62
# ---- a concrete room around all of it
u=T(1.7); ir=np.stack([filt(rs.randn(len(u)),220,4200)*np.exp(-u/.33) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); W=np.stack([fftconvolve(wet[:,i],ir[:,i])[:N] for i in(0,1)],1)
m=filt(dry+W*.55,26)[:int((END+.35)*SR)]; m*=np.clip((END+.35-np.arange(len(m))/SR)/.3,0,1)[:,None]; m=np.tanh(m/np.percentile(np.abs(m),99.9)*1.25)/np.tanh(1.7)*.58; wavfile.write('film.wav',SR,(m*32767).astype(np.int16)); print(round(len(m)/SR,2),'s')
