// Observe the actual cached layer as drawn in a match, before the sprites.
// Seed only the click on Begin. No simulation internals or render code are replaced.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_210.md]
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {soundtrack} from '../web/soundtrack.js'
const require=createRequire(import.meta.url)
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const hosted='http://127.0.0.1:'+server.address().port+'/?lang=en'
const seeds=[11,1,2,4,6,9],brightness=[1,1,.6,.54,.54,.54]
const errors=[]
async function open(browser,url=hosted,track=null){
  const page=await browser.newPage({viewport:{width:960,height:600},hasTouch:true,locale:'en-US',offline:url.startsWith('file:')})
  page.setDefaultTimeout(10000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(({exclude,track})=>{
    if(!track)localStorage.setItem('kv.musicPaused','yes')
    for(const id of exclude)localStorage.setItem('kv.stars.'+id,'0')
    window.Audio=class extends Audio{constructor(){super();window.playerAudio=this}}
    const sources=new WeakMap(),draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(image,...rest){
      if(image instanceof HTMLImageElement && image.parentNode?.id==='battleArt')sources.set(this.canvas,image)
      if(this.canvas.id==='field' && rest.length===4 && rest[2]>500){
        window.seenLayer=image
        window.seenImage=sources.get(image)
      }
      return draw.call(this,image,...rest)
    }
    const clock=Date.now
    Date.now=()=>window.nextSeed??clock()
  },{track,exclude:track?soundtrack.filter(t=>t.id!==track).map(t=>t.id):[]})
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#play')
  return page
}
async function begin(p,index,again=false){
  if(!again){await p.tap('#play');await p.tap('#last')}
  await p.evaluate(seed=>{window.nextSeed=seed},seeds[index])
  await p.tap(again?'#action':'#begin')
  await p.evaluate(()=>{delete window.nextSeed})
  await p.waitForSelector('#stage[data-state=brief]')
}
async function check(p,index){
  await p.waitForFunction(i=>window.seenImage && seenImage===document.querySelectorAll('#battleArt img')[i],index)
  const result=await p.evaluate(()=>{
    const a=window.seenLayer, b=document.createElement('canvas')
    b.width=a.width;b.height=a.height
    const c=b.getContext('2d')
    const s=Math.max(b.width/seenImage.naturalWidth,b.height/seenImage.naturalHeight)
    const w=seenImage.naturalWidth*s,h=seenImage.naturalHeight*s
    c.drawImage(seenImage,(b.width-w)/2,(b.height-h)/2,w,h)
    const avg=el=>{
      const data=el.getContext('2d').getImageData(0,0,b.width,b.height).data
      let total=0
      for(let k=0;k<data.length;k+=4*7)total+=data[k]+data[k+1]+data[k+2]
      return total
    }
    return {gain:avg(a)/avg(b),size:[a.width,a.height],images:document.querySelectorAll('#battleArt img').length}
  })
  assert.equal(result.images,6)
  assert.ok(Math.abs(result.gain-brightness[index])<.012,JSON.stringify(result))
  return result.gain.toFixed(3)
}
async function play(p){await p.tap('#action');await p.waitForSelector('#stage[data-state=play]')}
async function leave(p){await p.tap('#pause');await p.tap('#back');await p.waitForSelector('#play')}
try{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch({args:engine===chromium?['--mute-audio']:[]})
    try{
      const p=await open(browser)
      const gains=[]
      for(let i=0;i<6;i++){
        await begin(p,i)
        await check(p,i)
        if(i===2)await p.setViewportSize({width:844,height:390})
        await play(p)
        if(i===2){
          await p.setViewportSize({width:390,height:844})
          await p.tap('#pause')
          await p.setViewportSize({width:960,height:600})
          await play(p)
        }
        gains.push(await check(p,i))
        await leave(p)
      }
      console.log(engine.name(),'six actual fields, brightness ratios',gains)
      await p.close()
      if(engine===webkit)continue
      // Cut short a real game to exercise the same-size results-to-brief path.
      const q=await open(browser)
      await q.route('**/match.js*',async r=>{
        const res=await r.fetch()
        const body=(await res.text()).replace('export function createMatch(', 'function initialMatch(')
        await r.fulfill({response:res,body:body+'\nexport function createMatch(...a){const m=initialMatch(...a);m.limitSeconds=.6;return m}'})
      })
      await q.reload()
      await begin(q,2);await play(q)
      await q.waitForSelector('#stats:visible')
      await begin(q,5,true);await check(q,5)
      console.log('rematch changed image without resizing')
      await q.close()
      // A late background must not steal a subsequent match. No image
      // transfer may block START, even with no WebGL fallback.
      const late=await open(browser)
      let release
      const gate=new Promise(resolve=>{release=resolve})
      await late.route('**/field-e.webp',async r=>{await gate;await r.continue()})
      await late.route('**/field-i.webp',r=>r.abort())
      await late.reload({waitUntil:'domcontentloaded'})
      await begin(late,3);await play(late)
      await leave(late)
      await begin(late,4);await play(late);await check(late,4)
      release()
      await late.waitForFunction(()=>document.querySelectorAll('#battleArt img')[3].naturalWidth)
      await check(late,4);await leave(late)
      await begin(late,5);await play(late)
      await late.waitForFunction(()=>document.querySelector('#clock').textContent!=='0:00')
      assert(await late.evaluate(()=>!window.seenImage&&window.seenLayer.width>0))
      await late.close()
      console.log('late image ignored, broken image still playable')
      const offline=pathToFileURL('dist/Krinik-O-Virus.html').href
      for(const [index,url,track] of [[3,hosted,'colony_under_glass'],[4,offline,'pathogen_protocol']]){
        const player=await open(browser,url,track)
        await begin(player,index);await play(player)
        await check(player,index)
        await player.waitForFunction(()=>window.playerAudio?.currentTime>.08&&!playerAudio.paused)
        const title=await player.locator('#trackTitle').textContent()
        assert.equal(title.toLowerCase().replaceAll(' ','_'),track)
        console.log(url===offline?'offline':'hosted','playing',title)
        await player.close()
      }
    }finally{await browser.close()}
  }
  assert.deepEqual(errors,[])
}finally{server.close()}
