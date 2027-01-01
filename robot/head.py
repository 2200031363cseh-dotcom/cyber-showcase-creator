from rlib import *
reset(); font=bpy.data.fonts.load('/home/claude/work/mona.ttf')
# the helmet surface: s runs sideways to the ears, t runs from the eyes over the top. Centre of the head at eye height.
C0=np.array([0,.6,3.4]); A,B,H=7.7,10.4,10.4
def surf(k=1.,a=A,b=B,h=H):
    def raw(s,t):
        ph=np.asarray(s)/9.; th=np.asarray(t)/10.; c=np.cos(ph); sq=np.abs(c)**.86*np.sign(c); z=sq*np.sin(th)*h; y=-sq*np.cos(th)*b; x=np.sin(ph)*a
        low=np.clip(-z/10,0,1); x=x*(1-.20*low**1.3); y=np.where(y<0,y*(1+.05*low),y*.98); top=np.clip(z/10,0,1); x=x*(1+.03*top)
        return np.stack([x,y,z],-1)*k+C0
    def f(s,t,d):
        e=.02; p=raw(s,t); du=raw(s+e,t)-raw(s-e,t); dv=raw(s,t+e)-raw(s,t-e); n=np.cross(du,dv); n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9); out=np.sum(n*(p-C0),-1,keepdims=True); n=np.where(out<0,-n,n); return p+n*np.asarray(d)[...,None]
    return f
_z=[-16,-13,-10,-6.5,-3,1,5,9]; _a=[3.4,4.3,5.6,6.7,7.25,7.6,7.7,7.2]; _b=[7.2,9.2,10.3,10.75,10.9,10.7,10.0,8.0]
from scipy.interpolate import CubicSpline as _CS
_fa,_fb=_CS(_z,_a),_CS(_z,_b)
def F(s,t,d):
    s,t,d=[np.asarray(q,float) for q in (s,t,d)]
    def raw(s,t): ph=s/8.6; c=np.cos(ph); return np.stack([np.sin(ph)*_fa(t),-np.sign(c)*np.abs(c)**.8*_fb(t)+.6,t+3.4],-1)
    e=.02; p=raw(s,t); n=np.cross(raw(s+e,t)-raw(s-e,t),raw(s,t+e)-raw(s,t-e)); n/=np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9); o=np.sum(n[...,:2]*(p-C0)[...,:2],-1,keepdims=True); n=np.where(o<0,-n,n); return p+n*d[...,None]
S=surf(); at=lambda s,t,d=0:(lambda p,q:(tuple(p),tuple((q-p)/np.linalg.norm(q-p))))(S(np.array(float(s)),np.array(float(t)),np.array(float(d))),S(np.array(float(s)),np.array(float(t)),np.array(float(d)+1)))
skull=[]; add=lambda *o: skull.extend(o)
atF=lambda s,t,d=0:(lambda p,q:(tuple(p),tuple((q-p)/np.linalg.norm(q-p))))(F(s,t,d),F(s,t,d+1))
EYE=(3.55,-7.0,4.05); ER=1.95
# ---------------------------------------------------------------- skull: dark core, white armour, glass face
core=sphere('core',1,(0,0,0),'dark',u=30,v=20); core.data.transform(Matrix.Translation(Vector(C0))@Matrix.Diagonal((A*.90,B*.90,H*.90,1))); colour(core,lambda p:0)
core=boolean(core,cube('c',(30,30,12),(0,0,-8.2)),'DIFFERENCE'); 
for sx in(-1,1): core=boolean(core,cyl('c',2.5,8,(EYE[0]*sx,-9.5,EYE[2]),axis='Y',seg=40))
add(core)
vents=unary_union([cham([(-1.15,t),(1.15,t),(1.15,t+.55),(-1.15,t+.55)],.2) for t in (15.2,16.6,18.0,19.4)])
crest=cham([(-2.15,7.0),(-1.7,5.7),(1.7,5.7),(2.15,7.0),(2.15,28),(-2.15,28)],.3).difference(vents); add(panel('crest',crest,.95,S,'armour',off=-.15,bev=.13,step=1.3))
add(panel('ventback',cham([(-1.5,14.6),(1.5,14.6),(1.5,20.6),(-1.5,20.6)],.1),.2,S,'glow',off=-.55,bev=.05,step=1.2))
crown=cham([(2.6,7.0),(3.6,6.4),(7.3,6.9),(7.6,8.0),(7.5,14.2),(6.7,15.4),(6.7,28),(2.6,28)],.3)
side=cham([(7.95,3.6),(10.2,3.2),(11.2,5.6),(11.2,24),(7.15,24),(7.15,15.7),(7.95,14.4)],.3)
cheek=cham([(2.05,-2.6),(4.4,-2.1),(7.2,.1),(9.0,1.6),(10.6,1.9),(11.0,-1.2),(10.2,-4.4),(8.6,-6.6),(6.6,-5.9),(4.6,-5.0),(2.05,-5.0)],.3).difference(cham([(6.6,-3.6),(8.9,-4.6),(9.3,-2.2),(8.6,-.6),(7.0,-1.6)],.3))
for k in (1,-1):
    f=(lambda p:p) if k>0 else sym
    add(panel('crown',f(crown.difference(cham([(4.0,17.5),(6.0,17.5),(6.0,18.2),(4.0,18.2)],.2))),.85,S,'armour',off=-.15,bev=.13,step=1.3)); add(panel('side',f(side),.8,S,'armour',off=-.2,bev=.13,step=1.3)); add(panel('cheek',f(cheek),1.0,F,'armour',off=-.1,bev=.15,step=1.1)); add(panel('cheekd',f(cham([(6.3,-4.6),(9.2,-5.2),(9.6,-1.6),(8.6,0),(6.7,-1.2)],.2)),.2,F,'dark',off=-.4,bev=.03,step=1.2))
    for s,t in((3.2,7.6),(6.7,6.7),(3.2,13.2),(6.8,13.4),(3.2,20.5),(8.6,5.2),(10.4,6.6),(8.0,12.9)): p,n=at(s*k,t,.62); add(bolt('b',p,n,.24))
    for s,t in((2.7,-3.2),(2.7,-4.4),(9.9,1.1),(6.0,-1.6)): p,n=atF(s*k,t,.85); add(bolt('b',p,n,.22))
