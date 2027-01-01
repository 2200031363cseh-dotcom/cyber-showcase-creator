import sys; sys.path.insert(0,'/home/claude/work/cine'); from look import *; from dress import tex, grid; import random, json, numpy as np
R=random.Random(8); PI=math.pi
def box(name,size,loc,m,rot=(0,0,0),bev=.003,seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.name=name; o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=min(bev,min(size)*.45); b.segments=seg; b.harden_normals=False; [setattr(p,'use_smooth',True) for p in o.data.polygons]; w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def cyl(name,r,d,loc,m,rot=(0,0,0),bev=.002,v=64,r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,vertices=v,location=loc,rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r,radius2=r2,depth=d,vertices=v,location=loc,rotation=rot)
    o=bpy.context.object; o.name=name; o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in o.data.polygons]
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'; o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def cable(pts,r,m):
    c=bpy.data.curves.new('cable','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=4
    for q,p in zip(s.points,pts): q.co=(*p,1)
    o=bpy.data.objects.new('cable',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def text(t,loc,size,m,rot=(PI/2,0,PI),align='CENTER'):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=size; c.align_x=align; c.extrude=.0002; o=bpy.data.objects.new('t',c); o.location=loc; o.rotation_euler=rot; bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
SCREENS={}
def screen(name,w,h,loc,yaw,mats):
    # a monitor whose glass faces +y (towards him), turned by yaw
    M=__import__('mathutils').Matrix; rz=yaw; f=lambda x,y,z:(loc[0]+x*math.cos(rz)-y*math.sin(rz),loc[1]+x*math.sin(rz)+y*math.cos(rz),loc[2]+z); body,glass=mats
    box(name+'_body',(w+.022,.022,h+.022),f(0,-.014,0),body,(0,0,rz),.005,3); box(name+'_back',(w*.5,.05,h*.45),f(0,-.045,0),body,(0,0,rz),.015,3)
    for x,z,a,b in((0,h/2+.0055,w+.022,.011),(0,-h/2-.0055,w+.022,.011),(w/2+.0055,0,.011,h),(-w/2-.0055,0,.011,h)): box(name+'_rim',(a,.006,b),f(x,-.001,z),body,(0,0,rz),.002)
    c=[f(s*w/2,0,t*h/2) for s,t in((1,1),(-1,1),(-1,-1),(1,-1))]      # as he sees it: top left, top right, bottom right, bottom left
    me=bpy.data.meshes.new(name); me.from_pydata(c,[],[(0,3,2,1)]); me.uv_layers.new(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); me.materials.append(glass); SCREENS[name]=c; return o
def build():
    D=bpy.data; black=mat('black',(.012,.012,.014),.38); blackm=mat('blackm',(.018,.018,.02),.62); steel=mat('steel',(.42,.42,.44),.32,1); tex(steel,300,.08,.0004); wood=mat('wood',(.055,.032,.020),.42); t=tex(wood,9,.25,.0008); white=mat('white',(.62,.60,.57),.5); rub=mat('rub',(.02,.02,.02),.8); paper=mat('paper',(.70,.66,.58),.85); red=mat('red',(.55,.015,.008),.28,Coat_Weight=.6); yel=mat('yel',(.75,.42,.03),.5)
    # wood grain
    n=wood.node_tree; c=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,14,14); w=n.nodes.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=3; w.inputs['Detail'].default_value=9; r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.030,.016,.010,1); r.color_ramp.elements[1].color=(.105,.062,.036,1); r.color_ramp.elements[0].position=.35; r.color_ramp.elements[1].position=.68; n.links.new(c.outputs['Object'],mp.inputs[0]); n.links.new(mp.outputs[0],w.inputs['Vector']); n.links.new(w.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],n.nodes['Principled BSDF'].inputs['Base Color'])
    wall=mat('wall',(.060,.062,.070),.82); tex(wall,14,.5,.006); floor=mat('floor',(.035,.033,.034),.35); tex(floor,5,.15,.003)
    box('floor',(9,9,.02),(0,1,-.01),floor,bev=0); box('wallB',(9,.05,3.4),(0,-2.02,1.7),wall,bev=0); box('wallR',(.05,9,3.4),(2.6,1,1.7),wall,bev=0); box('ceil',(9,9,.05),(0,1,3.1),wall,bev=0)
    # window on the left with the city far behind it
    for z0,z1 in((0,.85),(2.5,3.4)): box('wallL',(.08,9,z1-z0),(-2.3,1,(z0+z1)/2),wall,bev=0)
    box('wallL2',(.08,4,1.7),(-2.3,3.4,1.68),wall,bev=0); box('wallL3',(.08,.55,1.7),(-2.3,-1.75,1.68),wall,bev=0)
    for y in(-1.47,-.55,.4,1.38): box('frame',(.07,.045,1.66),(-2.28,y,1.68),blackm)
    for z in(.87,1.7,2.49): box('frame',(.07,2.9,.04),(-2.28,-.05,z),blackm)
    cols=[(1,.55,.22),(1,.72,.42),(.55,.75,1),(1,.3,.12),(.9,.9,1)]; cm=[mat('city%d'%i,(0,0,0),1,emit=q,es=22) for i,q in enumerate(cols)]
    for i in range(230):
        x=-9-R.random()*16; y=-9+R.random()*20; z=-2.5+R.random()**1.6*7.5; q=.035+.03*R.random(); bpy.ops.mesh.primitive_plane_add(size=q*(1+abs(x)/14),location=(x,y,z),rotation=(0,PI/2,0)); bpy.context.object.data.materials.append(cm[int(R.random()**1.7*5)]); bpy.context.object.name='City'
    # the desk
    box('desk',(2.1,.86,.036),(0,-.72,.727),wood,bev=.004); [box('leg',(.06,.70,.70),(k*.98,-.72,.36),blackm) for k in(1,-1)]; box('mat',(.92,.40,.004),(.02,-.48,.747),rub,bev=.0015)
    gm=mat('glassMain',(.004,.004,.005),.09,emit=(1,1,1),es=0); g=mat('glassSide',(.004,.004,.005),.09,emit=(1,1,1),es=0); screen('Main',1.02,.574,(0,-1.02,1.235),0,(black,gm)); screen('Left',.60,.338,(-.83,-.86,1.12),-.55,(black,g)); screen('Right',.338,.60,(.735,-.90,1.16),.50,(black,g))
    for x,z,sx,p in((0,1.25,1.0,5.5),(-1.35,1.15,.5,1.6),(1.2,1.2,.4,1.4)): a=area(bpy.context.scene,(x,-1.20,z),(x,-3,z),sx,p,(1,.36,.12),.35); a.name='Bias'
    cyl('pole',.018,.62,(0,-1.13,1.0),black); cyl('foot',.12,.014,(0,-1.13,.752),black); [cyl('pole',.014,.36,(x,y,.92),black) for x,y in((-.86,-.92),(.76,-.96))]; [cyl('foot',.085,.012,(x,y,.751),black) for x,y in((-.86,-.92),(.76,-.96))]
    # strip of light along the back edge of the desk, and a warm lamp
    st=mat('strip',(0,0,0),1,emit=(1,.30,.08),es=9); o=box('Strip',(1.9,.008,.008),(0,-1.16,.742),st,bev=0)
    lamp=mat('bulb',(0,0,0),1,emit=(1,.62,.30),es=34); cyl('lampfoot',.075,.018,(-1.02,-1.02,.754),black); cyl('lamparm',.007,.48,(-1.02,-1.02,1.0),steel); cyl('lamparm',.006,.30,(-.93,-.96,1.24),steel,(0,PI/2-.15,.55)); cyl('shade',.075,.10,(-.80,-.88,1.235),black,(0,.25,0),v=64,r2=.032); cyl('Bulb',.055,.004,(-.813,-.885,1.187),lamp,(0,.25,0),0)
    # keyboard: one cap at a time, lit from below
    kb=bpy.data.objects.new('KB',None); KY=-.545
    box('kbase',(.36,.128,.016),(0,KY,.758),black,(.05,0,0),.005,3); cap=mat('cap',(.030,.030,.034),.55); under=mat('under',(0,0,0),1,emit=(1,.33,.10),es=3.2); box('KeyGlow',(.346,.114,.002),(0,KY,.7672),under,(.05,0,0),0)
    rows=[[1]*13+[2],[1.5]+[1]*12+[1.5],[1.75]+[1]*11+[2.25],[2.25]+[1]*10+[2.75],[1.25,1.25,1.25,6.25,1.25,1.25,1.25,1.25]]
    for j,row in enumerate(rows):
        x=0
        for i,wd in enumerate(row):
            u=.0229; cx=.172-(x+wd/2)*u; y=KY-.048+j*.0228; c=box('Cap',(wd*u-.0034,.0193,.0088),(cx,y,.7742+(y-KY)*.05),cap if (i+j)%17 else red,(.05,0,0),.0026,3); x+=wd
    # mouse, mug, book, notes, a phone, screws and tools
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=(-.30,-.47,.760)); q=bpy.context.object; q.scale=(.031,.056,.020); q.data.materials.append(black); [setattr(p,'use_smooth',True) for p in q.data.polygons]
    prof=[(0,0),(.037,0),(.040,.004),(.040,.092),(.0385,.095),(.036,.092),(.036,.012),(0,.010)]; M=grid('mug',[[(-.52+r*math.cos(a),-.60+r*math.sin(a),.7455+z) for a in(k/64*2*PI for k in range(64))] for r,z in prof],mat('mug',(.09,.09,.10),.25,Coat_Weight=.5),True); cyl('coffee',.0358,.002,(-.52,-.60,.826),mat('coffee',(.02,.008,.004),.06),bev=0); cable([(-.561,-.60,.76),(-.592,-.60,.765),(-.597,-.60,.80),(-.585,-.60,.825),(-.560,-.60,.825)],.0045,bpy.data.materials['mug'])
    box('book',(.17,.24,.018),(.60,-.56,.754),mat('bk',(.03,.05,.09),.6),(0,0,.22),.002); box('pages',(.163,.232,.014),(.602,-.561,.755),paper,(0,0,.22),.001); box('book2',(.15,.21,.012),(.60,-.56,.770),mat('bk2',(.20,.05,.03),.55),(0,0,-.10),.002)
    for i in range(5): box('note',(.076,.0006,.076),(-.45+i*.082,-1.007,.915-(i%2)*.006),[yel,mat('nt',(.7,.25,.10),.8)][i%2],(-.10,0,(R.random()-.5)*.2),0)
    for i in range(26): cyl('bolt',.004,.005,(.34+R.random()*.20,-.83+R.random()*.12,.749),steel,(0,0,0),.0006,6)
    cyl('driver',.0032,.13,(.26,-.80,.750),steel,(0,PI/2,.5),.0005,12); cyl('grip',.011,.085,(.17,-.85,.756),red,(0,PI/2,.5),.003,24)
    # the containment switch
    box('Console',(.17,.20,.055),(.385,-.50,.772),mat('cons',(.10,.10,.105),.45,.6),(.0,0,-.08),.006,3); box('hazard',(.150,.180,.002),(.385,-.50,.8000),yel,(0,0,-.08),.001)
    for i in range(8):
        for q in(-1,1): box('hz',(.010,.020,.0024),(.318+i*.0195+q*.0065*0-(q*.091)*math.sin(-.08)*-1,-.50+q*.0815,.8002),black,(0,0,-.08+.6),0)
    box('plate',(.118,.148,.004),(.385,-.50,.8015),steel,(0,0,-.08),.002); cyl('collar',.040,.016,(.385,-.505,.811),black); b=cyl('Button',.034,.020,(.385,-.505,.829),red,bev=.006,v=96); led=mat('ledr',(0,0,0),1,emit=(1,.10,.02),es=10); [cyl('Led',.0032,.004,(.385+k*.045,-.444,.805),led,bev=0,v=20) for k in(-1,0,1)]
    # computer with light rings, speakers, the rack
    box('tower',(.23,.50,.52),(1.26,-.98,.26+.0),black,bev=.008); 
    for z in(.13,.29,.44): bpy.ops.mesh.primitive_torus_add(major_radius=.062,minor_radius=.0035,major_segments=64,location=(1.26,-.728,z),rotation=(PI/2,0,0)); bpy.context.object.data.materials.append(st); bpy.context.object.name='Ring'
    for k in(-.36+.0,.41): box('spk',(.10,.12,.17),(k*1.42,-1.0,.832),blackm,bev=.008); cyl('cone',.034,.006,(k*1.42,-.938,.815),rub,(PI/2,0,0)); cyl('cone',.014,.006,(k*1.42,-.938,.880),steel,(PI/2,0,0))
    X,Y=1.72,-1.50; [box('rackpost',(.04,.04,2.1),(X+a*.29,Y+b*.33,1.05),blackm) for a in(1,-1) for b in(1,-1)]; box('rackside',(.02,.66,2.05),(X+.31,Y,1.05),blackm); lm=[mat('l%d'%i,(0,0,0),1,emit=q,es=18) for i,q in enumerate([(.15,1,.35),(1,.35,.05),(.25,.55,1),(1,.08,.03)])]
    for i in range(18):
        z=.16+i*.107; box('unit',(.54,.58,.095 if i%5 else .088),(X,Y+.02,z),black if i%3 else blackm,bev=.003); box('face',(.50,.004,.070),(X,Y+.313,z),mat('f%d'%i,(.02+.03*R.random(),)*3,.5,.5),bev=.001)
        for q in range(R.randint(4,14)): cyl('Rled',.0026,.004,(X-.22+q*.026+R.random()*.004,Y+.318,z+.018*(q%2)-.008),lm[int(R.random()**1.6*4)],(PI/2,0,0),0,12)
        for q in range(5): box('slot',(.030,.005,.045),(X+.05+q*.038,Y+.315,z),blackm,bev=.001)
    for i in range(9): x=X-.2+R.random()*.4; z=.3+R.random()*1.5; cable([(x,Y+.32,z),(x+.03,Y+.40,z-.05),(x+(R.random()-.5)*.3,Y+.42,z-.35),(x+(R.random()-.5)*.3,Y+.33,z-.5)],.0035,[rub,mat('cb%d'%i,[(.4,.1,.02),(.03,.08,.3),(.3,.3,.3)][i%3],.5)][i%2])
    # shelves on the back wall
    for z in(1.86,2.24): box('shelf',(1.7,.24,.025),(-.15,-1.88,z),wood,bev=.003)
    x=-.95
    while x<.66:
        w=.018+.034*R.random(); h=.17+.11*R.random(); 
        if R.random()<.8: box('bk',(w,.16,h),(x+w/2,-1.88,1.873+h/2),mat('b%f'%x,[(.05,.02,.015),(.02,.03,.05),(.09,.08,.07),(.12,.05,.02),(.02,.04,.035)][int(R.random()*5)],.7),(0,(R.random()-.5)*.06,0),.002)
        x+=w+.003+(.08 if R.random()<.12 else 0)
    for i in range(6): box('case',(.18+.1*R.random(),.2,.12+.12*R.random()),(-.85+i*.28,-1.88,2.33),[blackm,black,steel][i%3],bev=.006)
    # cables down the back of the desk
    for i in range(9): x=-.8+i*.2; cable([(x,-1.10,1.15),(x+.03,-1.2,.95),(x*.7,-1.22,.78),(x*.5+.1,-1.18,.55),(x*.3+.4,-1.1,.2)],.004,rub)
    for i in range(3): cable([(-.05+i*.05,-.56,.755),(-.1+i*.08,-.75,.752),(.1-i*.1,-.95,.751),(0+i*.1,-1.13,.752)],.0028,rub)
    # chair
    fab=mat('chair',(.022,.022,.025),.8,Sheen_Weight=.3); tex(fab,700,.4,.0008); P=[]
    for i in range(33):
        v=i/32; z=.50+v*.47; row=[]
        for j in range(41):
            u=j/20-1; w=.235*(1-.10*v**3)*(1-(max(0,v-.86)/.14)**2*.35); row.append((u*w,.205+.075*v+.05*(1-u*u)*(1-.3*v)-.022*math.sin(v*3.1),z+.018*(1-u*u)*(v>.95)))
        P.append(row)
    o=grid('Chair',P,fab); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.038; m=o.modifiers.new('b','BEVEL'); m.width=.012; m.segments=3; m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=1
    box('ChairSeat',(.50,.50,.08),(0,-.03,.42),fab,bev=.03,seg=4); cyl('ChairPole',.03,.36,(0,.02,.20),steel); [box('ChairLeg',(.045,.32,.03),(math.sin(a)*.17,.02+math.cos(a)*.17,.05),blackm,(0,0,-a)) for a in(k*2*PI/5 for k in range(5))]; [box('ChairArm',(.055,.27,.028),(k*.285,-.05,.665),blackm,bev=.012,seg=3) for k in(1,-1)]; [box('ChairArm',(.03,.04,.24),(k*.285,.03,.54),steel) for k in(1,-1)]
    pants=mat('pants',(.018,.022,.035),.85); return SCREENS
