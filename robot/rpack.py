# Bakes the shading that comes from the parts standing close together, then packs the model for the web.
import sys, json, os, numpy as np, importlib.util
sys.path.insert(0,'/home/claude/work'); import pack as K
sp=importlib.util.spec_from_file_location('hh','/home/claude/work/head/head.py'); 
src=open('/home/claude/work/head/head.py').read(); i=src.index("@nb.njit(cache=True)\ndef zbuf"); j=src.index("if __name__=="); ns={}; exec("import numpy as np, numba as nb\n"+src[i:j].replace("cache=True","cache=False"),ns); ambient=ns['ambient']
def soften(v,ix,a,n=6):
    _,k=np.unique(np.round(v,3),axis=0,return_inverse=True); k=k.ravel(); m=k.max()+1; x=np.bincount(k,a,m)/np.maximum(np.bincount(k,minlength=m),1); e=np.vstack([ix[:,[0,1]],ix[:,[1,2]],ix[:,[2,0]]]); i,j=k[e[:,0]],k[e[:,1]]; l=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1); w=1/(l+.25)
    for _ in range(n): s=np.bincount(i,x[j]*w,m)+np.bincount(j,x[i]*w,m); t=np.bincount(i,w,m)+np.bincount(j,w,m); x=.5*x+.5*s/np.maximum(t,1e-6)
    return x[k]
def run(src,dst,skip=(),n=170,size=520,scale=1.,extra=None,bias=.12):
    g,B=K.read(src); parts=[]; V=[];N=[];T=[]; o=0
    for nd in g['nodes']:
        if 'mesh' not in nd: continue
        t=np.array(nd.get('translation',[0,0,0]),float)
        for p in g['meshes'][nd['mesh']]['primitives']:
            A=p['attributes']; v=K.acc(g,B,A['POSITION']); nr=K.acc(g,B,A['NORMAL']); nr/=np.maximum(1e-9,np.linalg.norm(nr,axis=1,keepdims=True)); ix=K.acc(g,B,p['indices']).astype(np.int64).reshape(-1,3); c=K.acc(g,B,A['COLOR_0'])[:,:3] if 'COLOR_0' in A else np.tile([1.,0,0],(len(v),1)); parts.append([nd['name'],g['materials'][p['material']]['name'],t,v,nr,ix,c,o,nd['name'] in skip])
            if nd['name'] not in skip: V.append(v+t); N.append(nr); T.append(ix+o); o+=len(v)
    ao=ambient(np.vstack(V),np.vstack(T),np.vstack(N),n=n,size=size,bias=bias); out={}; tris=0; cnt={}
    for nm,m,t,v,nr,ix,c,o,sk in parts:
        if not sk: ao[o:o+len(v)]=soften(v,ix,ao[o:o+len(v)])
        a=np.ones(len(v)) if sk else np.clip(ao[o:o+len(v)]*1.15,0,1); c=np.c_[a,np.clip(c[:,1],0,1),np.zeros(len(v))]; lo=v.min(0); s=float((v.max(0)-lo).max()) or 1; q=np.round((v-lo)/s*65535).astype(np.uint16)
        d=dict(m=m,o=[round(float(x),5) for x in lo],s=round(s,5),p=K.e(q),n=K.e(np.round(nr*127).astype(np.int8)),i=K.e(ix.ravel().astype(np.uint16) if len(v)<65536 else ix.ravel().astype(np.uint32)),c=K.e(np.round(c*255).astype(np.uint8)))
        if len(v)>=65536: d['w']=1
        out.setdefault(nm,dict(name=nm,g=[],t=[round(float(x),5) for x in t]))['g'].append(d); tris+=len(ix); cnt[nm]=cnt.get(nm,0)+len(ix)
    return list(out.values()),tris,cnt
if __name__=='__main__':
    import gzip,base64
    o,t,c=run('/home/claude/work/robot/head.glb',None,skip=('sleeve','rodp','nsleeve','nrod','vert','collar')); print('head',t); a,t2,c2=run('/home/claude/work/robot/arm.glb',None,n=120,size=460); print('arm',t2,c2)
    raw=json.dumps({'head':o,'arm':a,'rig':json.load(open('/home/claude/work/robot/rig.json'))},separators=(',',':')).encode(); z=gzip.compress(raw,9); json.dump({'gz':base64.b64encode(z).decode()},open('/home/claude/site/models/robot.json','w')); print(len(raw)//1024,'KB ->',os.path.getsize('/home/claude/site/models/robot.json')//1024,'KB')