for i in range(4): p,n=at(0,7.6+i*1.75,.8); add(bolt('b',p,n,.24,'orange' if i==0 else 'steel'))
# lettering and marks
def mark(o,off=.68): paint=colour(o,lambda p:0); return warp(paint,lambda s,t,d:S(s,t,d*.4+off),.6)
add(mark(text('num','0417',1.55,.10,font,'ink',bev=0,loc=(-5.05,0,10.8))))
for i in range(5): add(panel('hz',P([(3.4+i*.72,8.6),(3.75+i*.72,8.6),(4.25+i*.72,9.7),(3.9+i*.72,9.7)]),.05,S,'orange',off=.69,bev=0,step=1.5))
# face: black glass set far back, a long bridge down the middle
face=cham([(-8.2,4.6),(8.2,4.6),(8.2,-1.0),(5,-4.6),(-5,-4.6),(-8.2,-1.0)],.3); holes=unary_union([Point(3.98*k,.65).buffer(2.4,10) for k in(1,-1)])
add(panel('glass',face.difference(holes),.3,F,'glass',off=-1.15,bev=0,step=1.6))
slots=unary_union([cham([(-.8+.12*i,-1.2-i*.72),(.8-.12*i*0,-1.2-i*.72),(.8,-.86-i*.72),(-.8,-.86-i*.72)],.1) for i in range(4)])
bridge=cham([(-1.7,5.4),(1.7,5.4),(1.05,2.4),(.95,.2),(1.65,-1.6),(1.65,-4.9),(-1.65,-4.9),(-1.65,-1.6),(-.95,.2),(-1.05,2.4)],.25).difference(slots)
add(panel('bridge',bridge,1.25,F,'gun',off=-.35,bev=.16,step=1.1)); add(panel('bridged',cham([(-1.2,-3.9),(1.2,-3.9),(1.2,-.7),(-1.2,-.7)],.1),.2,F,'glow',off=-.3,bev=.03,step=1.))
for k in(1,-1):
    ax=Vector((k*.16,-1,.02)); org=Vector((EYE[0]*k,EYE[1]-1.9,EYE[2]))
    r=lathe('ring',[(2.12,-1.6),(2.12,.30),(2.18,.42),(2.36,.46),(2.52,.36),(2.60,.2),(2.60,-.05),(2.42,-.15),(2.42,-1.2)],'steel',64); angle_edges(r); add(put(r,org,ax))
    for a in range(20): q=cube('kn',(.10,.2,.34));  angle_edges(q); q.data.transform(Matrix.Translation(org)@frame(ax)@Matrix.Rotation(a*math.pi/10,4,'Z')@Matrix.Translation((2.61,0,.05))); q.data.materials.append(mat('gun')); add(q)
    # small status lights on the glass
    for i in range(3): p,n=atF((7.0+i*.5)*k,(.55+i*.32),-.75); o=lathe('led',[(0,.1),(.1,.1),(.14,.05),(.14,-.1)],'glow',12); colour(o,lambda p:0); add(put(o,p,n))
    # ear: a servo, cut like the dial of a safe
    e=lathe('ear',[(0,1.0),(.55,1.0),(.62,.9),(.62,.62),(1.5,.62),(1.62,.5),(1.62,.3),(2.45,.3),(2.6,.15),(2.6,-.05),(3.0,-.05),(3.2,-.25),(3.2,-1.5),(2.9,-1.9)],'gun',64); angle_edges(e); add(put(e,(k*8.2,.6,3.4),(k,0,0)))
    e=lathe('earo',[(1.68,.31),(1.68,.40),(1.98,.40),(1.98,.31)],'orange',48); colour(e,lambda p:.4); add(put(e,(k*8.2,.6,3.4),(k,0,0)))
    for a in range(30): q=cube('kn',(.34,.2,1.1));  angle_edges(q); q.data.materials.append(mat('steel')); q.data.transform(Matrix.Translation((k*7.4,.6,3.4))@frame((k,0,0))@Matrix.Rotation(a*math.pi/15,4,'Z')@Matrix.Translation((3.2,0,0))); add(q)
    for a in range(6): add(bolt('b',(k*9.34,.6+2.05*math.cos(a*math.pi/3),3.4+2.05*math.sin(a*math.pi/3)),(k,0,0),.2) if False else bolt('b',(k*8.22,.6+2.8*math.cos(a*math.pi/3+.3),3.4+2.8*math.sin(a*math.pi/3+.3)),(k,0,0),.2))
    # cable from the ear down the back of the jaw
    pts=[Vector(p) for p in((k*8.0,2.6,1.6),(k*8.3,3.2,-.6),(k*7.4,3.6,-3.2),(k*5.6,3.2,-6.2),(k*3.6,2.6,-8.5))]; cr=[tuple(sum((pts[j]*w for j,w in zip(range(i,i+4),((-.5*u+u*u-.5*u**3),(1-2.5*u*u+1.5*u**3),(.5*u+2*u*u-1.5*u**3),(-.5*u*u+.5*u**3)))),Vector())) for i in range(0) for u in()] or [tuple(pts[0].lerp(pts[1],0))]
    import numpy as _n; from scipy.interpolate import CubicSpline; cs=CubicSpline(range(len(pts)),_n.array([tuple(p) for p in pts])); o=tube('cab',[tuple(q) for q in cs(_n.linspace(0,len(pts)-1,22))],.42,'rubber',res=2); colour(o,lambda p:0); add(o)
