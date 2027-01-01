# Films the real page one frame at a time: the page's clock only moves when a picture has been taken.
import sys,time,json,os; sys.path.insert(0,'/home/claude/work'); from sc import *
CLOCK=r"""(()=>{ const gp=WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter=function(p){return p===37446?'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070)':p===37445?'Google Inc. (NVIDIA)':gp.call(this,p)};
const now=performance.now.bind(performance), raf=window.requestAnimationFrame.bind(window), st=window.setTimeout.bind(window), ct=window.clearTimeout.bind(window); let cold=false, v=0, q=[], T=[], id=1e6; const seen=new Map();
performance.now=()=>cold?v:now(); window.requestAnimationFrame=(f)=>cold?(f.name==='frame'?0:(q.push(f),1)):raf(f.name==='frame'?(t)=>{if(!cold)f(t)}:f); window.setTimeout=(f,ms=0,...a)=>{ if(!cold) return st(f,ms,...a); T.push({id:++id,at:v+ms,f:()=>f(...a)}); return id; }; window.clearTimeout=(i)=>{ T=T.filter(x=>x.id!==i); ct(i); };
window.CLK={freeze(){v=now();cold=true;for(const a of document.getAnimations()){a.finish?.call&&0}}, get t(){return v}, step(dt){ v+=dt*1000; const due=T.filter(x=>x.at<=v).sort((a,b)=>a.at-b.at); T=T.filter(x=>x.at>v); for(const x of due) x.f(); const l=q; q=[]; for(const f of l) f(v); }, css(){ for(const a of document.getAnimations()){ if(!seen.has(a)){ seen.set(a,v); a.pause(); } const e=v-seen.get(a), end=a.effect.getComputedTiming().endTime; if(e>=end){ try{a.finish()}catch{a.cancel()} seen.delete(a);} else a.currentTime=e; } } }; })()"""
ENV=json.load(open('/home/claude/work/trailer/env.json')) if os.path.exists('/home/claude/work/trailer/env.json') else {'H':96,'e':[]}
FPS=24
class Roll:
    def __init__(s,p,w=1920,h=1080,**k):
        s.port=serve(); b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); c=b.new_context(viewport={'width':w,'height':h},**k); s.b=b; s.pg=pg=c.new_page(); s.err=[]; pg.on('pageerror',lambda e:s.err.append(str(e)[:300])); pg.add_init_script(CLOCK); pg.goto(f'http://127.0.0.1:{s.port}/index.html#debug'); ready(pg)
        pg.evaluate("""(E)=>{ window.E=E; const S=__site, v=S.voice; v.set=()=>{}; v.unlock=()=>{}; v.scene=()=>{}; v.ahead=()=>{}; v.leave=()=>{}; v.stop=()=>{}; v.fetch=()=>{}; v.play=()=>new Promise(r=>setTimeout(r,9000)); v.speak=v.play; window.VT=-1; v.level=()=>{ if(VT<0) return 0; const x=VT*E.H,i=Math.floor(x); return (E.e[i]||0)+((E.e[i+1]||0)-(E.e[i]||0))*(x-i); }; const st=document.createElement('style'); st.textContent='#caption,#load,#again{display:none!important}'; document.head.append(st); }""",ENV)
        pg.evaluate("async()=>{for(const s of __site.order) await __site.wake(s)}"); time.sleep(1); pg.evaluate("CLK.freeze()")
    def js(s,x,*a): return s.pg.evaluate(x,*a)
    def run(s,sec,draw=False,n=FPS):         # let time pass without taking pictures
        s.js("([k,n,d])=>{for(let i=0;i<k;i++){CLK.step(1/n);__site.advance(1/n,1/n,d&&i===k-1);CLK.css();}}",[max(1,round(sec*n)),n,draw])
    def go(s,name): s.js("n=>{const S=__site,b=S.beats.find(q=>q.name===n);S.lightsOn();S.glide.on=false;const y=b.i===0?0:b.i===S.beats.length-1?document.documentElement.scrollHeight-innerHeight:(b.a+b.z)/2;scrollTo({top:y,behavior:'instant'});}",name); 
    def shoot(s,tag,frames,vt=None,each=None):   # vt: the time in the finished video, for the jaw
        t0=time.time()
        for f in range(frames):
            if each: each(f)
            s.js("([d,vt])=>{window.VT=vt;CLK.step(d);__site.advance(d,d,true);CLK.css();}",[1/FPS,-1 if vt is None else vt+f/FPS]); s.pg.screenshot(path=f'/home/claude/work/trailer/sh/{tag}_{f:03d}.jpg',type='jpeg',quality=95)
        print(tag,frames,'frames',round((time.time()-t0)/frames,2),'s each',s.err[:2],flush=True)
