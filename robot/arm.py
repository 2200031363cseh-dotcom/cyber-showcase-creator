from rlib import *
import importlib.util
sp=importlib.util.spec_from_file_location('ha','/home/claude/work/head/arm.py'); HA=importlib.util.module_from_spec(sp); sp.loader.exec_module(HA)
reset(); cv=lambda p: Vector((float(p[0]),-float(p[2]),float(p[1])))
J=[cv(p) for p in (HA.heads-HA.heads[0])*10]; T=[cv(p) for p in (HA.tails-HA.heads[0])*10]; NAMES=['upper','fore','hand']+[f'f{a}{b}' for a in range(5) for b in range(3)]
ALL={n:[] for n in NAMES}
u0=(J[1]-J[0]); f0=(J[2]-J[1]); hinge=u0.cross(f0).normalized(); fing=(J[9]-J[2]).normalized(); acr=(J[6]-J[15]).normalized(); palm=fing.cross(acr).normalized()      # palm: the way the palm faces
def seat(o,at,z,x=None):
    """z along the bone, x sideways"""
    z=Vector(z).normalized(); x=Vector(x) if x is not None else Vector((1,0,0)); x=(x-z*x.dot(z)).normalized(); y=z.cross(x); M=Matrix((x,y,z)).transposed().to_4x4(); o.data.transform(Matrix.Translation(at)@M); return o
def box(size,loc=(0,0,0),m='gun',b=.12,taper=1.): 
    o=cube('q',size); 
    if taper!=1:
        for v in o.data.vertices:
            if v.co.z>0: v.co.x*=taper; v.co.y*=taper
    o=bevel(o,b,1,30); angle_edges(o); o.data.transform(Matrix.Translation(loc)); o.data.materials.append(mat(m)); return o
def turn(prof,m,seg=28,big=None): o=lathe('l',prof,m,seg); angle_edges(o,big); return o
def tubefn(prof):
    zs,rs=zip(*prof)
    return lambda s,t,d: np.stack([np.sin(np.asarray(s)/5.)*(np.interp(t,zs,rs)+d),-np.cos(np.asarray(s)/5.)*(np.interp(t,zs,rs)+d),np.asarray(t)*1.],-1)
def limb(key,a,b,r0,r1,side,cut0,cut1):
    L=(b-a).length; d=(b-a); G=[]
    G.append(turn([(0,cut0),(1.5,cut0),(1.7,cut0+.3),(1.7,L-cut1-.3),(1.5,L-cut1),(0,L-cut1)],'steel',24))
    fn=tubefn([(cut0,r0*.86),(cut0+L*.25,r0),(L*.6,(r0+r1)/2),(L-cut1,r1)]); z0,z1=cut0+1.1,L-cut1-.9; W=5*math.pi*2
    for c,w,mm in((0,.29,'armour'),(W*.36,.24,'armour'),(-W*.36,.24,'armour')):
        h=W*w/2; pl=cham([(c-h,z0+1.2),(c-h*.6,z0),(c+h*.6,z0),(c+h,z0+1.2),(c+h*.9,z1-1.6),(c+h*.5,z1),(c-h*.5,z1),(c-h*.9,z1-1.6)],.3)
        if c==0: pl=pl.difference(cham([(-1.1,z0+3.0),(1.1,z0+3.0),(1.1,z1-5),(-1.1,z1-5)],.4))
        G.append(panel('p',pl,.7,fn,mm,off=-.1,bev=.12,step=1.5))
        for t in(z0+1.5,z1-1.9): q=fn(np.array(c+h*.5),np.array(t),np.array(.55)); q2=fn(np.array(c+h*.5),np.array(t),np.array(1.5)); G.append(bolt('b',tuple(q),tuple(q2-q),.26))
    for i in range(3): G.append(turn([(1.7,cut0+3+i*(L-cut0-cut1-6)/2),(r1*.98,cut0+3.1+i*(L-cut0-cut1-6)/2),(r1*.98,cut0+3.8+i*(L-cut0-cut1-6)/2),(1.7,cut0+3.9+i*(L-cut0-cut1-6)/2)],'dark',24))
    for k in(1,-1): o=tube('cb',[(k*(r1*.62),r0*.62,cut0+.6),(k*(r0*.8),r0*.92,L*.35),(k*(r0*.7),r0*.85,L*.6),(k*(r1*.55),r1*.6,L-cut1)],.34,'rubber',res=2); colour(o,lambda p:0); G.append(o)
    # a piston along the inside
    p0,p1=Vector((0,r0*.95,cut0+1.0)),Vector((0,r1*.95,L-cut1-1.2)); mid=p0.lerp(p1,.56); G.append(rod('s',p0,mid,.62,'gun',18)); G.append(rod('s',mid,p1,.34,'steel',14)); 
    for o in G: seat(o,a,d,side); ALL[key].append(o)
