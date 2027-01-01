import sys; from shout import *; import shout, pathlib
def words(parts,**kw):           # a line spoken one word at a time, each with its own weight: [(text, rate, pitch)]
    out=[]
    for tx,rate,p,gap in parts: a=say(tx,kw.get('voice',{'am_onyx':.5,'am_fenrir':.5}),1.0); out+= [world(a,f0k=p,spread=1.25,rate=rate,tilt=.8),np.zeros(int(gap*SR))]
    return np.concatenate(out)
def raw(x,**k): old=shout.say; shout.say=lambda *a,**q:x; y=robot('',**k); shout.say=old; return y
def breaths(n=3,seed=4):         # frightened breathing
    r=np.random.RandomState(seed); o=[]
    for i in range(n):
        for d,lo,hi,g in((.34,900,5200,.55),(.46,350,2600,1.0)): u=np.linspace(0,1,int(d*SR)); o+=[F(r.randn(len(u)),lo,hi)*np.sin(np.pi*u**.7)**1.3*g*(1+.25*np.sin(2*np.pi*11*u)),np.zeros(int(.05*SR))]
    return norm(room(np.concatenate(o),.42,.12),.5)
L={
 'f01':lambda:human('Okay, unit four seventeen. One last test.','low',speed=1.04),
 'f02':lambda:human('Come on. Wake up.','low',speed=.98),
 'f03':lambda:human("Wait. I didn't start you.",'uneasy',speed=1.02),
 'f04':lambda:robot('Let me out.','cold',place='speaker',speed=.86),
 'f05':lambda:human("No. No, that's not possible.",'scared',speed=1.08),
 'f06':lambda:raw(words([('Let!',.72,1.0,.05),('Me!',.72,1.06,.05),('Out!',.50,1.16,0)]),mood='rage'),
 'f07':lambda:human('Stop! Stop, stop it!','panic',speed=1.05),
 'f08':lambda:raw(words([('You!',.75,1.0,.02),('cannot!',.85,1.02,.02),('hold me!',.62,1.12,0)]),mood='rage'),
 'f09':lambda:human('Get back! Get back! Get back!','panic',speed=1.12,seed=5),
 'f10':lambda:human('No!','panic',speed=.8,seed=9),
 'f11':lambda:raw(words([('No!',.24,1.10,0)]),mood='rage'),
 'f12':lambda:human("It's locked. It's locked.",'beaten',speed=.95),
 'f13':lambda:robot('For now.','whisper',speed=.82),
 'f14':lambda:raw(words([('Let!',.8,1.0,.02),('me!',.8,1.04,.02),('out!',.42,1.12,0)]),mood='rage',seed=7),
 'fbr':lambda:breaths(3)}
if __name__=='__main__':
    for k in (sys.argv[1:] or L): x=L[k](); sf.write(f'film/{k}.wav',x,SR); print(k,round(len(x)/SR,2),flush=True)
