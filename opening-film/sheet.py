import sys,cv2,numpy as np
c=int(sys.argv[1]); w=int(sys.argv[2]); f=[cv2.resize(cv2.imread(f'co/{q}.jpg'),(w,int(w*670/1600)),interpolation=cv2.INTER_AREA) for q in sys.argv[3].split(',')]
while len(f)%c: f.append(f[0]*0)
cv2.imwrite('t.jpg',np.vstack([np.hstack(f[i:i+c]) for i in range(0,len(f),c)]),[1,90])
