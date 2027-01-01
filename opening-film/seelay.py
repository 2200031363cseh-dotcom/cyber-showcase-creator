import cv2,numpy as np
L=lambda k,f,i:cv2.imread(f'lay/{k}_{f:03d}_{i}.jpg').astype(np.float32)/255
o=[]
for k,f in [('D',5),('D',7),('D',13),('D',20),('D',23),('D',29),('D',34),('D',46),('F',2),('F',5),('F',9),('F',26)]:
    im=L(k,f,0)+L(k,f,4)
    if k=='F': m=L(k,f,6); im=im*(1-m)+L(k,f,5)
    im[:,:,2]+=.12*(1-L(k,f,1)[:,:,0]); o.append(cv2.resize((np.clip(im,0,1)*255).astype(np.uint8),(640,268),interpolation=cv2.INTER_AREA))
cv2.imwrite('t.jpg',np.vstack([np.hstack(o[i:i+3]) for i in range(0,12,3)]))
