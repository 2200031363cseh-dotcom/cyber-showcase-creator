import sys; sys.path.insert(0,'/home/claude/work'); from sc import *
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); pg=b.new_page(); pg.goto(f'http://127.0.0.1:{serve()}/favicon.svg')
    print(pg.evaluate("""async()=>{const c=new OfflineAudioContext(2,48000,48000),b=await c.decodeAudioData(await (await fetch('/voice/break.mp3')).arrayBuffer()),d=b.getChannelData(0),r=[];for(const t of [3.85,5.77,13.05]){let m=0;for(let i=(t-.12)*48000|0;i<(t-.05)*48000;i++)m=Math.max(m,Math.abs(d[i]));for(let i=(t-.05)*48000|0;i<(t+.2)*48000;i++)if(Math.abs(d[i])>m*1.5+.12){r.push([t,+(i/48000).toFixed(3)]);break}}return [b.duration,r]}"""))
