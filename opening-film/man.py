# The person at the desk. MakeHuman base mesh (CC0), posed on its own skeleton, dressed in a hoodie that is simulated as cloth. Metres, z up, facing +y.
import bpy, json, math, numpy as np, bmesh
from mathutils import Vector, Matrix, Quaternion, Euler
S='/home/claude/work/head/src/'
def conv(p): return (p[0]*.1, -p[2]*.1, p[1]*.1)          # decimetres, y up -> metres, z up. Faces -y
def body():
    v=[];f=[];g='';fg=[]
    for l in open(S+'mh_base.obj'):
        if l[:2]=='v ': v.append([float(x) for x in l.split()[1:4]])
        elif l[:2]=='g ': g=l.split()[1]
        elif l[:2]=='f ' and g=='body': f.append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    R=json.load(open(S+'mh_default.mhskel')); W=json.load(open(S+'mh_default_weights.mhw'))['weights']; V=np.array(v)
    J={k:V[i].mean(0) for k,i in R['joints'].items()}
    used=sorted({i for q in f for i in q}); mp={o:n for n,o in enumerate(used)}
    me=bpy.data.meshes.new('man'); me.from_pydata([conv(V[i]) for i in used],[],[[mp[i] for i in q] for q in f]); me.update(); o=bpy.data.objects.new('man',me); bpy.context.collection.objects.link(o)
    for p in me.polygons: p.use_smooth=True
    ad=bpy.data.armatures.new('rig'); a=bpy.data.objects.new('rig',ad); bpy.context.collection.objects.link(a); bpy.context.view_layer.objects.active=a; bpy.ops.object.mode_set(mode='EDIT')
    for n,b in R['bones'].items(): e=ad.edit_bones.new(n); e.head=conv(J[b['head']]); e.tail=conv(J[b['tail']])
    for n,b in R['bones'].items():
        if b['parent']: ad.edit_bones[n].parent=ad.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    for n,w in W.items():
        vg=o.vertex_groups.new(name=n)
        for i,x in w:
            if i in mp: vg.add([mp[i]],x,'REPLACE')
    m=o.modifiers.new('rig','ARMATURE'); m.object=a; o.parent=a
    return o,a
def turn(a,name,axis,deg):          # rotate a bone about an axis of the world, on top of what it already does
    bpy.context.view_layer.update(); p=a.pose.bones[name]; M=p.matrix.copy(); h=M.translation.copy(); q=Matrix.Rotation(math.radians(deg),4,Vector(axis)); p.matrix=Matrix.Translation(h)@q@Matrix.Translation(-h)@M; bpy.context.view_layer.update()
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); o,a=body(); print([b.name for b in a.data.bones][:200]); 
    for n in ['head','upperarm01.L','lowerarm01.L','wrist.L','upperleg01.L','lowerleg01.L','foot.L','spine05']: b=a.data.bones[n]; print(n,[round(x,3) for x in b.head_local],[round(x,3) for x in b.tail_local])
    zs=[v.co.z for v in o.data.vertices]; print(min(zs),max(zs),len(o.data.vertices))
