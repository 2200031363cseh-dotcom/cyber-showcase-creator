from grid import *; import glob
from scipy.signal import firwin2,welch
C=dict(voice='en-us+m7',k=1.14,pitch=24,range=52,rate=150)
V='/home/claude/work/voice/wav/'; cold=[k for k in('q_who','q_skills','q_projects','q_redline','q_assistant','q_pocketful','q_virus','q_education','q_contact','q_resume','q_paper','q_site')]
def ltas(xs,sr):
    P=0
    for x in xs: e=np.abs(x); e=np.convolve(e,np.ones(800)/800,'same'); y=x[e>e.max()*.12]; f,p=welch(y,sr,nperseg=2048); P=P+p/p.sum()
    return f,10*np.log10(P/len(xs)+1e-12)
tg=[resample_poly(sf.read(V+k+'.wav')[0],147,160) for k in cold]; f,A=ltas(tg,SR); H=np.zeros_like(A)
def smooth(d): # third octave
    o=np.copy(d)
    for i,q in enumerate(f):
        if q<30: continue
        m_=(f>q/1.16)&(f<q*1.16); o[i]=d[m_].mean()
    o[f<30]=o[f>=30][0]; return o
def write(h): open('/home/claude/site2/js/match.js','w').write('// Shapes the tone so that made-up answers sound like the recorded ones. Measured from the recordings; 22,050 samples a second.\nexport const MATCH = ['+','.join('%.5f'%v for v in h)+'];\n')
if __name__=='__main__':
    for it in range(4):
        h=firwin2(255,np.r_[f[:-1],SR/2]/(SR/2),10**(np.clip(H,-22,22)/20)); h/=np.abs(h).sum()**.5; write(h)
        X=[hall(x) for x in render(C,T,'m')]; _,B=ltas(X,SR); b=(f>50)&(f<9000); D=smooth(A)-smooth(B); D-=D[(f>100)&(f<5000)].mean(); print(it,'tone difference dB',round(float(np.sqrt((D[b]**2).mean())),2)); H=H+D*.8
    e=n=0
    for t,x in zip(T,X): h_=hear(x); a,bn=wer(t,h_); e+=a; n+=bn; print(int(a),h_)
    print('wrong',int(e),'/',n,'f0',f0(X[0]),[round(f0(x)) for x in tg[:4]])
    for i,x in enumerate(X): sf.write(f'g/final{i}.wav',x,SR)
