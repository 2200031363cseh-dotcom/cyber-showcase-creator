# The edit: film, filmed pages, captions and end card, joined to the sound.
import sys,cv2,numpy as np,subprocess,os,math; from plan import *; from over import CAPS
cv2.setNumThreads(2); W,H=1920,1080; only=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else None
co=[(k,f+(k=='E')) for k,n in zip('ABCDEF',(101,34,150,127,22,113)) for f in range(n)]
def film(t): k,f=co[min(len(co)-1,int(round(t*FPS)))]; x=cv2.imread(f'/home/claude/work/cine/co/{k}_{f:03d}.jpg'); y=np.zeros((H,W,3),np.uint8); y[138:942]=cv2.resize(x,(W,804),interpolation=cv2.INTER_LANCZOS4); return y
P={}; 
def ov(n):
    if n not in P: q=cv2.imread(f'ov/{n}.png',-1).astype(np.float32); ys=np.where(q[:,:,3].max(1)>0)[0]; P[n]=(ys[0],ys[-1]+1,q[ys[0]:ys[-1]+1])
    return P[n]
def lay(x,n,a=1.,dy=0,wipe=1.):
    if a<=0: return x
    y0,y1,q=ov(n); y0,y1=y0+int(dy),y1+int(dy); cut=max(0,y1-H); q=q[:q.shape[0]-cut] if cut else q; y1-=cut; m=q[:,:,3:]/255.*a
    if wipe<1: g=np.clip((wipe*1.25*W-np.arange(W))/(.18*W),0,1)[None,:,None]; m=m*g
    x[y0:y1]=(x[y0:y1]*(1-m)+q[:,:,:3]*m).astype(np.uint8); return x
sm=lambda x:(lambda x:x*x*(3-2*x))(min(1,max(0,x))); out3=lambda x:1-(1-min(1,max(0,x)))**3
def zoom(x,z,dx=0,dy=0): M=np.float32([[z,0,W/2*(1-z)+dx],[0,z,H/2*(1-z)+dy]]); return cv2.warpAffine(x,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
_o,_n=[cv2.imread(f'ov/{k}.png',-1)[20:52,1360:1464].astype(np.float32) for k in('voff','von')]; _m=cv2.dilate((_o[:,:,3]>12).astype(np.uint8),np.ones((3,3),np.uint8)); _c=_o[:,:,3]>235
def says(x):   # the page was filmed silent: its header must say that the voice is on
    r=x[20:52,1360:1464]; g=cv2.inpaint(r,_m,3,cv2.INPAINT_TELEA).astype(np.float32); d=(_o[:,:,:3]-g)[_c]; k=float(np.clip(((r-g)[_c]*d).sum()/max(1,(d*d).sum()),0,1)); a=_n[:,:,3:]/255.*k; x[20:52,1360:1464]=(g*(1-a)+_n[:,:,:3]*a).astype(np.uint8); return x
HITS=[a for n,a,b in SHOTS if n!='intro']
def pic(f):
    t=f/FPS
    if t<7: x=film(7.95+t)
    elif t<9: x=film(17.10+t-7)
    elif t<11: x=film(21.5+(t-9.75)) if t>=9.75 else np.zeros((H,W,3),np.uint8)
    elif t<60.5+SH:
        n,a,b=next(s for s in SHOTS if s[1]<=t+1e-6<s[2]-1e-6); x=cv2.imread(f'sh/{n}_{f-round(a*FPS):03d}.jpg'); x=x if t<BRK+16.55 else says(x); u=t-a
        if n!='intro': z=1+(.075 if b-a<.6 else .05)*math.exp(-u*(11 if b-a<.6 else 8)); x=zoom(x,z+(.012*u if b-a<.6 else 0)) if z>1.001 or b-a<.6 else x
        if n!='intro' and u<.09: x=cv2.convertScaleAbs(x,alpha=1+.55*(1-u/.09),beta=10*(1-u/.09))
    else:
        u=t-60.5-SH; x=cv2.imread(f'sh/end_{min(143,f-round((60.5+SH)*FPS)):03d}.jpg'); x=cv2.convertScaleAbs(x,alpha=min(1,u/.5)); sh=np.ones((H,1,1),np.float32); sh[520:]=np.clip(1-(np.arange(560)/200.),.12,1)[:,None,None]; x=(x*sh).astype(np.uint8); d=11*math.exp(-u*6); 
        lay(x,'name',min(1,u/.08),d*math.sin(u*60),1); lay(x,'role',sm((u-.9)/.5),14*(1-out3((u-.9)/.6))); lay(x,'url',sm((u-1.3)/.4),18*(1-out3((u-1.3)/.6)))
    for i,(a,b,w,s) in enumerate(CAPS):
        if a-.001<=t<b: lay(x,f'c{i:02d}',min(1,(t-a)/.08+.35,(b-t)/.10+.2),-136 if 45.5<=t-SH<56.5 else 0)
    if t>END-.9: x=cv2.convertScaleAbs(x,alpha=max(0,(END-t-.1)/.8))
    return x
if __name__=='__main__':
    if only is not None:
        for f in only: cv2.imwrite(f'co_{f:04d}.jpg',pic(f),[1,92])
        sys.exit()
    n=int(END*FPS); p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','1920x1080','-r','24','-i','-','-i','mix.wav','-af','volume=-1.8dB,alimiter=limit=0.80:level=false','-c:v','libx264','-preset','medium','-crf','22','-pix_fmt','yuv420p','-profile:v','high','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','48','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart','trailer.tmp.mp4'],stdin=subprocess.PIPE)
    for f in range(n): p.stdin.write(pic(f).tobytes())
    p.stdin.close(); assert p.wait()==0; os.rename('trailer.tmp.mp4','trailer.mp4'); print('done',n/FPS)
