import bpy,time,math
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
bpy.ops.mesh.primitive_plane_add(size=20); bpy.ops.mesh.primitive_cube_add(size=2,location=(0,3,1)); bpy.ops.mesh.primitive_monkey_add(location=(0,0,1.2)); o=bpy.context.object; m=o.modifiers.new('s','SUBSURF'); m.render_levels=3
bpy.ops.object.light_add(type='AREA',location=(2,-2,3)); bpy.context.object.data.energy=100
bpy.ops.object.camera_add(location=(0,-6,2),rotation=(math.radians(82),0,0)); s.camera=bpy.context.object
s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=24; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.max_bounces=5; s.cycles.use_adaptive_sampling=False; s.render.resolution_x=1280; s.render.resolution_y=536; s.render.use_persistent_data=True; s.render.filepath='/tmp/b.png'
for i in range(2): t=time.time(); bpy.ops.render.render(write_still=True); print('frame',round(time.time()-t,1))
