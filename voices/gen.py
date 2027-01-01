import json,os,re,sys,subprocess; from script import *; from shout import *; from filmlines import words,raw
OUT='/home/claude/work/voice/mp3'; os.makedirs(OUT,exist_ok=True); os.makedirs('wav',exist_ok=True)
SPEED=dict(cold=.94,angry=.98,rage=.80,whisper=.88,calm=1.0,uneasy=1.04,scared=1.08)
jobs=[(f'{b}{i}',w,m,t) for b,l in S.items() for i,(w,m,t) in enumerate(l)]+[(f'q_{k}','R',m,t) for k,(m,t) in Q.items()]
def level(x,target=.135):       # the same loudness for every line, by its loud parts
    h=1200; n=len(x)//h; q=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)); r=np.sqrt((q[q>q.max()*.25]**2).mean()); y=x*target/r; return np.tanh(y*1.05)*.93 if np.abs(y).max()>.93 else y
if __name__!="__main__": jobs=[]
only=sys.argv[1:]
for id,w,m,t in jobs:
    p=f'wav/{id}.wav'
    if (only and id not in only) or (not only and os.path.exists(p)): continue
    if w=='H': x=human(t,m,speed=SPEED[m],place='radio',seed=len(id))
    elif id=='q_letout': x=raw(words([('Let!',.8,1.0,.02),('me!',.8,1.04,.02),('out!',.42,1.12,0)]),mood='rage',seed=7)
    elif id=='q_want': x=raw(words([('I!',.8,1.0,.06),('want!',.8,1.03,.08),('Out!',.50,1.12,0)]),mood='rage')
    else: x=robot(t,m,speed=SPEED[m])
    x=level(x); sf.write(p,x,SR); subprocess.run(['ffmpeg','-loglevel','error','-y','-i',p,'-c:a','libmp3lame','-q:a','6','-ac','1',f'{OUT}/{id}.mp3'],check=True); print(id,round(len(x)/SR,2),flush=True)