if __name__=='__main__':
    bpy.ops.wm.open_mainfile(filepath='/home/claude/work/cine/actor.blend'); sc=bpy.context.scene
    for o in list(sc.objects):
        if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
    build(); json.dump(SCREENS,open('screens.json','w')); a=area(sc,(-2.15,-.1,2.2),(.2,-.2,.9),1.6,16,(.34,.50,1),1.2); a.name='Moon'; a=area(sc,(1.4,.3,2.9),(.9,-1.2,.8),.5,5,(1,.55,.28),.5); a.name='Fill'
    for n,x in(('AlarmA',-1.6),('AlarmB',1.7)): a=area(sc,(x,-1.1,2.75),(x*.2,-.3,.9),.25,95,(1,.035,.015),.25); a.name=n
    sc.world=bpy.data.worlds.new('n'); sc.world.use_nodes=True; b=sc.world.node_tree.nodes['Background']; b.inputs[0].default_value=(.10,.16,.35,1); b.inputs[1].default_value=.02
    # legs of his trousers: the same skin, in cloth
    man=bpy.data.objects['Man']; man.data.materials.append(bpy.data.materials['pants']); 
    for p in man.data.polygons:
        if p.center.z<.60 and not(p.center.y<-.36 and p.center.z>.72): p.material_index=1
    bpy.ops.wm.save_as_mainfile(filepath='/home/claude/work/cine/set.blend'); print('objects',len(sc.objects))
