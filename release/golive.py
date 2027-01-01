# Builds the public package of the site from site2.
import re,hashlib,base64,shutil,os,sys
from PIL import Image
S='/home/claude/site2'; D='/home/claude/work/deploy-next/site'; R='/home/claude/cyber-showcase-creator/site'; U='https://veera-siva-abhishek.onrender.com/'; F=sys.argv[1] if len(sys.argv)>1 else 'https://2200031363cseh-dotcom.github.io/cyber-showcase-creator/v3/'; O='/'.join(F.split('/')[:3])
shutil.rmtree(D,ignore_errors=True); shutil.copytree(S,D,ignore=shutil.ignore_patterns('node_modules','.*')); shutil.copytree(R+'/resume',D+'/resume')
m=open(D+'/index.html').read()
def sub(a,b):
    global m; assert m.count(a)==1,(m.count(a),a); m=m.replace(a,b)
m,n=re.subn(r'<meta name="claude:search"[^>]*>\n','',m); assert n==1
im=re.search(r'<script type="importmap">(.*?)</script>',m,re.S)[1]; h=base64.b64encode(hashlib.sha256(im.encode()).digest()).decode()
sub('<meta charset="utf-8">\n',f'''<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'wasm-unsafe-eval' 'sha256-{h}'; worker-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob: {O}; connect-src 'self' blob: {O}; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="files" content="{F}">
<link rel="preconnect" href="{O}">
<link rel="preconnect" href="{O}" crossorigin>
''')
sub('<meta property="og:type" content="website">',f'''<meta property="og:type" content="website">
<meta property="og:url" content="{U}">
<meta property="og:image" content="{U}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A steel robot with glowing red eyes behind the name Veera Siva Abhishek">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{U}">''')
a='<div class="row"><a class="btn" data-magnet href="https://www.linkedin.com'
sub(a,'<div class="row"><a class="btn" data-magnet href="resume/Veera_Siva_Abhishek_Cybersecurity_Resume.pdf" download>Cybersecurity resume</a><a class="btn" data-magnet href="resume/Veera_Siva_Abhishek_AI_Safety_Resume.pdf" download>AI safety resume</a></div>\n    '+a)
open(D+'/index.html','w').write(m)
open(D+'/css/site.css','a').write('\n/* the public site has one more row of buttons on the last page */\n@media (min-width:900px) and (max-height:800px){#contact h2{font-size:min(4vw,60px);white-space:nowrap}#contact .copy{gap:14px}}\n')
i=Image.open('/home/claude/work/share-frame.jpg').convert('RGB'); H=int(1920*630/1200); i.crop((0,1080-H,1920,1080)).resize((1200,630),Image.LANCZOS).save(D+'/og.jpg',quality=90)
print(h, sum(os.path.getsize(os.path.join(r,f)) for r,_,fs in os.walk(D) for f in fs)/1e6,'MB')
