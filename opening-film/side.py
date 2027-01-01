# pictures for the two small monitors
from PIL import Image,ImageDraw,ImageFont; import random,math; random.seed(8); F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',s)
im=Image.new('RGB',(450,1800),(5,9,18)); d=ImageDraw.Draw(im); W='step loss cage check pass read write deny scan token gate audit limit trace'.split()
for i in range(90):
    y=8+i*20; bad=random.random()<.07; d.text((14,y),f'{417000+i*7}',font=F(13),fill=(70,90,130)); d.text((90,y),' '.join(random.choice(W) for _ in range(random.randint(2,5))),font=F(13),fill=(255,110,60) if bad else random.choice([(190,205,235),(140,175,240),(150,165,200)]))
im.save('lay/side1.jpg',quality=95)
im=Image.new('RGB',(1200,676),(5,9,18)); d=ImageDraw.Draw(im); 
for i in range(1,12): d.line([(i*100,0),(i*100,676)],fill=(18,28,48)); d.line([(0,i*60),(1200,i*60)],fill=(18,28,48))
p=[(60+i*3.6,90+430*(1-math.exp(-i/70))+random.gauss(0,16)*math.exp(-i/160)) for i in range(300)]; d.line(p,fill=(120,175,255),width=4); p=[(60+i*3.6,560-330*(1-math.exp(-i/110))+random.gauss(0,9)) for i in range(300)]; d.line(p,fill=(255,100,45),width=4)
for i in range(18): h=random.randint(10,60); d.rectangle([60+i*60,640-h,60+i*60+38,640],fill=(60,95,160))
im.save('lay/side2.jpg',quality=95)
