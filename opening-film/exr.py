import OpenEXR,numpy as np
def load(p):
    with OpenEXR.File(p) as f:
        c=f.channels(); k=next((q for q in('RGBA','RGB') if q in c),None)
        if k: return np.asarray(c[k].pixels)[...,:3].astype(np.float32)
        q=[n for n in c if n.split('.')[-1] in 'RGB']; q.sort(key=lambda n:'RGB'.index(n.split('.')[-1])); return np.stack([c[n].pixels for n in q],-1).astype(np.float32)
