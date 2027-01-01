import sys; sys.path.insert(0,'.'); from look import *
bpy.ops.wm.open_mainfile(filepath='/home/claude/work/cine/actor0.blend'); sc=bpy.context.scene
H=bpy.data.objects['Hoodie']; M=bpy.data.objects['Man']; H.data.materials.append(mat('cloth',(.08,.08,.09),.9)); M.data.materials.append(mat('skin',(.45,.28,.2),.5))
area(sc,(0,-1.2,1.3),(0,0,1.1),1.2,30,(.7,.8,1)); area(sc,(1.5,1.5,2),(0,0,1),1,25)
sc.world=bpy.data.worlds.new('w')
for i,(l,a) in enumerate([((.5,1.7,1.5),(0,-.1,1.05)),((1.6,-.6,1.3),(0,-.2,1)),((.0,-1.5,1.5),(0,-.2,1)),((.35,-.15,1.35),(0,-.45,.82))]): cam(sc,l,a,45 if i<3 else 35); cycles(sc,520,420,24); sc.render.filepath=f'/home/claude/work/cine/t{i}.png'; bpy.ops.render.render(write_still=True)
