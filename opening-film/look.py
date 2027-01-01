import bpy,sys,math; from mathutils import Vector
def cam(sc,loc,at,lens=50,f=None,focus=None):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.lens=lens; c.clip_start=.01
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=focus
    sc.camera=o; return o
def cycles(sc,w,h,spp,bounces=6):
    r=sc.render; r.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.max_bounces=bounces; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.02; sc.cycles.sample_clamp_indirect=4; sc.cycles.caustics_reflective=sc.cycles.caustics_refractive=False; r.resolution_x=w; r.resolution_y=h; r.resolution_percentage=100; sc.view_settings.view_transform='AgX'; r.use_persistent_data=True
def mat(name,col=(.5,.5,.5),rough=.5,metal=0,emit=None,es=1,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=es
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def area(sc,loc,at,size,power,col=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.color=col; l.size=size
    if sy: l.shape='RECTANGLE'; l.size_y=sy
    o=bpy.data.objects.new('a',l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
