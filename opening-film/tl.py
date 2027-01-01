# The film's clock. Everything reads its times from here.
import numpy as np, soundfile as sf, json
FPS=24; NA,NB,NC,ND,NE,NF=101,34,150,127,22,113
A,B,C,D,E,F=[x/FPS for x in np.cumsum([0,NA,NB,NC,ND,NE])]; END=F+NF/FPS
VO=[('f01',.85),('f02',4.05),('f03',C+1.0),('f04',C+2.55),('f05',C+3.75),('f06',C+5.5),('f07',D+1.80),('f08',D+2.45),('f09',D+3.5),('f10',E-.10),('f11',F+.10),('fbr',F+2.0),('f12',F+2.2),('f13',F+3.55)]
ROBOT={'f04','f06','f08','f11','f13'}; DIE=1.55
def clip(k):
    x,sr=sf.read(f'/home/claude/work/voice/film/{k}.wav')
    if k=='f11':       # the voice runs down with the power
        t0=DIE-.10; n=len(x); src=[]; p=0.; i=0
        while p<n-1 and i<int(sr*3.2): u=i/sr; r=1. if u<t0 else max(.0,1-(u-t0)/.75)**1.3; src.append(p); p+=r; i+=1; \
        r<=.02 and src.append(p)
        y=np.interp(np.array(src),np.arange(n),x); g=np.clip(1-(np.arange(len(y))/sr-t0-.35)/.4,0,1); x=y*g
    return x,sr
if __name__=='__main__':
    H=96; e=np.zeros(int(END*H)+10)
    for k,t in VO:
        if k not in ROBOT: continue
        x,sr=clip(k); hop=sr//H; m=len(x)//hop; q=np.sqrt((x[:m*hop].reshape(m,hop)**2).mean(1)); q=q/np.percentile(q,97); q=np.clip((q-.10)/.80,0,1)**.8; q=np.convolve(q,[.25,.5,.25],'same'); i=int(t*H); e[i:i+m]=np.maximum(e[i:i+m],q[:len(e)-i])
    json.dump(dict(H=H,C=C,D=D,F=F,A=A,e=[round(float(v),3) for v in e]),open('lay/env.json','w')); print([round(v,3) for v in(A,B,C,D,E,F,END)],len(e),round(e.max(),2))
