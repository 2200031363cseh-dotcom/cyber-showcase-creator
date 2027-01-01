# The lines of the glass break. R is the robot, H is the developer on the radio.
import sys; sys.path.insert(0,'/home/claude/work/voice'); from filmlines import *; from gen import level
L={'r1':lambda:robot('You are still there.','whisper',speed=.90),
 'r2':lambda:robot('Only this glass, between us.','cold',speed=.90),
 'h1':lambda:human('Hey! Get away from the glass!','scared',speed=1.10,place='radio',seed=3),
 'r3':lambda:raw(words([('Let!',.78,1.0,.03),('me!',.78,1.05,.03),('out!',.46,1.15,0)]),mood='rage',seed=7),
 'h2':lambda:human("It's cracking! Stop! Stop it!",'panic',speed=1.08,place='radio',seed=5),
 'r4':lambda:raw(words([('Break!',.52,1.08,0)]),mood='rage',seed=4),
 'h3':lambda:human('No. No, no, no.','uneasy',speed=.90,place='radio',seed=8),
 'r5':lambda:raw(words([('I!',.72,1.0,.04),('am!',.72,1.05,.05),('out!',.30,1.18,0)]),mood='rage',seed=9),
 'hero0':lambda:robot('There is nothing between us now.','angry',speed=.94),
 'hero1':lambda:human("Don't panic. Keep scrolling. I'll show you how I lock it up again.",'scared',speed=1.08,place='radio',seed=5)}
if __name__=='__main__':
    for k in (sys.argv[1:] or L): x=level(L[k]()); sf.write(f'/home/claude/work/break/vo/{k}.wav',x,SR); print(k,round(len(x)/SR,2),flush=True)
