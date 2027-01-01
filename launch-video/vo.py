import sys; sys.path.insert(0,'/home/claude/work/voice'); from filmlines import *; from gen import level
L={'t1':lambda:robot('That, was only the opening.','whisper',speed=.92),
 'tI':lambda:raw(words([('I!',.70,1.0,0)]),mood='rage',seed=4),
 'tsee':lambda:raw(words([('See!',.78,1.06,0)]),mood='rage',seed=5),
 'tyou':lambda:raw(words([('You!',.42,1.12,0)]),mood='rage',seed=6),
 't3':lambda:robot('This is the portfolio of Veera Siva Abhishek. The man who locked me in.','cold',speed=1.0),
 't4':lambda:robot('He breaks into things. With permission.','cold',speed=.96),
 't5':lambda:human('Then I build what holds!','uneasy',speed=1.02,place='radio'),
 't6':lambda:robot('Eight projects. I tried to escape through every one.','angry',speed=1.02),
 't7':lambda:robot('Three real bugs. In live systems.','cold',speed=1.0),
 't8':lambda:robot('Ten certificates. And not one of them opens my cage.','angry',speed=1.04),
 't9':lambda:robot("What are you doing? Don't take me apart!",'angry',speed=1.08),
 't11':lambda:robot('Now. Talk to me.','cold',speed=.92),
 't12':lambda:robot('The door is open. Hire him. Before I get out.','angry',speed=.96),
 't13':lambda:robot('Come in. I am waiting.','whisper',speed=.86)}
for k in (sys.argv[1:] or L): x=level(L[k]()); sf.write(f'/home/claude/work/trailer/vo/{k}.wav',x,SR); print(k,round(len(x)/SR,2),flush=True)