limb('upper',J[0],J[1],4.0,3.3,hinge,1.5,3.0); limb('fore',J[1],J[2],3.7,2.5,hinge,3.2,1.7)
# elbow and shoulder joints: discs on the hinge
def hub(key,at,ax,r,w):
    for k in(1,-1):
        o=turn([(0,w+.25),(r*.28,w+.25),(r*.34,w+.1),(r*.62,w+.1),(r*.70,w-.1),(r*.92,w-.1),(r,w-.35),(r,0),(0,0)],'gun',44); seat(o,at,ax*k); ALL[key].append(o)
        o=turn([(r*.66,w+.0),(r*.66,w+.16),(r*.82,w+.16),(r*.82,w+.0)],'orange',44); colour(o,lambda p:.4); seat(o,at,ax*k); ALL[key].append(o)
hub('upper',J[1],hinge,3.0,2.5); o=turn([(0,-1.6),(2.2,-1.6),(2.2,1.6),(0,1.6)],'steel',36); seat(o,J[1],hinge); ALL['fore'].append(o); ALL['upper'].append(seat(sphere('sh',3.6,(0,0,0),'gun',u=32,v=20),J[0],u0)); colour(ALL['upper'][-1],lambda p:0)
# ---- hand
ho=J[2]; hx=acr; 
ALL['hand'].append(seat(turn([(0,-1.9),(1.9,-1.9),(2.15,-1.6),(2.15,-1.0),(1.8,-.7),(1.8,.4),(2.3,.7),(2.3,1.4),(0,1.5)],'steel',32),ho,fing,hx))
bases=[J[3+3*i] for i in range(1,5)]; loc=lambda p:Vector(((p-ho).dot(hx),(p-ho).dot(palm),(p-ho).dot(fing))); B=[loc(b) for b in bases]; HM=Matrix((hx,palm,fing)).transposed().to_4x4(); HM=Matrix.Translation(ho)@HM
def onhand(o): o.data.transform(HM); ALL['hand'].append(o); return o
out=P([(-1.6,1.0),(1.7,1.0),(B[0].x+1.0,3.2),(B[0].x+1.05,B[0].z-.5),(B[1].x+.1,B[1].z-.35),(B[2].x-.1,B[2].z-.35),(B[3].x-1.0,B[3].z-.5),(B[3].x-.9,3.4)]).buffer(.05)
for poly,th,y,m,b in((out,1.5,0,'gun',.22),(out.buffer(-.35),.55,-1.0,'armour',.13),(out.buffer(-.55),.3,.86,'dark',.1)):
    o=plate('pl',poly,th,m,bev=b,res=1); paint_edges(o); o.data.transform(Matrix.Translation((0,y,0))); onhand(o)
for i,b in enumerate(B):
    onhand(rod('td',(b.x*.55,-1.5,2.0),(b.x,-1.25,b.z-.6),.17,'steel',8,.04)); onhand(rod('kn',(b.x-.92,b.y,b.z),(b.x+.92,b.y,b.z),.62,'steel',18))