# upper jaw: a steel edge cut like the bitting of a key
CUT=[-7.9,-7.1,-8.3,-7.3,-8.1,-7.0]
def bit(y0,up,x0=-5.9,x1=5.9):
    xs=np.linspace(x0,x1,13); pts=[]
    for i,x in enumerate(xs): pts.append((x,y0+(.62 if i%2 else -.42)*(1+.35*math.sin(i*2.1))))
    return pts
teeth=bit(-7.35,0); upper=P([(-6.9,-6.35),(-4.7,-5.35),(4.7,-5.35),(6.9,-6.35),(7.0,-7.6)]+[(x,y) for x,y in reversed(teeth)]+[(-7.0,-7.6)]).buffer(-.06).buffer(.06)
add(panel('upper',upper,1.0,F,'steel',off=-.45,bev=.12,step=1.))
for s in(-5.7,-3.0,3.0,5.7): p,n=atF(s,-6.55 if abs(s)>4 else -6.0,.6); add(bolt('b',p,n,.22,'gun'))
# mouth: a loudspeaker with a glowing coil
m=lathe('rim',[(3.0,1.15),(3.1,1.4),(3.5,1.5),(3.9,1.35),(4.0,1.0),(4.0,-1.4)],'gun',44); angle_edges(m); m.data.transform(Matrix.Diagonal((1.22,.92,1,1))); add(put(m,(0,-5.4,-4.0),(0,-1,-.12)))
m=lathe('cone',[(0,.9),(.9,.9),(1.05,.7),(1.05,.2),(3.1,1.2)],'rubber',44); m.data.transform(Matrix.Diagonal((1.22,.92,1,1))); angle_edges(m); add(put(m,(0,-5.4,-4.0),(0,-1,-.12)))
m=lathe('coil',[(1.2,.42),(1.35,.62),(1.55,.62),(1.62,.5)],'glow',56); colour(m,lambda p:0); add(put(m,(0,-5.4,-4.0),(0,-1,-.12)))
for i in range(-2,3): add(rod('gr',(-3.2*math.cos(i*.36),-7.4,-4.0+i*1.1),(3.2*math.cos(i*.36),-7.4,-4.0+i*1.1),.12,'gun',8,.03))
skullO=group(skull,'skull')
# ---------------------------------------------------------------- jaw: two halves that drop, then part
HINGE=(0,-.6,1.0); SJ=F
for k,nm in((1,'jawL'),(-1,'jawR')):
    f=(lambda p:p) if k>0 else sym; J=[]
    tp=[(x,y-.28) for x,y in teeth if x*1>.05]; tp=[(.14,np.interp(.14,[q[0] for q in teeth],[q[1] for q in teeth])-.28)]+tp
    edge=P(tp+[(6.6,-9.2),(6.0,-9.7),(.14,-9.7)]).buffer(-.05).buffer(.05) if k>0 else P([(-x,np.interp(-x,[q[0] for q in teeth],[q[1] for q in teeth])-.28) for x,_ in tp]+[(-6.6,-9.2),(-6.0,-9.7),(-.14,-9.7)]).buffer(-.05).buffer(.05)
    J.append(panel('edge',edge,.8,SJ,'steel',off=-.45,bev=.10,step=.9,back=True))
    chin=cham([(.2,-9.35),(3.6,-9.35),(5.6,-9.7),(9.4,-7.4),(10.9,-7.9),(9.6,-11.0),(6.4,-13.4),(3.0,-15.4),(.2,-15.4)],.35).difference(cham([(5.0,-11.0),(8.3,-9.8),(8.0,-11.0),(5.2,-12.5)],.25))
    J.append(panel('chin',f(chin),1.0,SJ,'armour',off=-.2,bev=.14,step=1.5,back=True)); J.append(panel('chind',f(cham([(4.6,-10.7),(8.7,-9.3),(8.3,-11.4),(4.8,-13.0)],.2)),.2,SJ,'dark',off=-.35,bev=.03,step=1.2))
    for s,t in((1.0,-10.1),(1.0,-14.4),(3.6,-10.1),(9.4,-8.3)): q=SJ(np.array(s*k),np.array(t),np.array(.72)); q2=SJ(np.array(s*k),np.array(t),np.array(1.72)); J.append(bolt('b',tuple(q),tuple(q2-q),.25))
    # arm that carries the half back to its hinge
    arm=cham([(-1.5,1.4),(1.4,1.2),(2.2,-2.6),(5.6,-6.6),(4.6,-8.2),(1.2,-7.4),(-1.2,-3.0)],.5,4).difference(unary_union([Point(1.0,-3.4).buffer(.7),Point(2.7,-5.7).buffer(.6)])); o=plate('arm',arm,.9,'gun',bev=.12,res=1); paint_edges(o); o.data.transform(Matrix.Translation((k*6.1,HINGE[1],HINGE[2]))@Matrix.Rotation(-math.pi/2,4,'Z')); J.append(o)
    h=lathe('hub',[(0,.62),(.8,.62),(.95,.5),(1.5,.5),(1.62,.36),(1.62,-.9)],'steel',36); angle_edges(h); J.append(put(h,(k*6.9,HINGE[1],HINGE[2]),(k,0,0)))
    J.append(rod('pin',(k*5.6,-4.6,-6.4),(k*7.3,-4.6,-6.4),.34,'steel',18))
    group(J,nm,(k*6.8,HINGE[1],HINGE[2]))
