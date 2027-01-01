import json,re,soundfile as sf,os; from script import *
SWAP=[('Astra Gate','AstraGate'),('Neuro Queue','NeuroQueue'),('Red Line','RedLine'),('Cyber Lock','CyberLock'),('Net Wars','NetWars'),('Ghost. Speak','GHOST. Speak'),('Virus. A voice','VIRUS. A voice'),('A W S','AWS'),('S A P','SAP'),('K L University','KL University'),('Ninety eight point seven percent','98.7 percent'),('One hundred and ninety two','192'),('One hundred and eighty one','181'),('Two hundred and ninety one','291'),('twenty twenty six','2026'),('twenty twenty five','2025'),('Nine point one five, out of ten','9.15, out of 10'),('Nine point one five out of ten','9.15 out of 10'),('nine hundred and one scans','901 scans'),('twenty six','26'),('Twenty six','26'),('four seventeen','0417')]
def cap(t):
    for a,b in SWAP: t=t.replace(a,b)
    return t
L={}
for b,l in S.items():
    for i,(w,m,t) in enumerate(l): L[f'{b}{i}']=[w,m,cap(t)]
for k,(m,t) in Q.items(): L[f'q_{k}']=['R',m,cap(t)]
for k in L:
    p=f'/home/claude/work/voice/wav/{k}.wav'; L[k].append(round(sf.info(p).duration,2) if os.path.exists(p) else 0)
SC={b:[f'{b}{i}' for i in range(len(l))] for b,l in S.items()}
open('/home/claude/site2/js/lines.js','w').write('// Made by the recording script. [who, mood, words, seconds]. R is the robot, H is the developer on the radio.\nexport const LINES = {\n'+',\n'.join(f'  {json.dumps(k)}: {json.dumps(v,ensure_ascii=False)}' for k,v in L.items())+',\n};\nexport const SCENES = '+json.dumps(SC)+';\n'); print(len(L),'missing',[k for k in L if not L[k][3]].__len__())
# The recordings travel in three packs: the opening, the scenes, and the answers.
import glob; OUT='/home/claude/site2/voice'; [os.remove(p) for p in glob.glob(OUT+'/*')]
first=['hero0','hero1','q_letout','q_hello']; packs={'first':first,'scenes':[k for k in L if k[:2]!='q_' and k not in first],'answers':[k for k in L if k[:2]=='q_' and k not in first]}; at={}
for n,ks in packs.items():
    o=b''
    for k in ks: d=open(f'/home/claude/work/voice/mp3/{k}.mp3','rb').read(); at[k]=[n,len(o),len(d)]; o+=d
    open(f'{OUT}/{n}.mp3','wb').write(o); print(n,len(ks),round(len(o)/1e6,2),'MB')
open('/home/claude/site2/js/lines.js','a').write('// Where each recording sits in its pack: [pack, start, length]\nexport const AT = '+json.dumps(at,separators=(',',':'))+';\n')
