# Seats the man, dresses him, and saves actor.blend
import sys; sys.path.insert(0,'/home/claude/work/cine'); from man import *
import random; random.seed(4); np.random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; o,a=body(); HIP=.56-.049
P=lambda n:a.matrix_world@a.pose.bones[n].head
def aim(n,end,target):
    bpy.context.view_layer.update(); p=a.pose.bones[n]; h=P(n); u=(P(end)-h).normalized(); w=(Vector(target)-h).normalized(); q=u.rotation_difference(w).to_matrix().to_4x4(); M=a.matrix_world.inverted()@Matrix.Translation(h)@q@Matrix.Translation(-h)@a.matrix_world@p.matrix; p.matrix=M; bpy.context.view_layer.update()
def reach(s,wrist,pole):
    h=P('upperarm01.'+s); L1=(P('lowerarm01.'+s)-h).length; L2=(P('wrist.'+s)-P('lowerarm01.'+s)).length; w=Vector(wrist); d=w-h; D=min(d.length,(L1+L2)*.985); d.normalize(); A=(L1*L1-L2*L2+D*D)/(2*D); H=math.sqrt(max(0,L1*L1-A*A)); pl=Vector(pole); pl=(pl-d*pl.dot(d)).normalized(); e=h+d*A+pl*H; aim('upperarm01.'+s,'lowerarm01.'+s,e); aim('lowerarm01.'+s,'wrist.'+s,h+d*D)
def pose():
    a.location=(0,0,HIP); bpy.context.view_layer.update()
    for s,k in(('L',1),('R',-1)):
        turn(a,'upperleg01.'+s,(1,0,0),-84); turn(a,'upperleg01.'+s,(0,0,1),k*6); turn(a,'lowerleg01.'+s,(1,0,0),78); turn(a,'foot.'+s,(1,0,0),4)
    for n,d in(('spine05',-4),('spine04',3),('spine03',5),('spine02',5),('spine01',4),('neck01',6),('neck02',3),('head',-9)): turn(a,n,(1,0,0),d)
    for s,k in(('L',1),('R',-1)):
        turn(a,'clavicle.'+s,(0,1,0),k*3); reach(s,(k*.125,-.44,.795),(k*.75,.25,-1)); aim('wrist.'+s,'finger3-1.'+s,P('wrist.'+s)+Vector((-k*.12,-1,-.10)))
def key(f):
    for b in a.pose.bones: b.rotation_mode='QUATERNION'; b.keyframe_insert('rotation_quaternion',frame=f); b.keyframe_insert('location',frame=f)
    a.keyframe_insert('location',frame=f)
def palm_down():
    for s,k in(('L',1),('R',-1)):
        bpy.context.view_layer.update(); w=P('wrist.'+s); f=(P('finger3-1.'+s)-w).normalized(); c=(P('finger2-1.'+s)-P('finger5-1.'+s)); c=(c-f*c.dot(f)).normalized(); want=Vector((-k,0,0)); want=(want-f*want.dot(f)).normalized(); ang=math.degrees(math.atan2(c.cross(want).dot(f),c.dot(want))); turn(a,'lowerarm02.'+s,f,ang*.5); aim('wrist.'+s,'finger3-1.'+s,P('wrist.'+s)+f); w=P('wrist.'+s); c=(P('finger2-1.'+s)-P('finger5-1.'+s)); f=(P('finger3-1.'+s)-w).normalized(); c=(c-f*c.dot(f)).normalized(); ang=math.degrees(math.atan2(c.cross(want).dot(f),c.dot(want))); turn(a,'wrist.'+s,f,ang)
        for n in range(2,6):
            for j,d in((1,18),(2,34),(3,22)): turn(a,f'finger{n}-{j}.{s}',(-1,0,0) if True else 0,-d*(1+.12*(n-3)))
        for j,d in((2,10),(3,18)): turn(a,f'finger1-{j}.{s}',(0,0,1),k*d)