# ---------------------------------------------------------------- brows
for k,nm in((1,'browL'),(-1,'browR')):
    f=(lambda p:p) if k>0 else sym; b=cham([(1.25,1.75),(1.75,1.35),(4.6,2.25),(7.6,3.55),(9.6,3.7),(9.9,4.8),(8.2,5.7),(4.2,4.9),(1.35,3.6)],.25)
    G=[panel('brow',f(b),1.2,F,'armour',off=.35,bev=.17,step=1.),panel('browu',f(b.buffer(-.3)),1.2,F,'gun',off=-.8,bev=.08,step=1.1)]
    for s,t in((2.3,2.7),(8.2,4.7)): p,n=atF(s*k,t,1.5); G.append(bolt('b',p,n,.24,'orange' if s>5 else 'steel'))
    c=F(4.4*k,3.4,.6); group(G,nm,tuple(c))
# ---------------------------------------------------------------- eyes: a ball with a lens in it, and two shutters
def ball(nm,k):
    G=[]; o=sphere('b',ER,(0,0,0),'gun',u=24,v=16); o=boolean(o,cyl('c',1.55,3,(0,-ER-.3,0),axis='Y',seg=56)); colour(o,lambda p:0); G.append(o)
    for r0,r1,y,mm in((1.54,1.40,1.80,'steel'),(1.40,1.24,1.68,'gun'),(1.24,1.12,1.56,'steel')): o=lathe('r',[(r0,y-.7),(r0,y),(r0-.05,y+.06),(r1+.05,y+.06),(r1,y),(r1,y-.7)],mm,64); angle_edges(o); G.append(put(o,(0,0,0),(0,-1,0)))
    o=group(G,nm); o.location=(EYE[0]*k,EYE[1],EYE[2]); return o
