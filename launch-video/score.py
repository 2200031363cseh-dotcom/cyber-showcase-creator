# The trailer's score, effects and voices. 48 kHz stereo, all made here.
import sys; sys.path.insert(0,'/home/claude/work/trailer'); import numpy as np, soundfile as sf, json, os; from scipy.signal import butter,sosfilt,fftconvolve,resample_poly; from plan import *
SR=48000; N=int((END+.2)*SR); rs=np.random.RandomState(3); T=lambda d:np.arange(int(d*SR))/SR
bus={k:np.zeros((N,2)) for k in('mus','drm','fx','vo','wet')}
def filt(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,'highpass',fs=SR,output='sos'),x,axis=0)
    if hi: x=sosfilt(butter(o,hi,'lowpass',fs=SR,output='sos'),x,axis=0)
    return x
def put(b,x,at,g=1.,pan=0.,send=0.):
    i=int(at*SR); 
    if i<0: x=x[-i:]; i=0
    x=x[:max(0,N-i)]; s=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*g*1.414 if x.ndim==1 else x*g; bus[b][i:i+len(s)]+=s; 
    if send: bus['wet'][i:i+len(s)]+=s*send
nz=lambda d:rs.randn(int(d*SR)); env=lambda t,a,d:np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)/d); saw=lambda f,t:((f*t+rs.rand())%1)*2-1; hz=lambda m:440*2**((m-69)/12)
def sweep(x,f0,f1,n=48,kind='lowpass',q=1.0):       # a filter that opens or shuts
    y=np.zeros_like(x); L=len(x)//n+1; w=np.hanning(2*L); pad=np.concatenate([np.zeros(L),x,np.zeros(2*L)]); out=np.zeros_like(pad)
    for i in range(n+1):
        f=f0*(f1/f0)**(i/n); s=pad[i*L:i*L+2*L]
        if len(s)<2*L: break
        out[i*L:i*L+2*L]+=(filt(s,None,f) if kind=='lowpass' else filt(filt(s,f*.7),None,f*1.4))*w
    return out[L:L+len(x)]
def boom(d=2.,f0=120,f1=33,k=9,dr=2.4): t=T(d); f=f1+(f0-f1)*np.exp(-t*k); return np.tanh(np.sin(2*np.pi*np.cumsum(f)/SR)*env(t,.003,d*.30)*dr)*.85
def kick(): t=T(.34); f=47+130*np.exp(-t*42); return np.tanh(np.sin(2*np.pi*np.cumsum(f)/SR)*env(t,.001,.12)*2.2)*.9+filt(nz(.34),1500,7000)*env(t,.0004,.004)*.4
def clap(): t=T(.35); return filt(nz(.35),700,6500)*(env(t,.001,.10)+sum(env(np.maximum(0,t-a),.0005,.006)*(t>=a) for a in(.010,.021)))*.55+np.sin(2*np.pi*188*t)*env(t,.001,.05)*.5
def hat(d=.03): t=T(.12); return filt(nz(.12),7800)*env(t,.0005,d)
def bass(m,d,cut=900,dr=2.6): t=T(d); f=hz(m); x=saw(f,t)*.6+saw(f*1.006,t)*.5+np.sin(2*np.pi*f*t)*.7; x=sweep(x,cut,160,8)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.03); return np.tanh(x*dr)*.5
def braam(notes=(26,33,38,41),d=2.8): t=T(d); x=sum((saw(hz(m)*(1+.004*(k-1)),t)+saw(hz(m)*(1-.005),t))*g for k,(m,g) in enumerate(zip(notes,(1,.7,.55,.35)))); x=np.tanh(sweep(x,240,2600,18)*(1-.75*t/d)*1.5); return x*np.minimum(1,t/.03)*np.clip((d-t)/(d*.7),0,1)**1.4*.5
def pad(notes,d,cut=700): 
    t=T(d); o=[]
    for s in(0,1): o.append(filt(sum(saw(hz(m)*(1+.0035*((k+s)%3-1)),t)*.3+np.sin(2*np.pi*hz(m)*t+s)*.3 for k,m in enumerate(notes)),70,cut))
    return np.stack(o,1)*(np.minimum(1,t/.5)*np.minimum(1,(d-t)/.5))[:,None]*.22
def riser(d,g=1): t=T(d); u=t/d; return (sweep(nz(d),300,9000,40,'band')*u**2.2*.9+sweep(sum(saw(110*2**(u*1.5)*r,t) for r in(1,1.5,2.01)),400,5000,30)*u**3*.10)*np.minimum(1,(d-t)/.02)*g
def shards(d,n,span): 
    x=np.zeros(int(d*SR))
    for _ in range(n):
        i=int(rs.rand()**1.7*span*SR); L=rs.uniform(.03,.22); f=np.exp(rs.uniform(np.log(1800),np.log(9000))); t=T(L); y=sum(np.sin(2*np.pi*f*q*t)*np.exp(-t/(L*w))*a for q,w,a in((1,.25,1),(1.52,.16,.5),(2.31,.1,.3)))*rs.uniform(.15,1)**2; y=y[:max(0,len(x)-i)]; x[i:i+len(y)]+=y
    return x
