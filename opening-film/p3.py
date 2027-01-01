from shots import *; import time
for k in sys.argv[1]:
    bpy.ops.wm.open_mainfile(filepath='/home/claude/work/cine/set.blend'); sc=bpy.context.scene; light(sc,sys.argv[2].split(',')); setcam(sc,k); cycles(sc,800,335,28); sc.render.filepath=f'/home/claude/work/cine/t{k}{sys.argv[3]}.png'; t=time.time(); bpy.ops.render.render(write_still=True); print('t',k,round(time.time()-t))
