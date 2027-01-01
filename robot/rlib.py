import sys; sys.path.insert(0,'/home/claude/work')
from lib import *
P=Polygon
_lathe=lathe
def lathe(name,prof,m=None,seg=72,**k): return _lathe(name,prof,m,seg if seg<9 else max(8,round(seg*.66/2)*2),**k)      # as few sides as the eye allows: this is drawn on ordinary laptops
def sym(p): return affinity.scale(p,-1,1,origin=(0,0))
def cham(pts,r=.35,seg=2): q=P(pts); return q.buffer(-r,join_style=2).buffer(r,quad_segs=seg) if r else q
def colour(o,edge):
    """green channel: how much an edge is worn"""
    a=o.data.color_attributes.new('Col','FLOAT_COLOR','CORNER'); c=np.zeros((len(o.data.loops),4),np.float32); c[:,0]=1; c[:,3]=1; k=0
    for p in o.data.polygons: c[p.loop_start:p.loop_start+p.loop_total,1]=edge(p)
    a.data.foreach_set('color',c.ravel()); o.data.color_attributes.active_color=a; return o
def paint_edges(o,axis=1,lo=.12,hi=.985): return colour(o,lambda p:1. if lo<abs(p.normal[axis])<hi else (.35 if abs(p.normal[axis])<=lo else 0))
def angle_edges(o,big=None):
    """for turned and boxed parts: thin faces are bevels, so they are the worn ones"""
    ar=np.array([p.area for p in o.data.polygons]); m=np.median(ar) if big is None else big; return colour(o,lambda p:1. if p.area<m*.35 else 0)
def slices(o,axis,step,lo,hi):
    bm=bmesh.new(); bm.from_mesh(o.data); n=Vector((0,0,0)); n[axis]=1
    x=math.ceil(lo/step)*step
    while x<hi:
        co=Vector((0,0,0)); co[axis]=x; bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=n,dist=1e-4); x+=step
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); bm.to_mesh(o.data); bm.free(); return o
def warp(o,fn,step=.9):
    """flat plate (XZ, outside towards -Y) laid onto a curved surface: fn(s,t,h)->xyz, h outwards"""
    bb=np.array(o.bound_box); 
    if step: slices(o,0,step,bb[:,0].min(),bb[:,0].max()); slices(o,2,step,bb[:,2].min(),bb[:,2].max())
    v=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',v); v=v.reshape(-1,3); w=fn(v[:,0],v[:,2],-v[:,1]); o.data.vertices.foreach_set('co',w.ravel()); o.data.update()
    o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); n=o.modifiers.new('n','WEIGHTED_NORMAL'); n.weight=100; return apply(o)
def panel(name,poly,thick,fn,m,off=0,bev=.12,res=1,step=.9,back=False):
    o=plate(name,poly,thick,m,bev=bev,res=res,plane='XZ',loc=(0,-off-thick/2,0)); paint_edges(o)
    if not back:
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.normal.y>.12],context='FACES'); bm.to_mesh(o.data); bm.free()
    return warp(o,fn,step)
def frame(z,y=None):
    z=Vector(z).normalized(); y=Vector(y) if y is not None else (Vector((0,0,1)) if abs(z.z)<.9 else Vector((0,1,0))); x=y.cross(z).normalized(); y=z.cross(x); return Matrix((x,y,z)).transposed().to_4x4()
def put(o,p,z,y=None): o.data.transform(Matrix.Translation(Vector(p))@frame(z,y)); return o
def bolt(name,p,n,r=.34,m='steel'):
    o=lathe(name,[(0,.12),(r*.46,.22),(r*.90,.22),(r,.14),(r,-.2)],m,6); angle_edges(o); return put(o,p,n)
def group(objs,name,at=(0,0,0)):
    o=join([x for x in objs if x],name); return origin(o,at)
def rod(name,a,b,r,m,seg=16,bev=.06):
    a,b=Vector(a),Vector(b); L=(b-a).length; o=lathe(name,[(0,0),(r-bev,0),(r,bev),(r,L-bev),(r-bev,L),(0,L)],m,seg); angle_edges(o); return put(o,a,b-a)
