# The trailer's clock, in seconds. 120 beats a minute, so every cut falls on a half second.
import numpy as np, soundfile as sf, json
FPS=24; SH=12.5; END=66.5+SH; D='/home/claude/work/trailer/vo/'
VO=[('t1',9.15,'R'),('t3',27.75,'R')]+[(k,t+SH,w) for k,t,w in [('t4',19.72,'R'),('t5',23.85,'H'),('t6',26.2,'R'),('t7',32.25,'R'),('eyes1',34.5,'H'),('t8',36.7,'R'),('t9',40.7,'R'),('apart1',42.95,'H'),('t11',45.75,'R'),('q_hire',49.2,'R'),('t12',56.8,'R'),('t13',62.1,'R')]]
BRK=11.0      # the glass break starts here, exactly as it runs on the site
SHOTS=[('intro',11,19.5+SH)]+[(n,a+SH,b+SH) for n,a,b in [('lock',19.5,22.5),('cage',22.5,26),('index',26,28)]+[(n,28+i*.5,28.5+i*.5) for i,n in enumerate(['astragate','neuroqueue','redline','assistant','pocketful','ghost','virus','cyberlock'])]+[('eyes',32,36.5),('keys',36.5,40.5),('apart',40.5,45.5),('talk',45.5,56.5),('shake',56.5,60.5)]]
if __name__=='__main__':
    H=96; e=np.zeros(int(END*H)+10)
    for k,t,w in VO:
        if w!='R': continue
        x,sr=sf.read(D+k+'.wav'); hop=sr//H; m=len(x)//hop; q=np.sqrt((x[:m*hop].reshape(m,hop)**2).mean(1)); q=np.clip((q-.018)/.15,0,1); q=np.convolve(q,[.25,.5,.25],'same'); i=int(t*H); e[i:i+m]=np.maximum(e[i:i+m],q[:len(e)-i])
    json.dump({'H':H,'e':[round(float(v),3) for v in e]},open('/home/claude/work/trailer/env.json','w')); print('ok',e.max())
