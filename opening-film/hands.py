# The two shots where he moves: typing (B), and slamming the lock (E). usage: hands.py B|E tag w h spp f0 f1 [step]
from shots import *; import time, json, random, numpy as np, os
from man import body, turn; from mathutils import Matrix, noise; from dress import grid
which,tag,W,H,spp,f0,f1=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:8]); step=int(sys.argv[8]) if len(sys.argv)>8 else 1
bpy.ops.wm.open_mainfile(filepath='/home/claude/work/cine/set.blend'); sc=bpy.context.scene; D=bpy.data; o,a=body(); o.name='Body'; HIP=.56-.049; skin=D.materials['skin']; o.data.materials.append(skin); D.objects['Man'].hide_render=True
m=o.modifiers.new('s','SUBSURF'); m.levels=0; m.render_levels=1
P=lambda n:a.matrix_world@a.pose.bones[n].head
T=lambda n:a.matrix_world@a.pose.bones[n].tail
def aim(n,end,target):
    bpy.context.view_layer.update(); p=a.pose.bones[n]; h=P(n); u=(P(end)-h).normalized(); w=(Vector(target)-h).normalized(); q=u.rotation_difference(w).to_matrix().to_4x4(); p.matrix=a.matrix_world.inverted()@Matrix.Translation(h)@q@Matrix.Translation(-h)@a.matrix_world@p.matrix; bpy.context.view_layer.update()
def reach(s,wrist,pole):
    h=P('upperarm01.'+s); L1=(P('lowerarm01.'+s)-h).length; L2=(P('wrist.'+s)-P('lowerarm01.'+s)).length; d=Vector(wrist)-h; Dd=min(d.length,(L1+L2)*.985); d.normalize(); A=(L1*L1-L2*L2+Dd*Dd)/(2*Dd); Hh=math.sqrt(max(0,L1*L1-A*A)); pl=Vector(pole); pl=(pl-d*pl.dot(d)).normalized(); aim('upperarm01.'+s,'lowerarm01.'+s,h+d*A+pl*Hh); aim('lowerarm01.'+s,'wrist.'+s,h+d*Dd)
def palm(s,k,f,want):          # hand along f, thumb side towards want
    f=Vector(f).normalized(); 
    for b,part in(('lowerarm02.'+s,.5),('wrist.'+s,1)):
        if b[0]=='w': aim(b,'finger3-1.'+s,P(b)+f)
        c=P('finger2-1.'+s)-P('finger5-1.'+s); ax=(P('finger3-1.'+s)-P('wrist.'+s)).normalized(); c=(c-ax*c.dot(ax)).normalized(); w=Vector(want); w=(w-ax*w.dot(ax)).normalized(); turn(a,b,ax,math.degrees(math.atan2(c.cross(w).dot(ax),c.dot(w)))*part)
def curl(s,k,n,d1,d2,d3):
    ax=(P('finger5-1.'+s)-P('finger2-1.'+s)).normalized()*k*1.0
    for j,d in((1,d1),(2,d2),(3,d3)): turn(a,f'finger{n}-{j}.{s}',ax,d)
def seat():
    a.location=(0,0,HIP); bpy.context.view_layer.update()
    for s,k in(('L',1),('R',-1)): turn(a,'upperleg01.'+s,(1,0,0),-84); turn(a,'upperleg01.'+s,(0,0,1),k*6); turn(a,'lowerleg01.'+s,(1,0,0),78)
    for n,d in(('spine05',-4),('spine04',3),('spine03',5),('spine02',5),('spine01',4),('neck01',6),('neck02',3),('head',-9)): turn(a,n,(1,0,0),d)
seat(); base={b.name:b.matrix_basis.copy() for b in a.pose.bones}
def reset(names=None):
    for b in a.pose.bones:
        if names is None or any(b.name.startswith(q) for q in names): b.matrix_basis=base[b.name]
    bpy.context.view_layer.update()
def key(f):
    for b in a.pose.bones: b.rotation_mode='QUATERNION'; b.keyframe_insert('rotation_quaternion',frame=f)
