# joins the shots into the wide film and the tall one for phones
import cv2,numpy as np,subprocess,sys,os
from tl import *; L=[(k,f+(k=='E')) for k,n in zip('ABCDEF',(NA,NB,NC,ND,NE,NF)) for f in range(n)]
lp=lambda a,b,t:a+(b-a)*min(1,max(0,t))*min(1,max(0,t))*(3-2*min(1,max(0,t)))
def mid(k,f):      # where the tall picture looks, as a share of the wide one
    if k=='A': return lp(.545,.53,f/100)
    if k=='B': return .56
    if k=='C': return lp(.46,.175,(f-52)/9) if f<88 else lp(.175,.42,(f-88)/14) if f<131 else .21
    if k=='D': return lp(.43,.47,(f-28)/16) if f<90 else lp(.47,.60,(f-92)/16)
    if k=='E': return .44
    return lp(.60,.47,f/9) if f<60 else .515
ff=lambda w,h,o,crf:subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','24','-i','-','-i','film.wav','-c:v','libx264','-preset','slow','-crf',str(crf),'-pix_fmt','yuv420p','-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-g','48','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',o+'.tmp.mp4'],stdin=subprocess.PIPE)
a=ff(1600,670,'wide',27); b=ff(720,960,'tall',29)
for k,f in L:
    p=f'co/{k}_{f:03d}.jpg'; x=cv2.imread(p); x=np.zeros((670,1600,3),np.uint8) if x is None else x; a.stdin.write(x.tobytes())
    w=502; c=int(np.clip(mid(k,f)*1600-w/2,0,1600-w)); b.stdin.write(cv2.resize(x[:,c:c+w],(720,960),interpolation=cv2.INTER_CUBIC).tobytes())
for q,o in((a,'wide'),(b,'tall')): q.stdin.close(); assert q.wait()==0; os.rename(o+'.tmp.mp4',o+'.mp4')
print(len(L),'frames',len(L)/24)