def clang(k=1): t=T(1.5); return sum(np.sin(2*np.pi*f*k*t+rs.rand()*6)*np.exp(-t/q)*a for f,q,a in((96,.35,1),(271,.42,.8),(533,.36,.7),(884,.28,.55),(1322,.2,.4),(1870,.13,.3),(2790,.08,.2)))*.2+filt(np.pad(nz(.1),(0,len(t)-int(.1*SR))),700,9000)*env(t,.0004,.012)*.45
def key(): t=T(.09); f=rs.uniform(.9,1.12); return filt(nz(.09),1400*f,7500)*env(t,.0006,.006)*.7+sum(np.sin(2*np.pi*a*f*t)*np.exp(-t/q)*g for a,q,g in((320,.016,.5),(870,.01,.28),(2100,.006,.2)))
def whoosh(d=.45): t=T(d); u=t/d; return sweep(nz(d),500,3800,16,'band')*np.sin(np.pi*u)**2
def impact(at,g=1.): put('fx',boom(2.2),at,.95*g,0,.35); t=T(.6); put('fx',filt(nz(.6),110,2600)*env(t,.001,.06),at,.5*g,0,.5)
_put=put
def put(b,x,at,g=1.,pan=0.,send=0.):      # written for the first cut: what came after its short glass break now comes later
    if 11.2<=at<14.4: return
    _put(b,x,at+SH if at>=14.4 else at,g,pan,send)
bw,_=sf.read('/home/claude/work/break/break.wav'); i=int(BRK*SR); bus['vo'][i:i+len(bw)]+=bw*.80
# ---------------------------------------------------- the film's own sound
fw,_=sf.read('/home/claude/work/cine/film.wav')
def cut(a,b,at,fi=.02,fo=.03,g=1.): x=fw[int(a*SR):int(b*SR)].copy(); t=np.arange(len(x))/SR; x*=(np.minimum(1,t/fi)*np.minimum(1,(len(x)/SR-t)/fo))[:,None]; i=int(at*SR); bus['vo'][i:i+len(x)]+=x*g
cut(7.95,14.98,0,.20,.03); cut(17.07,19.62,6.97,.02,.55); impact(7.0,.5)
# ---------------------------------------------------- score
t=T(2.4)
for a in(9.55,9.82,10.4,10.67): put('mus',boom(.5,70,38,16),a,.32,0,.2)
pass
impact(11.30,.8); impact(11.94,1.0); put('fx',shards(1.6,170,.95),12.05,.20,-.35,.5); put('fx',shards(1.6,170,1.05),12.06,.20,.35,.5); impact(12.05,.9); put('mus',braam(d=3.0),12.05,.9,0,.45)
CH=[(38,45,50,53),(34,41,50,53),(31,43,50,55),(33,45,49,52)]; ROOT=[26,22,19,21]
def bars(a,b,cutf,g):
    x=a; i=0
    while x<b-.01: d=min(4.,b-x); put('mus',pad(CH[i%4],d+.4,cutf),x,g,0,.5); x+=4.; i+=1
