import sys; sys.path.insert(0,'/home/claude/work/cine'); from look import *; import numpy as np, json, bmesh, random
from mathutils import noise, Matrix
from man import S, conv
def tex(m,scale,strength,dist=.001,kind='ShaderNodeTexNoise',detail=6):
    n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new(kind); t.inputs['Scale'].default_value=scale; c=n.nodes.new('ShaderNodeTexCoord'); n.links.new(c.outputs['Object'],t.inputs['Vector']); u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=strength; u.inputs['Distance'].default_value=dist; n.links.new(t.outputs[0],u.inputs['Height']); n.links.new(u.outputs['Normal'],b.inputs['Normal']); return t
def grid(name,P,m,wrap=False):
    n,k=len(P),len(P[0]); v=[tuple(p) for r in P for p in r]; f=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(n-1) for j in range(k if wrap else k-1)]; me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); [setattr(p,'use_smooth',True) for p in me.polygons]; o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); me.materials.append(m); return o
def dress(seed=1):
    random.seed(seed); np.random.seed(seed); D=bpy.data; H=D.objects['Hoodie']; M=D.objects['Man']; J={k:Vector(v) for k,v in json.load(open('/home/claude/work/cine/joints.json')).items()}
    cloth=mat('fabric',(.030,.031,.036),.93,Sheen_Weight=.55,Sheen_Roughness=.4); tex(cloth,900,.35,.0006)
    skin=mat('skin',(.36,.205,.135),.46,Subsurface_Weight=.35,Subsurface_Scale=.012,Specular_IOR_Level=.45); skin.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(1,.35,.18); tex(skin,520,.18,.0005)
    H.data.materials.clear(); H.data.materials.append(cloth); M.data.materials.clear(); M.data.materials.append(skin)
    m=H.modifiers.new('s','SMOOTH'); m.iterations=3; m.factor=.5; m=H.modifiers.new('t','SOLIDIFY'); m.thickness=.004; m.offset=1
    # the hood, down, resting on his back
    N=(J['neck01']+J['neck02'])/2; base=Vector((0,N.y+.012,J['neck01'].z+.012)); R=[]
    for i in range(97):
        t=(i/96*2-1)*2.62; back=max(0,math.cos(t/1.7))**1.4; e=min(1,(1-abs(t)/2.62)*4)**.5; cx=math.sin(t)*(.088+.018*back); cy=math.cos(t)*(.078+.040*back); c=base+Vector((cx,cy,-.018-.040*back+.012*(1-back))); out=Vector((math.sin(t),math.cos(t),0)); r=[]
        for j in range(40):
            a=j/40*2*math.pi; ax=(.017+.021*back)*e; az=(.020+.062*back)*e; sag=.020*back*math.sin(a) if math.sin(a)<0 else 0; p=c+out*(math.cos(a)*ax*(1.25 if math.cos(a)>0 else .8)-sag*.6)+Vector((0,0,math.sin(a)*az)); n=noise.noise(Vector((t*2.2,math.cos(a)*1.1,math.sin(a)*2.0+seed)))*.013+noise.noise(Vector((t*5.5,math.cos(a)*2.4,math.sin(a)*3)))*.005; r.append(p+(out*math.cos(a)+Vector((0,0,math.sin(a)*.6)))*n*e)
        R.append(r)
    o=grid('Hood',R,cloth,True); m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=1
    # ribbed cuffs
    for s in 'LR':
        w=J['wrist.'+s]; e=J['lowerarm02.'+s]; d=(w-e).normalized(); x=d.orthogonal().normalized(); y=d.cross(x); R=[]
        for i in range(15):
            u=i/14; c=w-d*(.052-.056*u); r=.0345-.0045*u+.0022*math.sin(u*math.pi); R.append([c+(x*math.cos(a)*1.06+y*math.sin(a)*.92)*(r+.0011*math.sin(a*44)) for a in (j/176*2*math.pi for j in range(176))])
        o=grid('Cuff',R,cloth,True); m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.003
    # hair, strand by strand: short at the sides and neck, longer on top
    V=[];g=''
    for l in open(S+'mh_base.obj'):
        if l[:2]=='v ': V.append([float(q) for q in l.split()[1:4]])
        elif l[:2]=='g ': g=l.split()[1]
    fs=[]; g=''
    for l in open(S+'mh_base.obj'):
        if l[:2]=='g ': g=l.split()[1]
        elif l[:2]=='f ' and g=='body': fs+= [int(q.split('/')[0])-1 for q in l.split()[1:]]
    used=sorted(set(fs)); rest=np.array([conv(V[i]) for i in used]); pos=np.array([v.co for v in M.data.vertices]); assert len(rest)==len(pos)
    ys=[-.10,-.075,-.045,-.015,.004,.022,.040,.062,.11]; zs=[.822,.812,.790,.766,.757,.742,.712,.686,.678]; line=lambda y:np.interp(y,ys,zs)
    tri=[]; 
    for p in M.data.polygons:
        q=rest[list(p.vertices)].mean(0)
        if q[2]>line(q[1])-.004 and abs(q[0])<.092: vs=list(p.vertices); tri+=[(vs[0],vs[k],vs[k+1]) for k in range(1,len(vs)-1)]
    tri=np.array(tri); A=pos[tri]; ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1); n=52000; pick=np.random.choice(len(tri),n,p=ar/ar.sum()); r1,r2=np.random.rand(2,n); r1=np.sqrt(r1); bc=np.c_[1-r1,r1*(1-r2),r1*r2]; root=(A[pick]*bc[...,None]).sum(1); rr=(rest[tri][pick]*bc[...,None]).sum(1); nor=np.cross(A[pick][:,1]-A[pick][:,0],A[pick][:,2]-A[pick][:,0]); nor/=np.linalg.norm(nor,axis=1)[:,None]; hc=pos[tri.ravel()].mean(0); nor*=np.sign(((root-hc)*nor).sum(1))[:,None]
    up=np.clip((rr[:,2]-line(rr[:,1]))/.075,0,1); keep=(rr[:,2]>line(rr[:,1])+np.random.rand(n)*.006); root,rr,nor,up=[q[keep] for q in(root,rr,nor,up)]; n=len(root)
    L=(.006+.040*up**1.5)*(.75+.5*np.random.rand(n)); whorl=np.array([.01,.055,.83]); flow=root-(hc+np.array([0,.045,.09])); flow-=nor*(flow*nor).sum(1)[:,None]; flow/=np.linalg.norm(flow,axis=1)[:,None]+1e-6; flow+=np.array([0,0,-.55]); cl=np.array([noise.noise_vector(Vector(q*38)) for q in root]); K=6; pts=np.zeros((n,K,3)); pts[:,0]=root-nor*.001; d=nor*.9+flow*.35+cl*.45+np.random.randn(n,3)*.13
    for k in range(1,K): d=d/np.linalg.norm(d,axis=1)[:,None]; pts[:,k]=pts[:,k-1]+d*(L/(K-1))[:,None]; d+=flow*.42+np.array([0,0,-.12])+cl*.10+np.random.randn(n,3)*.05
    hd=D.hair_curves.new('Hair'); hd.add_curves([K]*n); hd.position_data.foreach_set('vector',pts.astype(np.float32).ravel()); at=hd.attributes.get('radius') or hd.attributes.new('radius','FLOAT','POINT'); at.data.foreach_set('value',np.tile(np.linspace(.000050,.000018,K),n).astype(np.float32)); ho=D.objects.new('Hair',hd); bpy.context.scene.collection.objects.link(ho)
    hm=D.materials.new('hair'); hm.use_nodes=True; nt=hm.node_tree; b=nt.nodes.new('ShaderNodeBsdfHairPrincipled'); b.parametrization='MELANIN'; b.inputs['Melanin'].default_value=.96; b.inputs['Roughness'].default_value=.24; b.inputs['Random Roughness'].default_value=.3; nt.links.new(b.outputs[0],nt.nodes['Material Output'].inputs['Surface']); hd.materials.append(hm)
    # headphones
    black=mat('phones',(.012,.012,.014),.42,Coat_Weight=.25); pad=mat('pad',(.02,.02,.022),.8); led=mat('led',(0,0,0),.5,emit=(1,.16,.03),es=6); ear=pos[(np.abs(rest[:,0])>.083)&(rest[:,2]>.66)&(rest[:,2]<.79)&(rest[:,1]>-.04)&(rest[:,1]<.05)]; E=[ear[ear[:,0]>0].mean(0),ear[ear[:,0]<0].mean(0)]; top=pos[rest[:,2]>.835].mean(0); mid=(E[0]+E[1])/2; upv=Vector(top-mid).normalized()
    for k,e in zip((1,-1),E):
        for r,dp,off,mt in((.043,.020,-.001,pad),(.041,.026,.017,black),(.030,.004,.031,black)):
            bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=dp,vertices=72,location=Vector(e)+Vector((k*off,0.004,-.002)),rotation=(0,math.pi/2,0)); q=bpy.context.object; q.scale=(1.12,.92,1); q.data.materials.append(mt); m=q.modifiers.new('b','BEVEL'); m.width=.006; m.segments=4; [setattr(p,'use_smooth',True) for p in q.data.polygons]
        bpy.ops.mesh.primitive_torus_add(major_radius=.0315,minor_radius=.0011,major_segments=72,location=Vector(e)+Vector((k*.0315,.004,-.002)),rotation=(0,math.pi/2,0)); q=bpy.context.object; q.scale=(1.12,.92,1); q.data.materials.append(led)
    R=[]; hw=(E[0][0]-E[1][0])/2+.012; ht=(Vector(top)-Vector(mid)).length+.013
    for i in range(65):
        a=math.pi*i/64; c=Vector(mid)+Vector((math.cos(a)*hw*(1+.05*math.sin(a)),0,0))+upv*(math.sin(a)**.86*ht); tn=Vector((math.cos(a),0,0))+upv*math.sin(a); R.append([c+tn.normalized()*(math.sin(b)*.0055)+Vector((0,1,0))*(math.copysign(abs(math.cos(b))**.5,math.cos(b))*.0135) for b in (j/20*2*math.pi for j in range(20))])
    grid('Band',R,black,True); return dict(ears=E,top=top,J=J)
if __name__=='__main__':
    bpy.ops.wm.open_mainfile(filepath='/home/claude/work/cine/actor0.blend'); sc=bpy.context.scene; dress(); bpy.ops.wm.save_as_mainfile(filepath='/home/claude/work/cine/actor.blend')
    area(sc,(0,-1.0,1.2),(0,0,1.1),1.4,14,(.55,.75,1),.4); area(sc,(1.6,1.2,1.9),(0,0,1.1),.6,9,(1,.5,.25)); sc.world=bpy.data.worlds.new('w'); sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs[1].default_value=.006
    for i,(l,a) in enumerate([((.38,1.15,1.42),(0,-.1,1.14)),((.75,.35,1.35),(0,-.1,1.2)),((.05,.72,1.30),(0,0,1.18)),((.35,-.15,1.25),(0,-.45,.82))]): cam(sc,l,a,[45,60,70,42][i]); cycles(sc,560,440,40); sc.render.filepath=f'/home/claude/work/cine/t{i}.png'; bpy.ops.render.render(write_still=True)
