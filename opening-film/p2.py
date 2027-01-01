import sys; sys.path.insert(0,'.'); from look import *
bpy.ops.wm.open_mainfile(filepath='/home/claude/work/cine/set.blend'); sc=bpy.context.scene
bpy.data.materials['glass'].node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value=(.45,.65,1,1); bpy.data.materials['glass'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=1.6
C=[((.62,1.55,1.55),(.03,-.7,1.12),34),((.50,.62,1.40),(.05,-1.0,1.20),36),((.44,-.88,.93),(.02,-.47,.80),50),((.62,-.22,1.02),(.385,-.50,.82),60)]
for i,(l,a,f) in enumerate(C):
    if len(sys.argv)>1 and str(i) not in sys.argv[1]: continue
    cam(sc,l,a,f); cycles(sc,800,335,32); sc.render.filepath=f'/home/claude/work/cine/t{i}.png'; import time; t=time.time(); bpy.ops.render.render(write_still=True); print('t',round(time.time()-t))