for k,s in((1,'L'),(-1,'R')):
    ball('eye'+s,k)
    for nm,sg in(('lidU',1),('lidD',-1)):
        n,m=20,9; R0,R1=ER+.10,ER+.34; v=[];fc=[]
        # a quarter of a shell, hinged on the line through both ends
        for R in(R0,R1):
            for i in range(n+1):
                for j in range(m+1):
                    a=math.pi*i/n; b=math.radians(4+88*j/m); x=-math.cos(a)*R; r=math.sin(a)*R; v.append((x,-r*math.cos(b),sg*r*math.sin(b)))
        W=(n+1)*(m+1); idx=lambda q,i,j:q*W+i*(m+1)+j
        for i in range(n):
            for j in range(m): fc.append((idx(1,i,j),idx(1,i+1,j),idx(1,i+1,j+1),idx(1,i,j+1))); fc.append((idx(0,i,j),idx(0,i,j+1),idx(0,i+1,j+1),idx(0,i+1,j)))
            fc.append((idx(0,i,0),idx(0,i+1,0),idx(1,i+1,0),idx(1,i,0))); fc.append((idx(0,i,m),idx(1,i,m),idx(1,i+1,m),idx(0,i+1,m)))
        o=mesh('lid',v,fc,'lid'); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); o=bevel(o,.06,2,40); ar=[p.area for p in o.data.polygons]; colour(o,lambda p:1. if p.area<.02 else 0); o.name=nm+s; o.data.name=nm+s; o.location=(EYE[0]*k,EYE[1],EYE[2])
# ---------------------------------------------------------------- pistons, neck, collar
def sleeve(nm,r,L): o=lathe(nm,[(0,0),(r-.08,0),(r,.08),(r,L-.5),(r+.12,L-.42),(r+.12,L-.08),(r+.02,L),(r*.55,L),(r*.55,L-.3)],'gun',20); angle_edges(o); return o
sleeve('sleeve',.52,3.6); o=lathe('rodp',[(0,0),(.26,0),(.30,.05),(.30,5),(0,5)],'steel',16); colour(o,lambda p:0)
sleeve('nsleeve',.62,5.0); o=lathe('nrod',[(0,0),(.32,0),(.36,.05),(.36,7),(0,7)],'steel',16); colour(o,lambda p:0)
G=[lathe('v',[(1.6,-.55),(3.1,-.55),(3.42,-.35),(3.5,-.1),(3.5,.12),(3.42,.36),(3.1,.55),(1.6,.55)],'steel',48)]; angle_edges(G[0]); g=lathe('v2',[(2.75,-1.0),(2.95,-.8),(2.95,-.5),(2.75,-.3),(2.75,.3),(2.95,.5),(2.95,.8),(2.75,1.0)],'rubber',40); colour(g,lambda p:0); G.append(g)
for a in range(6): q=cube('t',(1.1,.7,.75),(0,0,0)); q=bevel(q,.1,1); angle_edges(q); q.data.materials.append(mat('gun')); q.data.transform(Matrix.Rotation(a*math.pi/3+.5,4,'Z')@Matrix.Translation((3.55,0,0))); G.append(q)
group(G,'vert')
# The chest: a dark frame with separate armour plates bolted on, a beam through to both shoulders, and a lit core where the plates meet
def arcseg(prof,a0,a1,m,n=10,sx=1.32,sy=.96,bev=.12):
    k=len(prof); v=[]; f=[]
    for i in range(n+1):
        a=a0+(a1-a0)*i/n
        for r,z in prof: v.append((r*math.cos(a)*sx,r*math.sin(a)*sy,z))
    for i in range(n):
        for q in range(k): f.append((i*k+q,i*k+(q+1)%k,(i+1)*k+(q+1)%k,(i+1)*k+q))
    f.append(tuple(range(k))[::-1]); f.append(tuple(n*k+q for q in range(k))); o=mesh('seg',v,f,m); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); o=bevel(o,bev,1,38)
    ar=np.array([p.area for p in o.data.polygons]); return colour(o,lambda p:1. if p.area<.09 else 0)