def both():
    for s,k in(('L',1),('R',-1)): turn(a,'clavicle.'+s,(0,1,0),k*3); reach(s,(k*.125,-.44,.795),(k*.75,.25,-1)); palm(s,k,(-k*.12,-1,-.10),(-k,0,0))
caps=[q for q in sc.objects if q.name.startswith('Cap') and q.type=='MESH']
if which=='B':
    rnd=random.Random(5); taps=[]
    for s in 'LR':
        t=rnd.random()*3
        while t<60: taps.append((s,rnd.choice([2,3,4,2,3,5]),t)); t+=2.6+rnd.random()*3.4
    both(); bpy.context.view_layer.update(); base2={b.name:b.matrix_basis.copy() for b in a.pose.bones}; rest={}
    for s,k in(('L',1),('R',-1)):
        for n in range(2,6):
            lo,hi=-55,75
            for _ in range(9):
                mid=(lo+hi)/2
                for j in(1,2,3): a.pose.bones[f'finger{n}-{j}.{s}'].matrix_basis=base2[f'finger{n}-{j}.{s}']
                bpy.context.view_layer.update(); curl(s,k,n,mid,30,18); z=T(f'finger{n}-3.{s}').z
                if z>.7865: lo=mid
                else: hi=mid
            rest[s,n]=mid
        print(s,[round(v) for v in (rest[s,n] for n in range(2,6))],[tuple(round(c,3) for c in T(f'finger{n}-3.{s}')) for n in range(2,6)])
    for f in range(f0-1,f1+2):
        for b in a.pose.bones: b.matrix_basis=base2[b.name]
        bpy.context.view_layer.update(); down={}
        for s,k in(('L',1),('R',-1)):
            for n in range(2,6):
                e=0
                for q in taps:
                    if q[0]==s and q[1]==n: x=(f-q[2])/2.2; e=max(e,math.sin(max(0,min(1,(x+.6)/1.6))*math.pi)) if -.6<x<1 else e
                lift=.30*math.sin(f*.21+n*1.7+k)+.2*math.sin(f*.37+n*2.9); curl(s,k,n,rest[s,n]-7+lift*6+e*15,30+e*4,18); down[s,n]=e
            turn(a,'finger1-2.'+s,(0,0,1),k*(8+3*math.sin(f*.3)))
        for c in caps: c.location.z=c.get('z0',c.location.z); c['z0']=c.location.z
        for (s,n),e in down.items():
            if e>.45: t=T(f'finger{n}-3.{s}'); c=min(caps,key=lambda q:(q.location.x-t.x)**2+(q.location.y-t.y)**2); c.location.z=c['z0']-.0028*min(1,(e-.45)*2.6)
        key(f); [c.keyframe_insert('location',index=2,frame=f) for c in caps]
    light(sc,('main','side','warm'),main=(.50,.66,1),ms=1.9)