onhand(bolt('b',(0,-1.38,4.4),(0,-1,0),.42,'orange')); 
# the palm: grip pads, the plate over the motor, and the tendons that run to each finger
def pad(poly,y,th,m,b=.12): o=plate('pad',poly,th,m,bev=b,res=2); paint_edges(o); o.data.transform(Matrix.Translation((0,y,0))); return onhand(o)
zc=(B[0].z+3.0)/2-.35; zt=min(b.z for b in B)
for b in B: pad(cham([(b.x-.74,b.z-2.0),(b.x+.74,b.z-2.0),(b.x+.80,b.z-.75),(b.x-.80,b.z-.75)],.25),1.18,.62,'rubber',.16); onhand(bolt('b',(b.x,1.0,b.z-2.45),(0,1,0),.24))
pad(P([(math.cos(q*math.pi/4+math.pi/8)*2.05,zc+math.sin(q*math.pi/4+math.pi/8)*1.75) for q in range(8)]),1.12,.42,'steel',.14)
o=turn([(.55,.0),(.55,.34),(.95,.34),(1.02,.26),(1.02,0)],'gun',36); onhand(put(o,(0,1.32,zc),(0,1,0))); o=turn([(0,0),(0,.30),(.42,.30),(.50,.22),(.50,0)],'orange',28); onhand(put(o,(0,1.32,zc),(0,1,0)))
for q in range(4): c=q*math.pi/2+math.pi/4; onhand(bolt('b',(math.cos(c)*1.45,1.36,zc+math.sin(c)*1.2),(0,1,0),.2))
for k in(1,-1): pad(cham([(k*.35,1.25),(k*1.75,1.25),(k*2.3,2.6),(k*1.4,3.0),(k*.35,2.7)][::k],.25),1.14,.5,'rubber',.16)
for b in B: onhand(rod('t2',(b.x*.5,1.12,zc+1.5),(b.x*.93,1.12,b.z-2.0),.13,'steel',8,.03))

# ---- fingers
for a in range(5):
    for b in range(3):
        i=3+a*3+b; key=NAMES[i]; p,q=J[i],T[i]; d=(q-p); L=d.length; d.normalize(); pn=palm if a else (palm*.6-acr*.0+(-hx)*.0+Vector((0,0,0))); 
        ax=d.cross(palm).normalized() if a else d.cross(palm*.6-acr*.8).normalized(); s=[1.,.9,.8][b]*(1.1 if a==0 else .92 if a==4 else 1.)*1.0; y=d.cross(ax)      # y: away from the palm side
        G=[]; w=1.34*s; end=L-(.55*s if b<2 else -.25)
        G.append(box((w*.74,w*.70,max(.6,end-.5)),(0,.02,(end+.5)/2),'gun',.10)); G.append(box((w*.98,.36*s,max(.5,end-1.25)),(0,.56*s,(end+.9)/2),'armour' if b<2 else 'steel',.09)); G.append(box((w*.80,.34*s,max(.5,end-1.05)),(0,-.52*s,(end+.7)/2),'rubber',.10))
        r=rod('h',(-w*.60,0,0),(w*.60,0,0),.56*s,'steel',18); G.append(r); G.append(rod('hc',(-w*.66,0,0),(w*.66,0,0),.27*s,'orange' if b==0 else 'gun',12,.04))
        if b==2: o=lathe('tip',[(0,1.0*s),(.30*s,.92*s),(.50*s,.62*s),(.58*s,.1),(.58*s,-.5*s),(0,-.5*s)],'rubber',16); colour(o,lambda p:0); o.data.transform(Matrix.Translation((0,0,L-.45*s))); G.append(o)
        else: G.append(rod('tn',(0,.88*s,.9),(0,.80*s,end-.2),.12,'steel',7,.03))
        sgn=1 if y.dot(palm)<0 else -1
        for o in G:
            z=d; x=ax; yy=y*sgn; M=Matrix((x,yy,z)).transposed().to_4x4()
            if M.determinant()<0: M=Matrix((-x,yy,z)).transposed().to_4x4()
            o.data.transform(Matrix.Translation(p)@M); ALL[key].append(o)
for k,G in ALL.items(): group(G,k)
export('/home/claude/work/robot/arm.glb'); print('TRIS',{o.name:sum(len(p.vertices)-2 for p in o.data.polygons) for o in bpy.data.objects})
import json; f3=lambda v:[round(v.x,4),round(v.z,4),round(-v.y,4)]; json.dump({'joints':[f3(v) for v in J],'tips':[f3(v) for v in T],'parents':HA.par},open('/home/claude/work/robot/rig.json','w'))
