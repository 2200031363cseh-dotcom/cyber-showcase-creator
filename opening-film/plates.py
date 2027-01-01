# Still plates, one for each group of lights, in linear light; and masks for the screens and for the man.
from shots import *; import time,os
os.makedirs('pl',exist_ok=True); W,H=1600,670
def emis(name,v): m=mat(name,(0,0,0),1,emit=(1,1,1) if v else None,es=1); return m
for job in sys.argv[1:]:
    k,groups=job.split(':'); 
    for g in groups.split(','):
        f=f'/home/claude/work/cine/pl/{k}_{g}.exr'
        if os.path.exists(f): continue
        bpy.ops.wm.open_mainfile(filepath='/home/claude/work/cine/set.blend'); sc=bpy.context.scene; setcam(sc,k); r=sc.render; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='16'; r.image_settings.exr_codec='ZIP'
        if g.startswith('m_'):
            sc.view_settings.view_transform='Raw'; cycles(sc,W,H,24,0); sc.view_settings.view_transform='Raw'; sc.cycles.use_denoising=False; sc.cycles.use_adaptive_sampling=False; Wt,Bk=emis('W',1),emis('K',0); light(sc,()); sc.world.node_tree.nodes['Background'].inputs[1].default_value=0
            who={'m_main':lambda n:n=='Main','m_left':lambda n:n=='Left','m_right':lambda n:n=='Right','m_man':lambda n:n.split('.')[0] in('Man','Hoodie','Hood','Cuff','Hair','Cylinder','Torus','Band') or n.startswith('Chair')}[g]
            for o in sc.objects:
                if o.type in('MESH','CURVE','FONT','CURVES'):
                    m=Wt if who(o.name) else Bk
                    for i in range(len(o.material_slots)): o.material_slots[i].link='OBJECT'; o.material_slots[i].material=m
        else: light(sc,(g,),ms=1,ss=1,main=(1,1,1),side=(1,1,1)); cycles(sc,W,H,44 if g!='warm' else 72); sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.012
        r.filepath=f+'.tmp.exr'; t=time.time(); bpy.ops.render.render(write_still=True); os.rename(f+'.tmp.exr',f); print('done',k,g,round(time.time()-t),flush=True)