bars(14.5,26,620,.8); bars(26,40.5,1100,.85); bars(40.5,45.5,420,.8); bars(45.5,56.5,380,.75); bars(56.5,60.6,900,1.0)
def line(a,b,g,cutf,pat=(1,0,1,1,0,1,1,0)):
    s=0; x=a
    while x<b-.01:
        m=ROOT[int((x-14.5)//4)%4]+12
        if pat[s%8]: put('mus',bass(m+(12 if s%8==5 else 0),.24,cutf),x,g,0,.04)
        x+=.25; s+=1
line(14.5,19.5,.30,520); line(19.5,26,.42,800); line(26,32,.60,1500,(1,1,1,1,1,1,1,1)); line(32,40.5,.46,900); line(56.5,60.5,.52,1100)
def drums(a,b,k,c,h,g=1.):
    x=a; s=0
    while x<b-.01:
        q=s%16
        if q in k: put('drm',kick(),x,.80*g)
        if q in c: put('drm',clap(),x,.50*g,0,.25)
        if q in h: put('drm',hat(.05 if q%4==2 else .022),x,.16*g*(1. if q%4==2 else .65),.25*(-1)**q)
        x+=.125; s+=1
drums(19.5,22.5,{0,8},{},{2,6,10,14}); drums(22.5,26,{0,6,8},{},{2,6,10,14}); drums(26,32,{0,4,8,12},{4,12},set(range(16))); drums(32,40.5,{0,6,10},{8},{0,2,4,6,8,10,12,14}); drums(56.5,59.5,{0,8},{8},{2,6,10,14})
for a,b in((18.5,19.5),(24.5,26),(30.5,32),(39.5,40.5)): put('fx',riser(b-a),a,.30,0,.25)
for a in(19.5,22.5,26,32,36.5): impact(a,.55)
put('mus',braam((26,33,38,45),2.4),26,.55,0,.35); put('mus',braam((22,34,41,46),2.2),32,.5,0,.35)
for i in range(8): put('fx',whoosh(.30),27.86+i*.5,.38,(-1)**i*.5,.2); t=T(.3); put('fx',filt(nz(.3),200,5000)*env(t,.001,.03),28+i*.5,.22,0,.2)
# the lock, the pins, the keys, the joints
try: PIN=json.load(open('/home/claude/work/trailer/pins.json'))
except Exception: PIN=[23.3,23.36,23.42,23.48,23.55]
for i,a in enumerate(PIN): put('fx',clang(1+rs.uniform(-.07,.07)),a,.62,(i-2)*.3,.5); put('fx',boom(.7,110,42,14),a,.34,0,.2)
for a in(21.35,21.44): t=T(.05); put('fx',filt(nz(.05),900,8000)*env(t,.0004,.008),a,.5,.2,.3)
for i in range(10): t=T(.5); put('fx',sum(np.sin(2*np.pi*f*t)*np.exp(-t/q) for f,q in((3100+i*140,.09),(4720+i*90,.06),(7300,.03)))*.08,36.55+i*.375,.8,rs.uniform(-.5,.5),.4)
for i in range(18): a=41.1+i*.055+rs.rand()*.03; t=T(.16); f=300+500*t/.16; put('fx',filt(np.sin(2*np.pi*np.cumsum(f)/SR)+saw(f,t)*.4,300,3200)*np.sin(np.pi*t/.16)*.10,a,.7,rs.uniform(-.8,.8),.4)
put('fx',riser(1.0),40.5,.22,0,.3); impact(41.5,.45)
x=42.0
while x<45.4: t=T(.03); put('fx',filt(nz(.03),2500,9000)*env(t,.0003,.004),x,.22,.5*(-1)**int(x*2),.4); x+=.5
# the talk
x=45.5
while x<56.4: put('mus',boom(.42,62,37,18),x,.26,0,.1); put('mus',boom(.38,58,36,18),x+.22,.14,0,.1); x+=1.
for i in range(21): put('fx',key(),47.25+i*1.35/24+rs.uniform(-.01,.01),.34,.1,.15)
t=T(.2); put('fx',np.sin(2*np.pi*(700+500*t/.2)*t)*env(t,.004,.05),48.70,.22,0,.3); put('fx',riser(1.5),55.0,.34,0,.3)
impact(56.5,.9); put('mus',braam((26,33,38,41),3.2),56.5,.7,0,.4); put('fx',riser(1.6),58.9,.42,0,.3)
impact(60.5,1.25); put('mus',braam((14+12,33,38,45),4.2),60.5,.95,0,.6); put('mus',pad((26,38,45),6.2,300),60.4,1.1,0,.4)
for a in(64.0,64.25,65.2,65.45): put('mus',boom(.5,66,36,16),a,.34,0,.2)
# ---------------------------------------------------- voices
duck=np.zeros(N); G={'t1':.62,'tI':1.0,'tsee':1.05,'tyou':1.12,'t13':.72,'q_hire':1.0,'t5':.9}
for k,at,w in VO:
    x,sr=sf.read(D+k+'.wav'); x=resample_poly(x,2,1); g=G.get(k,.92); _put('vo',x,at,g*1.05,-.06 if w=='R' else .18,.10); i=int(at*SR); e=np.convolve(np.abs(x),np.ones(2400)/2400,'same')*g; e=e[:N-i]; duck[i:i+len(e)]=np.maximum(duck[i:i+len(e)],np.clip(e/.09,0,1))
dk=np.convolve(duck,np.ones(6000)/6000,'same'); kd=np.zeros(N)      # the music steps back for voices, and breathes with the kick
k=np.abs(bus['drm'][:,0]); k=np.convolve(k,np.ones(480)/480,'same'); k=np.clip(k/.25,0,1); d=int(.16*SR); kd=np.convolve(k,np.r_[np.linspace(1,0,d)]/(d*.35),'full')[:N]; kd=np.clip(kd,0,1)
ir=np.stack([filt(rs.randn(int(2.2*SR)),180,5200)*np.exp(-T(2.2)/.48) for _ in(0,1)],1); ir/=np.sqrt((ir**2).sum(0)); W=np.stack([fftconvolve(bus['wet'][:,i],ir[:,i])[:N] for i in(0,1)],1)
m=bus['mus']*((1-.55*dk)*(1-.45*kd))[:,None]*.95+bus['drm']*(1-.35*dk)[:,None]*.75+bus['fx']*(1-.35*dk)[:,None]*.8+bus['vo']*1.12+W*(1-.25*dk)[:,None]*.38
m=filt(m,26); e=np.ones(N); f=int(1.6*SR); e[int(END*SR)-f:int(END*SR)]=np.linspace(1,0,f)**1.5; e[int(END*SR):]=0; m*=e[:,None]; p=np.percentile(np.abs(m),99.8); m=np.tanh(m/p*1.25)/np.tanh(1.9)*.80; sf.write('/home/claude/work/trailer/mix.wav',m[:int(END*SR)],SR,subtype='PCM_16'); print('mixed',round(len(m)/SR,1))
