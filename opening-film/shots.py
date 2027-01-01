import sys; sys.path.insert(0,'/home/claude/work/cine'); from look import *
SHOT={ # place, look at, lens, f-stop, focus point
 'A':((.92,1.95,1.60),(.10,-.75,1.10),33,4.0,(.0,.0,1.25)),
 'D':((.56,.86,1.46),(.10,-1.0,1.18),33,2.8,(0,-1.0,1.2)),
 'C':((.24,.44,1.395),(.03,-1.02,1.235),52,2.2,(0,-1.02,1.23)),
 'B':((.36,-.96,.935),(.02,-.50,.795),52,2.0,(.06,-.56,.79)),
 'E':((.70,-.30,1.00),(.375,-.50,.845),50,2.8,(.385,-.49,.84))}
def light(sc,on,main=(.45,.62,1),side=(.5,.65,1),ms=1.5,ss=1.1,red=1):
    # on: which groups are lit
    for n,g,c,s in(('glassMain','main',main,ms),('glassSide','side',side,ss)): b=bpy.data.materials[n].node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=s if g in on else 0
    warm='warm' in on
    for m in bpy.data.materials:
        if m.name in('bulb','strip','under','led','ledr') or m.name.startswith(('city','l0','l1','l2','l3')):
            b=m.node_tree.nodes['Principled BSDF']
            if 'es' not in m: m['es']=b.inputs['Emission Strength'].default_value
            b.inputs['Emission Strength'].default_value=m['es'] if warm else 0
    for o in sc.objects:
        if o.type=='LIGHT': k=o.name.split('.')[0]; o.hide_render=not((k in('Bias','Moon','Fill') and warm) or (k=='AlarmA' and 'redA' in on) or (k=='AlarmB' and 'redB' in on))
    sc.world.node_tree.nodes['Background'].inputs[1].default_value=.02 if warm else 0
def setcam(sc,k): l,a,f,s,fo=SHOT[k]; return cam(sc,l,a,f,s,(Vector(fo)-Vector(l)).dot((Vector(a)-Vector(l)).normalized()))
