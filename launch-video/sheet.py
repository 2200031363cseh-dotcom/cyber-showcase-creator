import sys,cv2,numpy as np,os
c,w=int(sys.argv[1]),int(sys.argv[2]); o=[]
for q in sys.argv[3].split(','):
    p=q if '/' in q else f'sh/{q}.jpg'; x=cv2.imread(p) if os.path.exists(p) else np.zeros((1080,1920,3),np.uint8); o.append(cv2.resize(x,(w,w*9//16),interpolation=cv2.INTER_AREA))
while len(o)%c: o.append(o[0]*0)
cv2.imwrite('m.jpg',np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]),[1,90])
