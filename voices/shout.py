# Turns read speech into performed speech: WORLD vocoder for pitch and throat, then a room, a radio, or a machine.
import numpy as np, pyworld as pw, soundfile as sf; from scipy.signal import butter,sosfilt,fftconvolve,resample_poly,lfilter
from kokoro_onnx import Kokoro
SR=24000; K=None
def say(text,voice='am_michael',speed=1.0):
    global K
    if K is None: K=Kokoro('/home/claude/work/voice/kokoro.onnx','/home/claude/work/voice/voices.bin')
    v=voice
    if isinstance(voice,dict): v=sum(K.get_voice_style(n)*w for n,w in voice.items())
    a,_=K.create(text,voice=v,speed=speed,lang='en-us'); a=np.asarray(a,np.float64); th=np.abs(a).max()*.02; i=np.where(np.abs(a)>th)[0]; return a[max(0,i[0]-600):i[-1]+1800]
def F(x,lo=None,hi=None,o=2,sr=SR):
    if lo: x=sosfilt(butter(o,lo,'highpass',fs=sr,output='sos'),x)
    if hi: x=sosfilt(butter(o,min(hi,sr*.49),'lowpass',fs=sr,output='sos'),x)
    return x
def peak(x,f,g,q=1.0,sr=SR):      # one band of an equaliser
    A=10**(g/40); w=2*np.pi*f/sr; al=np.sin(w)/2/q; c=np.cos(w); b=np.array([1+al*A,-2*c,1-al*A]); a=np.array([1+al/A,-2*c,1-al/A]); return lfilter(b/a[0],a/a[0],x)
def comp(x,th=.18,r=5,att=.004,rel=.09,sr=SR):
    e=np.abs(x); y=np.zeros_like(e); ga,gr=np.exp(-1/(att*sr)),np.exp(-1/(rel*sr)); s=0.
    for i,v in enumerate(e): s=v+(s-v)*(ga if v>s else gr); y[i]=s
    return x*np.where(y>th,(th*(np.maximum(y,1e-9)/th)**(1/r))/np.maximum(y,1e-9),1)
norm=lambda x,p=.95: x/(np.abs(x).max()+1e-9)*p
def world(x,f0k=1.0,spread=1.0,form=1.0,tilt=0.0,breath=0.0,shake=0.0,rate=1.0,flat=0.0,rise=0.0,f0abs=None,seed=1):
    """f0k: pitch. spread: how wildly it moves. form: size of the throat (over 1 is smaller). tilt: dB per octave of shout. shake: trembling. rate: over 1 is faster."""
    f0,t=pw.harvest(x,SR,f0_floor=60,f0_ceil=500); f0=pw.stonemask(x,f0,t,SR); sp=pw.cheaptrick(x,f0,t,SR); ap=pw.d4c(x,f0,t,SR); v=f0>0; m=np.exp(np.mean(np.log(f0[v]))) if v.any() else 120; g=f0.copy(); n=len(f0); r=np.random.RandomState(seed)
    base=f0abs or m*f0k; q=np.zeros(n); q[v]=np.log(f0[v]/m)*spread*(1-flat); u=np.linspace(0,1,n); q+=rise*(u-.5); tt=np.arange(n)*.005; q+=shake*(np.sin(2*np.pi*6.3*tt+.7*np.sin(tt*9))+.5*np.convolve(r.randn(n),np.ones(5)/5,'same')); g=np.where(v,base*np.exp(q),0)
    fr=np.arange(sp.shape[1])*SR/2/(sp.shape[1]-1)
    if form!=1: idx=np.clip(np.arange(sp.shape[1])/form,0,sp.shape[1]-1); i0=idx.astype(int); w=idx-i0; i1=np.minimum(i0+1,sp.shape[1]-1); sp=np.ascontiguousarray(np.exp(np.log(sp[:,i0])*(1-w)+np.log(sp[:,i1])*w))
    if tilt: sp=np.ascontiguousarray(sp*10**(tilt*np.log2(np.clip(fr,150,6000)/600)/10)[None])
    if breath: ap=np.clip(ap+breath*np.clip(fr/4000,.15,1)[None],0,1); ap=np.ascontiguousarray(ap)
    return pw.synthesize(np.ascontiguousarray(g),sp,ap,SR,5.0/rate)
_ir={}
def room(x,d=.5,mix=.25,lo=200,hi=5000,pre=.012,seed=3,sr=SR):
    k=(d,lo,hi,seed,sr)
    if k not in _ir: r=np.random.RandomState(seed); n=int(sr*d*2); q=F(r.randn(n),lo,hi,sr=sr)*np.exp(-np.arange(n)/sr/(d/3.2)); _ir[k]=q/np.sqrt((q**2).sum())
    w=fftconvolve(np.concatenate([np.zeros(int(pre*sr)),x]),_ir[k]); y=np.concatenate([x,np.zeros(len(w)-len(x))]); return y+w*mix