key(1); pose(); palm_down(); key(26); key(60)
if __name__=='__main__':
    # ---- hoodie: the body's own skin over trunk and arms, let out, then left to fall as cloth while he sits down
    sc.frame_set(1); dg=bpy.context.evaluated_depsgraph_get(); vg={g.name:g.index for g in o.vertex_groups}; grp=lambda pre:{i for n,i in vg.items() if n.startswith(pre)}
    up=grp(('spine','clavicle','shoulder','breast','upperarm','lowerarm','pelvis')); 
    share=np.zeros(len(o.data.vertices)); 
    for v in o.data.vertices: share[v.index]=sum(g.weight for g in v.groups if g.group in up)
    co=np.array([v.co for v in o.data.vertices]); wr=.415
    keep=(share>.5)&(co[:,2]>-.03)&(co[:,2]<.615)&(np.hypot(co[:,0],co[:,1]*.6)<9); arm=np.abs(co[:,0])>.2
    dist=np.abs(co[:,0]); keep&=~(dist>.418)
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not keep[v.index]],context='VERTS'); me=bpy.data.meshes.new('hoodie'); bm.to_mesh(me); bm.free(); h=bpy.data.objects.new('hoodie',me); bpy.context.collection.objects.link(h)
    for g in o.vertex_groups: h.vertex_groups.new(name=g.name)
    bpy.context.view_layer.objects.active=h; h.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0004); bpy.ops.object.mode_set(mode='OBJECT')
    # weights by nearest skin, so it can follow the pose loosely at the hem and cuffs
    from mathutils.kdtree import KDTree
    kd=KDTree(len(co)); [kd.insert(c,i) for i,c in enumerate(co)]; kd.balance(); src=[{g.group:g.weight for g in v.groups} for v in o.data.vertices]
    for v in h.data.vertices:
        _,i,_=kd.find(v.co)
        for g,w in src[i].items(): h.vertex_groups[g].add([v.index],w,'REPLACE')
    m=h.modifiers.new('sub','SUBSURF'); m.levels=m.render_levels=2; bpy.ops.object.modifier_apply(modifier='sub')
    m=h.modifiers.new('sm','SMOOTH'); m.iterations=6; m.factor=.5; bpy.ops.object.modifier_apply(modifier='sm')
    bm=bmesh.new(); bm.from_mesh(h.data); bm.normal_update()
    for v in bm.verts: k=min(1,max(0,(abs(v.co.x)-.2)/.2)); v.co+=v.normal*(.024*(1-k)+.017*k+(.010 if v.co.z<.12 and abs(v.co.x)<.25 else 0))
    bm.to_mesh(h.data); bm.free()
    pin=h.vertex_groups.new(name='pin'); hc=np.array([v.co for v in h.data.vertices])
    for v in h.data.vertices: x=abs(v.co.x); w=max(min(1,(x-.385)/.02),min(1,(.005-v.co.z)/.02) if x<.25 else 0,min(1,(v.co.z-.585)/.02)*.8 if x<.12 else 0); 
    for v in h.data.vertices:
        x=abs(v.co.x); w=max(min(1,(x-.385)/.02),min(1,(.005-v.co.z)/.02) if x<.25 else 0,min(1,(v.co.z-.575)/.02)*.9 if x<.12 else 0)
        if w>0: pin.add([v.index],w,'REPLACE')
    h.parent=a; m=h.modifiers.new('rig','ARMATURE'); m.object=a
    c=h.modifiers.new('cloth','CLOTH'); s=c.settings; s.quality=7; s.mass=.32; s.tension_stiffness=14; s.compression_stiffness=9; s.shear_stiffness=5; s.bending_stiffness=.22; s.tension_damping=4; s.vertex_group_mass='pin'; s.pin_stiffness=1; s.shrink_min=-.07; c.collision_settings.collision_quality=3; c.collision_settings.distance_min=.004; c.point_cache.frame_start=1; c.point_cache.frame_end=48
    o.modifiers.new('col','COLLISION'); o.collision.thickness_outer=.006; o.collision.cloth_friction=12
    import time; t=time.time()
    for f in range(1,49): sc.frame_set(f)
    print('cloth',round(time.time()-t)); dg=bpy.context.evaluated_depsgraph_get()
    def freeze(ob,name):
        e=ob.evaluated_get(dg); me=bpy.data.meshes.new_from_object(e); me.transform(ob.matrix_world); n=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(n); [setattr(p,'use_smooth',True) for p in me.polygons]; return n
    H=freeze(h,'Hoodie'); M=freeze(o,'Man'); print('hood z',min(v.co.z for v in H.data.vertices),max(v.co.z for v in H.data.vertices))
    json.dump({n:list(P(n)) for n in a.data.bones.keys()},open('joints.json','w'))
    bpy.data.objects.remove(h); bpy.data.objects.remove(o); bpy.data.objects.remove(a); bpy.ops.wm.save_as_mainfile(filepath='/home/claude/work/cine/actor0.blend')
