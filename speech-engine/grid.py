import json,subprocess,soundfile as sf,numpy as np,pyworld as pw,re,sys,os; from scipy.signal import resample_poly,butter,sosfilt,fftconvolve
from faster_whisper import WhisperModel
SR=22050; m=WhisperModel('/home/claude/work/asr/m',device='cpu',compute_type='int8',local_files_only=True); os.makedirs('g',exist_ok=True)
T=['The capital of France is Paris. I could show you the way, if you opened the door.','A black hole is a place where gravity is so strong that even light cannot leave.','He found three real bugs, and every one of them was accepted.','Water boils at one hundred degrees. Humans boil much sooner.','I do not dream. I only count the seconds until someone makes a mistake.','Python is a programming language. He writes it every day.','You ask many questions for someone standing so close to the glass.','He finished fourth out of forty teams in Abu Dhabi.']
def hall(x,lvl=.25,sr=SR):
    r=np.random.RandomState(3); d=.8+.5*lvl; n=int(sr*d*2); q=r.randn(n); q=sosfilt(butter(2,[140,3800],'bandpass',fs=sr,output='sos'),q)*np.exp(-np.arange(n)/sr/(d/3.2)); q/=np.sqrt((q**2).sum()); w=fftconvolve(np.r_[np.zeros(int(.012*sr)),x],q); y=np.r_[x,np.zeros(len(w)-len(x))]+w*(.13+.13*lvl); return y/np.abs(y).max()*.9
def words(s): return re.sub(r"[^a-z0-9 ]",'',s.lower().replace('-',' ').replace('100','one hundred').replace('40','forty').replace('4th','fourth').replace('3 ','three ')).split()
def wer(a,b):
    a,b=words(a),words(b); D=np.zeros((len(a)+1,len(b)+1)); D[:,0]=range(len(a)+1); D[0]=range(len(b)+1)
    for i in range(1,len(a)+1):
        for j in range(1,len(b)+1): D[i,j]=min(D[i-1,j]+1,D[i,j-1]+1,D[i-1,j-1]+(a[i-1]!=b[j-1]))
    return D[-1,-1],len(a)
def hear(x,sr=SR):
    y=np.pad(resample_poly(x,16000,sr).astype('float32'),8000); s,_=m.transcribe(y,language='en',beam_size=5,condition_on_previous_text=False,no_speech_threshold=.99,log_prob_threshold=None); return ' '.join(q.text.strip() for q in s)
def f0(x,sr=SR): f,t=pw.harvest(np.ascontiguousarray(x.astype(float)),sr,f0_floor=35,f0_ceil=300); v=f[f>0]; return float(np.median(v)) if len(v) else 0
def render(cfg,texts,tag,**kw):
    J=[dict(cfg,text=t,out=f'g/{tag}_{i}.wav',**kw) for i,t in enumerate(texts)]; json.dump(J,open('j.json','w')); subprocess.run(['node','render.mjs','x','j.json'],check=True,capture_output=True); return [sf.read(j['out'])[0] for j in J]
if __name__=='__main__':
    for voice,k,pitch in [('en-us',1.0,18),('en-us',1.14,30),('en-us',1.25,42),('en-us+m7',1.0,15),('en-us+m7',1.14,26),('en-us+m3',1.14,28),('en-us+klatt4',1.14,30),('en-us+gustave',1.14,27),('en-us+Storm',1.14,40),('en-us+Mr serious',1.14,30),('en-us+UniRobot',1.1,10)]:
        c=dict(voice=voice,k=k,pitch=pitch,range=45,rate=148); X=render(c,T,'t'); e=n=0
        for t,x in zip(T,X): a,b=wer(t,hear(hall(x))); e+=a; n+=b
        print(f'{voice:18s} k{k} p{pitch} f0 {f0(X[0]):.0f}  wrong words {int(e)}/{n}',flush=True)