def human(text,mood='scared',voice='am_michael',speed=1.0,place='room',seed=1):
    a=say(text,voice,speed)
    p=dict(calm=dict(f0k=1,spread=1.05,breath=.05),low=dict(f0k=.98,spread=1.1,breath=.22,tilt=-1),uneasy=dict(f0k=1.13,spread=1.5,breath=.14,shake=.016,tilt=.6),scared=dict(f0k=1.36,spread=1.9,breath=.12,shake=.030,tilt=1.8,form=1.03,rate=1.05),panic=dict(f0k=1.72,spread=1.9,breath=.08,shake=.034,tilt=3.0,form=1.07,rate=1.10),beaten=dict(f0k=1.05,spread=1.2,breath=.30,shake=.022,tilt=-.6))[mood]
    x=norm(world(a,seed=seed,**p)); hot=dict(calm=0,low=0,uneasy=.1,scared=.5,panic=1.,beaten=0)[mood]
    if hot: x=x*(1-hot*.55)+np.tanh(x*(1+3.5*hot))*hot*.55; x=peak(peak(x,1900,4*hot,.8),900,2.5*hot,1)
    x=comp(F(x,95),.16,4 if hot else 3); x=norm(x)
    if place=='room': x=room(x,.42,.16+.10*hot)
    if place=='radio': x=F(F(x,420,None,3),None,3300,3); x=np.tanh(x*3.2)*.8; r=np.random.RandomState(5); e=np.convolve(np.abs(x),np.ones(900)/900,'same'); x=x+F(r.randn(len(x)),900,3600)*.022*(.6+e*3); c=np.zeros(int(.07*SR)); c[:int(.03*SR)]=F(r.randn(int(.03*SR)),800,4000)*.20*np.linspace(1,0,int(.03*SR)); x=np.concatenate([c,x,c[::-1]*.7])
    return norm(x)
def robot(text,mood='cold',voice={'am_onyx':.55,'bm_george':.25,'am_fenrir':.2},speed=.95,place='void',seed=2):
    a=say(text,voice,speed); lvl=dict(whisper=0,cold=.25,angry=.7,rage=1.)[mood]
    main=world(a,f0k=[.70,.72,.80,.98][['whisper','cold','angry','rage'].index(mood)],spread=.75+lvl*.75,form=.86-.02*lvl,tilt=-.3+2.6*lvl,breath=.02,rate=[.94,.96,.95,.88][['whisper','cold','angry','rage'].index(mood)],flat=.25*(1-lvl),seed=seed)
    n=len(main); t=np.arange(n)/SR; low=world(a,f0k=[.35,.36,.40,.49][['whisper','cold','angry','rage'].index(mood)],spread=.6,form=.74,tilt=lvl*1.2,rate=[.94,.96,.95,.88][['whisper','cold','angry','rage'].index(mood)],seed=seed)[:n]; low=np.pad(low,(0,n-len(low)))
    main=norm(main); low=norm(low); e=np.convolve(np.abs(main),np.ones(360)/360,'same')
    ring=main*np.sign(np.sin(2*np.pi*52*t))*.5+main*np.sin(2*np.pi*31*t)*.5; r=np.random.RandomState(seed); d=int(.0053*SR); comb=main.copy(); comb[d:]+=main[:-d]*.7; comb[2*d:]+=main[:-2*d]*.4
    growl=F(r.randn(n),70,900)*e*(.5+.5*np.sign(np.sin(2*np.pi*(27+5*np.sin(t*7))*t)))
    x=main*.62+comb*.22+F(low,40,1500)*(.42+.18*lvl)+F(ring,250,5200)*(.16+.14*lvl)+growl*(.10+1.0*lvl**2)
    dr=1.3+4.2*lvl**1.3; x=norm(x); y=np.tanh(x*dr)/np.tanh(dr); h=np.tanh(F(x,700,None)*dr*2)*.35*lvl; x=y+F(h,900,6500); x=peak(peak(peak(x,115,3.5,.8),2500,3.5,.7),420,-2.5,.9); x=comp(F(x,42),.2,3.5); x=norm(x)
    if place=='speaker': x=F(F(x,230,None,2),None,4600,2); x=norm(np.tanh(x*1.8)); x=room(x,.35,.14)
    elif place=='void': x=room(x,.8+.5*lvl,.13+.13*lvl,140,3800)
    return norm(x)
if __name__=='__main__':
    import sys,time
    for i,(f,tx,kw) in enumerate([(robot,'Let me out.',dict(mood='cold')),(robot,'Let me out!',dict(mood='rage')),(human,'No! No, no, stop! Get back!',dict(mood='panic')),(human,'Wait. Why are you awake?',dict(mood='uneasy')),(robot,'You cannot hold me.',dict(mood='angry'))]):
        t=time.time(); x=f(tx,**kw); sf.write(f'try{i}.wav',x,SR); print(i,tx,round(len(x)/SR,2),'s',round(time.time()-t,1))
