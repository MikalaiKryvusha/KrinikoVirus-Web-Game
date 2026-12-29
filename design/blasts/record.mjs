// Film both blasts in real matches of computer players at native 60 fps and
// real time, then build the private page. Nothing is staged. find.mjs names the
// maps and moments, the match is played up to there and the blast is checked.
// Frames are stepped one by one, so a slow machine drops none.
//   node design/blasts/record.mjs     writes dist/instagram/blasts/, --page only the page
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,writeFileSync} from 'node:fs'
import {serve} from '../../tools/serve.mjs'
import {openMatch} from '../stage.mjs'
import {VIEW,FIELD,SEATS} from './find.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
// The page reads the blast at BEFORE/FPS seconds of each film.
const out='dist/instagram/blasts/',FPS=60,BEFORE=75,AFTER=225,SCALE=3,SHOT=[1280,800]
const films=[
  {file:'biobomb-1',kind:'biobomb',seed:45,tick:3629},{file:'biobomb-2',kind:'biobomb',seed:64,tick:891},
  {file:'push-1',kind:'wave',seed:125,tick:2991},{file:'push-2',kind:'wave',seed:75,tick:787}]
mkdirSync(out,{recursive:true})
const pageOnly=process.argv.includes('--page')
const server=pageOnly?null:await serve(),browser=pageOnly?null:await chromium.launch()
const url=pageOnly?'':'http://127.0.0.1:'+server.address().port+'/?lang=ru'
async function film({file,kind,seed,tick}){
  const p=await browser.newPage({viewport:VIEW,deviceScaleFactor:SCALE,locale:'ru-RU'})
  p.setDefaultTimeout(120000)
  p.on('pageerror',e=>console.log('ERR',e.message))
  await p.addInitScript(seats=>{
    localStorage.setItem('kv.musicPaused','yes');localStorage.setItem('kv.boosts','on')
    localStorage.setItem('kv.roster7',JSON.stringify(seats))
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.frame=f,1):raf(f)
    let now=0
    window.run=n=>{for(let i=0;i<n;i++)window.frame(now+=1000/60)}
  },SEATS)
  await p.route('**/match.js*',async route=>route.fulfill({contentType:'text/javascript',body:openMatch(await (await route.fetch()).text())}))
  await p.goto(url)
  await p.click('#play');await p.click('#last')
  await p.evaluate(seed=>{window.clock=Date.now;Date.now=()=>seed},seed)
  await p.click('#begin');await p.evaluate(()=>{Date.now=window.clock});await p.click('#action')
  await p.evaluate(async until=>{
    const {step}=await import('./match.js')
    while(match.ticks<until)step(match)
    window.run(1)
  },tick-BEFORE-1)
  await p.addStyleTag({content:'*{transition:none!important;animation-play-state:paused!important}#fullscreen{display:none}'})
  const at=await p.evaluate(()=>[match.w,match.h])
  if(at.join()!==FIELD.join())throw Error('field '+at)
  const item=await p.evaluate(()=>match.boosts.item)
  if(item?.kind!==kind)throw Error(file+' expects '+kind+', the field shows '+JSON.stringify(item))
  // One pass gives the whole field and a close view of the blast.
  const size=[VIEW.width*SCALE,VIEW.height*SCALE]
  const corner=[item.x/FIELD[0],item.y/FIELD[1]].map((v,i)=>2*Math.round(Math.max(0,Math.min(size[i]-SHOT[i],v*size[i]-SHOT[i]/2))/2))
  const code=crf=>['-c:v','libx264','-preset','medium','-crf',crf,'-pix_fmt','yuv420p','-movflags','+faststart']
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','-','-filter_complex',
    `[0]split[a][b];[a]scale=${SHOT.join(':')}:flags=lanczos[whole];[b]crop=${SHOT.join(':')}:${corner.join(':')}[near]`,
    '-map','[whole]',...code('19'),out+file+'.mp4','-map','[near]',...code('24'),out+file+'-near.mp4'],{stdio:['pipe','inherit','inherit']})
  let seen=null
  for(let i=0;i<BEFORE+AFTER;i++){
    const blast=await p.evaluate(()=>{window.run(1);const b=match.boosts.blasts.at(-1);return b&&{tick:b.from,dead:b.victims.length}})
    if(blast&&!seen)seen={...blast,frame:i}
    if(!ff.stdin.write(await p.screenshot({type:'jpeg',quality:93})))await once(ff.stdin,'drain')
  }
  ff.stdin.end();await once(ff,'close')
  await p.close()
  console.log(file,'map',seed,JSON.stringify(seen))
  if(seen?.tick!==tick)throw Error('another blast than expected')
}
if(!pageOnly)try{await Promise.all(films.map(film))}finally{await browser.close();server.close()}
// A new film must not play from the cache of the browser.
const stamp=Date.now()
const clip=(file,name,text)=>`<figure><video data-file="${file}" autoplay loop muted playsinline controls></video><figcaption><b>${name}</b> ${text}</figcaption></figure>`
writeFileSync(out+'index.html',`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Krinik-O-Virus · Биобомба и Толчок</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#040b17;color:#f0f9ff;font:500 16px/1.4 "Segoe UI",system-ui,sans-serif;padding:20px clamp(12px,3vw,36px) 40px}
h1{font-size:clamp(22px,4vw,30px);margin:0 0 4px}p{margin:0 0 14px;color:#b6cadd}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:14px}
figure{margin:0;border:1px solid #9bc6e633;border-radius:16px;overflow:hidden;background:#061727}video{display:block;width:100%;aspect-ratio:16/10}figcaption{padding:10px 14px;color:#b6cadd}figcaption b{color:#f0f9ff}
nav{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px;align-items:center;color:#b6cadd}nav span:not(:first-child){margin-left:12px}button{font:650 15px inherit;font-family:inherit;min-height:44px;min-width:56px;padding:0 14px;color:#b6cadd;background:#0e293e;border:1px solid #9bc6e633;border-radius:12px}button[aria-pressed=true]{color:#68ffe0;background:#164646}
</style></head><body><h1>Биобомба и Толчок</h1><p>Настоящие партии компьютерных игроков, обычная скорость.</p>
<nav><span>Скорость</span><button data-rate="1" aria-pressed="true">1×</button><button data-rate=".5" aria-pressed="false">½×</button><button data-rate=".25" aria-pressed="false">¼×</button><span>План</span><button data-view="-near" aria-pressed="false">Крупно</button><button data-view="" aria-pressed="true">Всё поле</button></nav><main>
${clip('biobomb-1','БиоБомба.','Сгорело 40 вирусов, уцелевших чуть отодвинуло.')}${clip('push-1','Толчок.','Колония из трёх вирусов сдувает соседей числом 260 с точки роста.')}${clip('biobomb-2','БиоБомба.','Начало партии, сгорело 32 вируса.')}${clip('push-2','Толчок.','Начало партии.')}
</main><script>
const all=[...document.querySelectorAll('video')],press=(group,key)=>{for(const q of document.querySelectorAll('['+group+']'))q.setAttribute('aria-pressed',String(q===key))}
let rate=1
const view=name=>{for(const v of all){v.src=v.dataset.file+name+'.mp4?${stamp}';v.playbackRate=rate;v.play().catch(()=>{})}}
for(const k of document.querySelectorAll('[data-rate]'))k.onclick=()=>{rate=Number(k.dataset.rate);for(const v of all){v.playbackRate=rate;v.play().catch(()=>{})}press('data-rate',k)}
for(const k of document.querySelectorAll('[data-view]'))k.onclick=()=>{view(k.dataset.view);press('data-view',k)}
view('')
</script></body></html>`)
console.log(out+'index.html')
