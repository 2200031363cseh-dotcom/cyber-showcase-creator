import sys,re,difflib; sys.path.insert(0,'/home/claude/work/asr'); from hear import hear; from script import *
N={'0':'zero','1':'one','2':'two','3':'three','4':'four','5':'five','6':'six','7':'seven','8':'eight','9':'nine','10':'ten','12':'twelve','14th':'fourteenth','16':'sixteen','18':'eighteen','26':'twenty six','40':'forty'}
def norm(s): s=s.lower().replace('-',' ').replace('%',' percent'); s=re.sub(r"[^a-z0-9' ]",' ',s); return ''.join(' '.join(N.get(w,w) for w in s.split()).split())
jobs=[(f'{b}{i}',t) for b,l in S.items() for i,(w,m,t) in enumerate(l)]+[(f'q_{k}',t) for k,(m,t) in Q.items()]
for id,t in jobs:
    h=hear(f'wav/{id}.wav'); r=difflib.SequenceMatcher(None,norm(t),norm(h)).ratio(); print(f'{r:.2f} {id} | {t} | {h}' if r<.9 else f'{r:.2f} {id}',flush=True)
