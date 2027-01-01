# Puts the shots together: plates in linear light x moving lights, the picture on the monitor, the robot, the man, then lens, film and grade.
import sys,os; sys.path.insert(0,'/home/claude/work/cine'); import cv2,numpy as np,json,math; from exr import load
cv2.setNumThreads(2); W,H=1600,670; L709=np.array([.2126,.7152,.0722],np.float32); rs=np.random.RandomState(4)
SHOT={'A':((.92,1.95,1.60),(.10,-.75,1.10),33),'D':((.56,.86,1.46),(.10,-1.0,1.18),33),'C':((.24,.44,1.395),(.03,-1.02,1.235),52)}
S=json.load(open('screens.json')); lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4).astype(np.float32); PL={}
def plate(k,g):
    if (k,g) not in PL: x=load(f'pl/{k}_{g}.exr'); PL[k,g]=(cv2.GaussianBlur(cv2.medianBlur(np.clip(x[...,0],0,1).copy(),5),(0,0),1.6) if k=='C' else np.clip(x[...,0],0,1)) if g[:2]=='m_' else x
    return PL[k,g]
def pic(p): return lin(cv2.imread(p)[:,:,::-1].astype(np.float32)/255)
def project(k,pts):
    l,a,f=[np.array(q,float) for q in SHOT[k]]; z=(a-l)/np.linalg.norm(a-l); x=np.cross(z,(0,0,1)); x/=np.linalg.norm(x); y=np.cross(x,z); o=[]
    for p in pts: d=np.array(p)-l; o.append([W/2+d@x/(d@z)*f/36*W, H/2-d@y/(d@z)*f/36*W])
    return np.array(o,np.float32)
def onscreen(k,name,img):        # drawn at twice the size and shrunk, so that small type stays clean
    q=project(k,S[name]); ww=np.linalg.norm(q[1]-q[0])*2; f=min(1,ww*1.15/img.shape[1]); img=cv2.resize(img,None,fx=f,fy=f,interpolation=cv2.INTER_AREA) if f<1 else img; h,w=img.shape[:2]
    y=cv2.warpPerspective(img,cv2.getPerspectiveTransform(np.array([[0,0],[w,0],[w,h],[0,h]],np.float32),q*2),(W*2,H*2),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE); return cv2.resize(y,(W,H),interpolation=cv2.INTER_AREA)
def cover(*m): x=np.maximum.reduce(m); return 1-cv2.GaussianBlur(cv2.dilate(x,np.ones((3,3))),(0,0),.6)[...,None]
def blur(x,s):
    n=max(1,int(s/6)); 
    if n<2: return cv2.GaussianBlur(x,(0,0),s)
    y=cv2.resize(x,(W//n,H//n),interpolation=cv2.INTER_AREA); return cv2.resize(cv2.GaussianBlur(y,(0,0),s/n),(W,H),interpolation=cv2.INTER_LINEAR)
gx,gy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32)); vig=1-.42*np.clip((((gx-W/2)/(W*.62))**2+((gy-H/2)/(H*.72))**2),0,1.3)**1.3
def move(k,dx,dy,sc=1.0,about=None):       # the man moves; what is behind him stretches a little, in the dark
    m=PL.setdefault((k,'soft'),blur(np.maximum(plate(k,'m_man'),cv2.dilate(plate(k,'m_man'),np.ones((25,25)))),13)); cx,cy=about or (W*.6,H*.9)
    ox=dx+(gx-cx)*(sc-1); oy=dy+(gy-cy)*(sc-1); return gx-ox*m, gy-oy*m
