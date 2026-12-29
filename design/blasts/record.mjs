// Record both blasts from the real game at native 60 fps and real time, build
// the private page. Frames are stepped one by one, so a slow machine drops none.
//   node design/blasts/record.mjs     writes dist/instagram/blasts/
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,writeFileSync} from 'node:fs'
import {serve} from '../../tools/serve.mjs'
import {openMatch} from '../stage.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const out='dist/instagram/blasts/',FPS=60,BEFORE=60,AFTER=190
mkdirSync(out,{recursive:true})
const server=await serve(),browser=await chromium.launch()
const url='http://127.0.0.1:'+server.address().port+'/?lang=ru'
async function film(kind,part,seed){
  const p=await browser.newPage({viewport:{width:853,height:533},deviceScaleFactor:1.5,locale:'ru-RU'})
  p.on('pageerror',e=>console.log('ERR',e.message))
  await p.addInitScript(()=>{
    localStorage.setItem('kv.musicPaused','yes');localStorage.setItem('kv.boosts','on')
    localStorage.setItem('kv.roster7',JSON.stringify([0,1,2,3].map(i=>({seat:i,role:'ai',color:i+1,team:i+1,level:5,temper:4,control:'mouse'}))))
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.frame=f,1):raf(f)
    let now=0
    window.run=n=>{for(let i=0;i<n;i++)window.frame(now+=1000/60)}
  })
  await p.route('**/match.js*',async route=>route.fulfill({contentType:'text/javascript',body:openMatch(await (await route.fetch()).text())}))
  await p.goto(url)
  await p.click('#play');await p.click('#last')
  await p.evaluate(seed=>{window.clock=Date.now;Date.now=()=>seed},seed)
  await p.click('#begin');await p.evaluate(()=>{Date.now=window.clock});await p.click('#action')
  // Play on until two large swarms are about to meet. The pickup lies between
  // them, the first virus that comes takes it for its colony.
  const scene=await p.evaluate(()=>{
    const m=match,centre=t=>{const l=m.units.filter(u=>u.team===t);return {x:l.reduce((a,u)=>a+u.x,0)/l.length,y:l.reduce((a,u)=>a+u.y,0)/l.length,t}}
    window.run(300)
    for(let i=0;i<4000&&m.winner===null;i++){
      window.run(1)
      if(i%6)continue
      const all=m.players.filter(q=>q.count>60).map(q=>centre(q.id))
      for(const a of all)for(const b of all)if(a.t!==b.t){
        // Closer to the enemy than to the own centre, so the blast meets a crowd.
        const at={x:a.x+(b.x-a.x)*.72,y:a.y+(b.y-a.y)*.72},near=(t,r)=>m.units.filter(u=>u.team===t&&Math.hypot(u.x-at.x,u.y-at.y)<r).length
        if(Math.hypot(a.x-b.x,a.y-b.y)<230&&near(b.t,70)>16&&near(b.t,150)>50&&at.x>260&&at.x<m.w-260&&at.y>200&&at.y<m.h-190)return {who:a.t,whom:b.t,core:near(b.t,70),tick:m.ticks}
      }
    }
    return null
  })
  if(!scene)throw Error('no meeting on map '+seed)
  await p.addStyleTag({content:'*{transition:none!important;animation-play-state:paused!important}#fullscreen{display:none}'})
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+part+'.mp4'],{stdio:['pipe','inherit','inherit']})
  for(let i=0;i<BEFORE+AFTER;i++){
    await p.evaluate(({i,BEFORE,kind,who,whom})=>{
      const m=match
      if(i===BEFORE-30){
        const mid=t=>{const l=m.units.filter(u=>u.team===t);return {x:l.reduce((a,u)=>a+u.x,0)/l.length,y:l.reduce((a,u)=>a+u.y,0)/l.length}},a=mid(who),b=mid(whom)
        window.drop={kind,x:a.x+(b.x-a.x)*.72,y:a.y+(b.y-a.y)*.72,until:m.ticks+900};m.boosts.next=Infinity;m.boosts.item=null
      }
      if(i===BEFORE){
        // One scout of the attacking colony reaches the pickup.
        const scout=m.units.filter(u=>u.team===who).sort((p,q)=>Math.hypot(p.x-window.drop.x,p.y-window.drop.y)-Math.hypot(q.x-window.drop.x,q.y-window.drop.y))[0]
        Object.assign(scout,{x:window.drop.x,y:window.drop.y});m.boosts.item=window.drop
      }
      window.run(1)
    },{i,BEFORE,kind,who:scene.who,whom:scene.whom})
    if(!ff.stdin.write(await p.screenshot({type:'jpeg',quality:95})))await once(ff.stdin,'drain')
  }
  ff.stdin.end();await once(ff,'close')
  await p.close()
  console.log(part,'map',seed,JSON.stringify(scene))
}
try{
  await Promise.all([film('biobomb','biobomb-1',11),film('biobomb','biobomb-2',23),film('wave','push-1',11),film('wave','push-2',23)])
}finally{await browser.close();server.close()}
const clip=(file,name,text)=>`<figure><video src="${file}.mp4" autoplay loop muted playsinline controls></video><figcaption><b>${name}</b> ${text}</figcaption></figure>`
writeFileSync(out+'index.html',`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Krinik-O-Virus · Биобомба и Толчок</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#040b17;color:#f0f9ff;font:500 16px/1.4 "Segoe UI",system-ui,sans-serif;padding:20px clamp(12px,3vw,36px) 40px}
h1{font-size:clamp(22px,4vw,30px);margin:0 0 12px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:14px}
figure{margin:0;border:1px solid #9bc6e633;border-radius:16px;overflow:hidden;background:#061727}video{display:block;width:100%;aspect-ratio:853/533}figcaption{padding:10px 14px;color:#b6cadd}figcaption b{color:#f0f9ff}
nav{display:flex;gap:8px;margin:0 0 16px;align-items:center;color:#b6cadd}button{font:650 15px inherit;font-family:inherit;min-height:44px;min-width:56px;color:#b6cadd;background:#0e293e;border:1px solid #9bc6e633;border-radius:12px}button[aria-pressed=true]{color:#68ffe0;background:#164646}
</style></head><body><h1>Биобомба и Толчок</h1><nav>Скорость <button data-rate="1" aria-pressed="true">1×</button><button data-rate=".5" aria-pressed="false">½×</button><button data-rate=".25" aria-pressed="false">¼×</button></nav><main>
${clip('biobomb-1','БиоБомба.','Эпицентр сгорает, остальных отбрасывает волна.')}${clip('push-1','Толчок.','Враги разлетаются по полю, своя колония стоит.')}${clip('biobomb-2','БиоБомба.','Другая партия.')}${clip('push-2','Толчок.','Другая партия.')}
</main><script>
const all=[...document.querySelectorAll('video')],keys=[...document.querySelectorAll('button')]
for(const k of keys)k.onclick=()=>{for(const v of all){v.playbackRate=Number(k.dataset.rate);v.play()}for(const q of keys)q.setAttribute('aria-pressed',String(q===k))}
</script></body></html>`)
console.log(out+'index.html')
