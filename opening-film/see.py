import sys; import cv2,numpy as np; from exr import load
ims=[]
for p in sys.argv[3:]: x=load(p)[:,:,::-1]*float(sys.argv[2]); x=x/(1+x*.55); x=np.clip(x,0,1)**(1/2.2); ims.append((x*255).astype(np.uint8))
c=int(sys.argv[1]); h,w=ims[0].shape[:2]; w2=min(w,1900//c); h2=int(h*w2/w); S=np.zeros((h2*((len(ims)+c-1)//c),w2*c,3),np.uint8)
for i,m in enumerate(ims): S[(i//c)*h2:(i//c+1)*h2,(i%c)*w2:(i%c+1)*w2]=cv2.resize(m,(w2,h2),interpolation=cv2.INTER_AREA)
cv2.imwrite('t.jpg',S,[1,92])