else:
    both(); 
    for n in range(2,6): curl('R',-1,n,18,34,22)
    H0=D.objects['Hoodie'].copy(); H0.data=H0.data.copy(); sc.collection.objects.link(H0); D.objects['Hoodie'].hide_render=True
    import bmesh; bm=bmesh.new(); bm.from_mesh(H0.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x>.10 and v.co.y<-.06 or v.co.x>.215],context='VERTS'); bm.to_mesh(H0.data); bm.free()
    for q in [q for q in sc.objects if q.name.startswith('Cuff')]:
        if sum((v.co.x for v in q.data.vertices))>0: q.hide_render=True
    btn=D.objects['Button']; led=D.objects; path=[(0,(.42,-.22,1.13)),(3,(.415,-.27,1.10)),(6,(.392,-.385,.985)),(8,(.388,-.408,.8735)),(9,(.388,-.408,.8665)),(12,(.388,-.409,.8675)),(40,(.389,-.408,.8685))]; arm=('clavicle.L','shoulder01.L','upperarm','lowerarm','wrist','finger'); start={b.name:b.matrix_basis.copy() for b in a.pose.bones}
    def at(f):
        for (t0,p0),(t1,p1) in zip(path,path[1:]):
            if t0<=f<=t1: u=(f-t0)/(t1-t0); u=u*u*(3-2*u) if t1<6 or t0>8 else u**1.25; return Vector(p0).lerp(Vector(p1),u)
        return Vector(path[-1][1] if f>0 else path[0][1])
    for f in range(f0-1,f1+2):
        for b in a.pose.bones:
            if b.name.endswith('.L') and b.name.startswith(arm): b.matrix_basis=base[b.name]
        bpy.context.view_layer.update(); w=at(f); hit=max(0,min(1,(f-3)/5)); turn(a,'clavicle.L',(0,1,0),3); reach('L',w,(.9,.35,-.35)); palm('L',1,(-.06,-1,.55-.60*hit),(-1,0,.05))
        for n in range(2,6): curl('L',1,n,-6+10*hit+(n-3)*1.5,10+8*hit,8+6*hit); 
        turn(a,'finger1-1.L',(0,0,1),-16); key(f)
        btn.location.z=btn.get('z0',btn.location.z); btn['z0']=btn.location.z; btn.location.z-=.0115*max(0,min(1,(f-7.6)/1.2)); btn.keyframe_insert('location',index=2,frame=f)
    sc.frame_set(f1); bpy.context.view_layer.update(); cloth=D.materials['fabric']
    def tube(p0,p1,r0,r1,bone,rib=False,n=70,k=110):
        d=(p1-p0); L=d.length; d.normalize(); x=d.orthogonal().normalized(); y=d.cross(x); R=[]
        for i in range(n):
            u=i/(n-1); r=r0+(r1-r0)*u; R.append([p0+d*L*u+(x*math.cos(q)+y*math.sin(q))*((r+.0011*math.sin(q*44)) if rib else r*(1+.13*noise.noise(Vector((u*9+math.cos(q)*.8,math.sin(q)*1.3,3)))+.05*noise.noise(Vector((u*26,math.cos(q)*2,math.sin(q)*2))))) for q in (j/k*2*math.pi for j in range(k))])
        t=grid('Sleeve',R,cloth,True); mw=t.matrix_world.copy(); t.parent=a; t.parent_type='BONE'; t.parent_bone=bone; bpy.context.view_layer.update(); t.matrix_world=mw; return t
    e,w,s=P('lowerarm01.L'),P('wrist.L'),P('upperarm01.L'); d=(w-e).normalized(); tube(e-d*.03,w-d*.040,.064,.047,'lowerarm01.L'); tube(w-d*.052,w+d*.004,.0355,.0315,'lowerarm02.L',True,16,176); tube(s,e+(e-s).normalized()*.02,.078,.062,'upperarm02.L')
    al,be=[next(q for q in sc.objects if q.name==n) for n in('AlarmA','AlarmB')]
    light(sc,('main','side','warm','redA','redB'),main=(1,.22,.06),side=(1,.08,.03),ms=1.1,ss=.6)
    for f in range(f0-1,f1+2): al.data.energy=30+75*max(0,math.sin(f*.42))**2; be.data.energy=30+75*max(0,math.sin(f*.42+1.7))**2; [q.data.keyframe_insert('energy',frame=f) for q in(al,be)]
setcam(sc,which); cycles(sc,W,H,spp,5); sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.03; r=sc.render; r.use_motion_blur=True; r.motion_blur_shutter=.5; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='16'; os.makedirs('fr',exist_ok=True)
for f in range(f0,f1+1,step):
    p=f'/home/claude/work/cine/fr/{which}{tag}_{f:03d}.exr'
    if os.path.exists(p): continue
    sc.frame_set(f); r.filepath=p+'.tmp.exr'; t=time.time(); bpy.ops.render.render(write_still=True); os.rename(p+'.tmp.exr',p); print('frame',which,f,round(time.time()-t),flush=True)