D=math.radians; G=[]
o=lathe('col2',[(3.3,1.2),(3.5,1.7),(4.1,1.7),(4.3,1.2),(4.3,.4)],'steel',56); angle_edges(o); G.append(o)
o=lathe('frame',[(3.6,.9),(4.6,.7),(6.2,-.5),(7.2,-2.2),(7.4,-4.6),(7.0,-9),(5,-14)],'dark',56); o.data.transform(Matrix.Diagonal((1.3,.94,1,1))); colour(o,lambda p:0); G.append(o)
up=[(4.9,1.15),(6.5,.45),(7.75,-.95),(8.25,-2.5),(7.75,-2.6),(7.25,-1.3),(6.2,-.15),(4.8,.5)]; lo=[(8.35,-3.0),(8.55,-4.6),(8.2,-6.6),(7.7,-6.6),(8.0,-4.6),(7.8,-3.1)]
for k in(1,-1):
    m=lambda a:(-90+k*a)
    for a,b,pr in((11,52,up),(57,112,up),(118,172,up),(15,60,lo),(66,120,lo)): x,y=sorted((D(m(a)),D(m(b)))); G.append(arcseg(pr,x,y,'armour' if pr is up else 'gun',n=8))
    for a,r,z in((15,5.6,1.05),(48,5.6,1.05),(16,7.95,-1.5),(47,7.95,-1.5),(61,5.6,1.05),(108,5.6,1.05),(62,7.95,-1.5),(107,7.95,-1.5)): t=D(m(a)); G.append(bolt('b',(r*math.cos(t)*1.32,r*math.sin(t)*.96,z-.12),(math.cos(t)*(.35 if z>0 else 1),math.sin(t)*(.35 if z>0 else 1),1 if z>0 else .55),.3))
    # shoulder: beam, socket and the ram that carries the arm
    G.append(rod('beam',(k*5.5,-.6,-2.2),(k*12.6,-1,-1.2),1.7,'gun',28,.15)); o=lathe('cup',[(0,-1.2),(3.3,-1.2),(3.9,-.6),(4.25,.9),(4.2,1.5),(3.85,1.5),(3.7,.8),(0,.2)],'gun',40); angle_edges(o); G.append(put(o,(k*12.7,-1,-1.1),(k,0,0)))
    for y in(-4.2,2.6): G.append(rod('ram',(k*6.4,y,-3.4),(k*10.2,y*.72-.5,-2.),.62,'gun',16)); G.append(rod('ram2',(k*10.,y*.73-.5,-2.05),(k*12.8,y*.55-.6,-1.3),.36,'steel',14))
    c=tube('hose',[(k*3.4,-3.6,.9),(k*4.6,-6.2,1.7),(k*8.0,-6.8,.2),(k*11.2,-4.0,-.6)],.42,'rubber',res=4); colour(c,lambda p:0); G.append(c)
o=arcseg([(4.7,1.0),(6.3,.3),(7.4,-1.1),(7.85,-3.2),(7.2,-3.2),(6.9,-1.5),(6.0,-.2),(4.6,.4)],D(-98.5),D(-81.5),'gun',n=6); G.append(o)
for i in range(4): t=i/3; r=5.5+2.0*t; z=.85-1.9*t*t-.35*t; q=cube('v',(1.15,.5,.26),(0,0,0)); q=bevel(q,.06,1); colour(q,lambda p:0); q.data.materials.append(mat('orange')); q.data.transform(Matrix.Translation((0,-r*.96,z))@Matrix.Rotation(.55+.5*t,4,'X')); G.append(q)
group(G,'collar')
export('/home/claude/work/robot/head.glb')