def warp(x,mp): return x if mp is None else cv2.remap(x,mp[0],mp[1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def lens(x,cx=.5,cy=.5,z=1,dx=0,dy=0,rot=0):
    M=cv2.getRotationMatrix2D((W*cx,H*cy),rot,z); M[0,2]+=dx; M[1,2]+=dy; return cv2.warpAffine(x,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def tone(x): a,b,c,d,e=2.51,.03,2.43,.59,.14; x=np.maximum(x,0)*.72; return np.clip((x*(a*x+b))/(x*(c*x+d)+e),0,1)
def shake(f,a): return a*(math.sin(f*2.1)+.6*math.sin(f*3.7+1)),a*(math.cos(f*2.6)+.6*math.sin(f*4.3+2)),a*.035*math.sin(f*1.7)
def finish(x,f,ex=1.0,bloom=.10,streak=.0,ca=.0012,sat=1.06,grain=.013,black=0.0):
    x=x*ex; hi=np.maximum(x-.75,0); hi=np.minimum(hi,6); g=blur(hi,5)*.30+blur(hi,18)*.32+blur(hi,60)*.38; x=x+g*bloom*3.2+blur(x,90)*.05
    if streak: h=np.maximum(x-1.1,0)@L709; h=cv2.resize(cv2.GaussianBlur(cv2.resize(h,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),sigmaX=46,sigmaY=.7),(W,H)); x=x+h[...,None]*np.array([1,.32,.16],np.float32)*streak
    if ca: r,b=lens(x[...,0],z=1+ca),lens(x[...,2],z=1-ca); x=np.dstack([r,x[...,1],b])
    x=tone(x*vig[...,None]); y=(x@L709)[...,None]; x=y+(x-y)*sat; x=np.clip(x,0,1)**(1/2.2); y=(x@L709)[...,None]
    x=x+(1-y)**2*np.array([-.004,.002,.012],np.float32)+y**2*np.array([.010,.002,-.012],np.float32); x=np.clip((x-.012)/.988,0,1); x=x*x*(3-2*x)*.22+x*.78
    n=cv2.GaussianBlur(rs.randn(H,W).astype(np.float32),(0,0),.75)*1.9; x=x+(n*grain*(.35+.9*np.sqrt(np.clip(y[...,0]*(1-y[...,0]),0,1))))[...,None]; return (np.clip(x*(1-black),0,1)*255+.5).astype(np.uint8)
sm=lambda x:(lambda x:x*x*(3-2*x))(min(1,max(0,x))); seg=lambda t,a,b:min(1,max(0,(t-a)/(b-a)))
side1=side2=None
def sides(kind,f):                              # the two small monitors: code, and a graph
    global side1,side2
    if side1 is None: side1,side2=pic('lay/side1.jpg'),pic('lay/side2.jpg')
    a=np.roll(side1,-int(f*3)%side1.shape[0],0)[:900]; return a,side2
def scr(k,name,img,gain=1.0): return onscreen(k,name,img)*gain
def avg(img): return img.reshape(-1,3).mean(0)
WARM=np.array([1.0,.93,.86],np.float32)
def shotA(f,n):
    t=f/24; c=pic(f'lay/A_{f:03d}_0.jpg'); s1,s2=sides('A',f); mg,sg=2.1,1.2; a=avg(c)*mg*8.0; br=math.sin(t*1.6); mp=move('A',1.2*math.sin(t*2.1),-1.6*br+1.0*math.sin(t*5.2),1+.012*sm(t/4.2))
    x=plate('A','main')*(a*.9+.05)+plate('A','side')*(avg((s1[:600]).copy())+avg(s2))*.5*sg*5+plate('A','warm')*WARM*1.15*(1+.02*math.sin(t*31)); x=warp(x,mp); mm,ml,mr,man=[warp(plate('A',q),mp) for q in('m_main','m_left','m_right','m_man')]
    x=x*cover(mm,ml,mr)+scr('A','Main',c,mg)*mm[...,None]+(scr('A','Right',s1,sg))*mr[...,None]+scr('A','Left',s2,sg)*ml[...,None]
    e=t/4.2; return finish(lens(x,.47,.40,1.0+.13*(e*.55+.45*sm(e))),f,1.3,bloom=.085,black=1-sm(t/.8)*.999 if t<.8 else 0)

def full(p,k=1.0): x=cv2.resize(load(p),(W,H),interpolation=cv2.INTER_CUBIC); x=np.maximum(x,0); y=cv2.GaussianBlur(x,(0,0),1.6); return np.maximum(x+(x-y)*.45,0)*k
def shotB(f,n):
    t=f/24; x=full(f'fr/Bt_{f:03d}.exr'); return finish(lens(x,.45,.5,1.03+.035*t,dx=6-7*t),f+80,1.15,bloom=.09)
def shotC(f,n):
    t=f/24; c=pic(f'lay/C_{f:03d}_0.jpg'); warn=sm(seg(t,5.46,5.62)); mg=1.55+.25*warn; a=avg(c)*mg*5; rec=.6*sm(seg(t,.95,1.2))+.6*sm(seg(t,3.65,3.95)); jolt=sm(seg(t,5.5,5.66)); mp=move('C',1.5*math.sin(t*2)+10*rec+22*jolt,-2*math.sin(t*1.7)-9*rec-14*jolt,1+.03*rec+.05*jolt,(W*.86,H*1.1))
    x=plate('C','main')*(a+.03)+plate('C','warm')*WARM*(1-.8*warn)+plate('C','redA')*warn*1.2; x=warp(x,mp); mm=warp(plate('C','m_main'),mp); x=x*cover(mm)+scr('C','Main',c,mg)*mm[...,None]
    dx,dy,r=shake(f,7*warn); return finish(lens(x,.36,.45,1.0+.07*sm(t/5.5)+.05*jolt,dx,dy,r),f+130,1.12,bloom=.10,streak=.05+.10*seg(t,.55,.65),ca=.0012+.004*warn)
RED=np.array([1,.10,.03],np.float32); TINT=np.array([1.15,.62,.55],np.float32)
def alarm(t): return .25+1.0*max(0,math.sin(t*9.2+.6))**1.5,.25+1.0*max(0,math.sin(t*9.2+3.6))**1.5
def decay(t,t0,k): return math.exp(-(t-t0)*k) if t>=t0 else 0.0
back=None; _y,_x=np.mgrid[0:900,0:1600].astype(np.float32); _r=np.hypot((_x-760)/900,(_y-430)/520); deep=(np.exp(-_r**2*2.2)*.20+.012)[...,None]*np.array([1.0,.10,.035],np.float32); QUAD={}
def quad(k):
    if k not in QUAD: m=np.zeros((H*4,W*4),np.uint8); cv2.fillConvexPoly(m,(project(k,S['Main'])*4).round().astype(np.int32),255); QUAD[k]=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    return QUAD[k]
def sparks(t,lands):
    im=np.zeros((H*2,W*2,3),np.float32); r2=np.random.RandomState(9)
    for (p,tl) in lands:
        for i in range(34):
            a=r2.uniform(math.pi*1.04,math.pi*1.96); v=r2.uniform(250,1150); life=r2.uniform(.18,.55); u=t-tl
            if u<0 or u>life: continue
            q=lambda s:(int((p[0]+math.cos(a)*v*s)*2),int((p[1]+math.sin(a)*v*s*.8+1300*s*s)*2)); b=(1-u/life)**1.2; cv2.line(im,q(max(0,u-.016)),q(u+.004),(5*b,2.0*b,.5*b),2,cv2.LINE_AA)
    return cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA)
def inroom(k,f,t,power,recx,recy,recs,flash):
    global back
    if back is None: back=pic('lay/X_000_0.jpg')
    L=lambda i:pic(f'lay/{k}_{f:03d}_{i}.jpg'); M=lambda i:cv2.imread(f'lay/{k}_{f:03d}_{i}.jpg')[:,:,1].astype(np.float32)/255; al,ma,mf,bf,gl=L(0),M(1),M(2),L(3),L(4); ra,rb=alarm(t+(0 if k=='D' else 6.2)); mp=move('D',recx,recy,recs,(W*.80,H*1.15))
    j=int(abs(math.sin(f*12.9898)*43758)%1*60)-30 if k=='D' and f<20 and f%3==0 else 0; bg=np.roll(back,j,1); broke=k=='F' or t>=1.15
    if broke: bg=deep
    sc=scr('D','Main',bg,(1.35 if not broke else 1.0)*power+flash*2.2); glow=(np.array([1.0,.16,.06],np.float32)*(.9+.35*ra)+flash*np.array([3.4,2.6,2.2],np.float32))*power
    x=(plate('D','main')*glow*1.25+plate('D','warm')*WARM*.30+plate('D','redA')*ra*1.8+plate('D','redB')*rb*1.8)*power; wm=plate('D','warm'); hot=np.maximum(wm-.9,0); x=warp(x-hot*WARM*.30*power,mp); m0,man=[warp(plate('D',q),mp) for q in('m_main','m_man')]; mm=quad('D')*(1-man); x=x*(1-man[...,None]*0)+hot*WARM*.30*power*(1-man)[...,None]
    pulse=TINT*(1.25+.45*ra)*power**.5; inn=sc*(1-ma[...,None])+al*pulse; g=np.maximum(gl-(.045 if t<1.21 and k=='D' else .030),0)*np.array([1.0,.74,.70],np.float32)*(.75 if not broke else 1.25)
    if not broke: inn=inn*(1-.25*blur(gl@L709,3)[...,None])+g*1.5
    x=x*(1-cv2.GaussianBlur(cv2.dilate(np.maximum(mm,m0),np.ones((3,3))),(0,0),.6)[...,None])+inn*mm[...,None]; keep=(1-man)[...,None]
    sh=blur(np.roll(mf,(26,10),(0,1)),22)[...,None]*(1-mm[...,None])*keep; x=x*(1-.62*sh); add=np.maximum(bf-0,0)*pulse; x=x*(1-mf[...,None]*keep)+add*keep*np.maximum(1-mm,mf)[...,None]
    if k=='D' and broke: x=x+g*np.clip(1-.75*man,0,1)[...,None]*1.25
    return x,man,keep,pulse
def shotD(f,n):
    t=f/24; h1,h2=decay(t,.26,16),decay(t,1.15,11); r1=sm(seg(t,.27,.45)); r2=1-math.exp(-max(0,t-1.17)*7); r3=sm(seg(t,4.28,4.56)); tr=math.sin(t*23)*1.3*r2; x,*_=inroom('D',f,t,1.0,6*r1+38*r2+44*r3+tr,-3*r1-10*r2-4*r3,1+.012*r1+.05*r2+.05*r3,.35*h1+.9*h2)
    dx,dy,r=shake(f,2+13*h1+24*h2+3*r3); return finish(lens(x,.42,.42,1.04+.08*t/5.3+.06*r3,dx,dy,r),f+180,1.22,bloom=.11,streak=.16+.1*h2,ca=.0016+.006*h2+.003*h1)
def shotE(f,n):
    x=full(f'fr/Et_{min(f,18):03d}.exr'); t=f/24; h=decay(t,.36,12); dx,dy,r=shake(f,1.5+20*h); p=.85+.5*alarm(t+5.3)[0]; x=x*(p if f>18 else 1)+x*h*.9; y=(x@L709)[...,None]; x=(y+(x-y)*.80)*np.array([.86,.92,1.15],np.float32); return finish(lens(x,.45,.5,1.05+.05*sm(seg(t,.1,.36))+.02*t,dx,dy,r),f+240,.86,bloom=.09,ca=.0012+.005*h)
PINS=[(-45,2),(-30,0),(-15,3),(0,1),(15,4),(30,2.5),(45,3.5)]; FALL=math.sqrt(198.2*2/5200)
def shotF(f,n):
    t=f/24; g=min(f,46); lands=[(project('D',[(-x/100,-1.02+.045,1.235-.284)])[0],-.02+o*.034+FALL) for x,o in PINS]; imp=sum(decay(t,tl,16) for _,tl in lands)/2.2; die=1 if t<1.55 else (.25 if f%2 else .7) if t<1.74 else 0
    if 1.96<=t<3.42: return finish(np.zeros((H,W,3),np.float32),f+434,1)
    if die:
        w=sm(seg(t,.25,.9)); x,man,keep,pulse=inroom('F',g,t,die,88-48*w,-17+9*w,1.10-.05*w,.0); p=pic(f'lay/F_{g:03d}_5.jpg'); m=cv2.imread(f'lay/F_{g:03d}_6.jpg')[:,:,1].astype(np.float32)/255; x=x*(1-m[...,None]*keep)+p*pulse*1.1*keep*die+sparks(t,lands)*keep*die
    else:
        x=pic(f'lay/F_{g:03d}_0.jpg'); e=np.maximum(x[...,0]-x[...,2]*1.7-.28,0); a=1-seg(t,1.74,1.95) if t<2 else sm(seg(t,3.42,4.0))*(1+.5*math.sin(t*31)*seg(t,3.6,3.8)); x=e[...,None]*np.array([3.2,.75,.2],np.float32)*a*(1-plate('D','m_man'))[...,None]
    dx,dy,r=shake(f,2*die+15*imp) if t<2 else (0,0,0); z=1.15-.03*sm(t) if t<2 else 1.12+.5*sm(seg(t,3.4,4.7))**2; return finish(lens(x,.42 if t<2 else .487,.42,z,dx,dy,r),f+434,1.22,bloom=.11,streak=.16,ca=.0016+.004*min(1,imp))
if __name__=='__main__':
    which=sys.argv[1]; fr=eval(sys.argv[2]); os.makedirs('co',exist_ok=True)
    for f in fr: cv2.imwrite(f'co/{which}_{f:03d}.jpg',globals()['shot'+which](f,0)[:,:,::-1],[1,96]); print(which,f,flush=True)
