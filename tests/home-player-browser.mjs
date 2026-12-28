// [TESTED: 2026-12-28 · Chromium, testcases/reports/2026-12-28_160.md]
// Home card lifetime and real media events. See bugs/40_DONE_home_player.md.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {serve} from '../tools/serve.mjs'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const live=process.argv.includes('--public')
const server=live?null:await serve()
const browser=await chromium.launch({args:['--mute-audio']})
const url=live?'https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru':'http://127.0.0.1:'+server.address().port+'/?lang=ru'
async function trial(name){
  const offline=name==='offline'
  const p=await browser.newPage({viewport:{width:853,height:453},locale:'ru-RU',hasTouch:true,isMobile:true,offline})
  const errors=[]
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(e.message))
  try{
    await p.addInitScript(name=>{
      if(name==='paused')localStorage.setItem('kv.musicPaused','yes')
      let blocked=name==='blocked'
      window.events=[]
      window.Audio=class extends Audio{
        constructor(){
          super()
          window.track=this
          for(const event of ['playing','waiting','pause','error'])this.addEventListener(event,()=>{
            events.push([event,Math.round(performance.now())])
          })
        }
        play(){
          if(blocked){blocked=false;return Promise.reject(new DOMException('Denied','NotAllowedError'))}
          return super.play()
        }
      }
    },name)
    if(name==='slow')await p.route('**/glass_slide_skirmish.mp3',async route=>{
      await new Promise(resolve=>setTimeout(resolve,3800))
      await route.continue()
    },{times:1})
    await p.goto(offline?pathToFileURL('dist/Krinik-O-Virus.html').href:url,{waitUntil:'domcontentloaded'})
    await p.waitForSelector('#player[data-size=small]:not([inert])')
    assert.equal(await p.innerText('#trackTitle'),'Glass Slide Skirmish')
    const start=await p.evaluate(()=>performance.now())
    const until=t=>p.waitForFunction(([start,t])=>performance.now()-start>=t,[start,t])
    if(name!=='idle'){
      if(name==='blocked')await until(3200)
      await p.tap('#fullscreen')
      await p.waitForSelector('#fullscreen[aria-pressed=true]')
      // Fullscreen locks the host window. Only change the emulated screen.
      const cdp=await p.context().newCDPSession(p)
      await cdp.send('Emulation.setDeviceMetricsOverride',{width:853,height:533,deviceScaleFactor:1,mobile:true})
      await p.waitForFunction(()=>innerHeight===533)
    }
    if(name==='resume'){
      // Real seeks cause the same waiting and playing events as a buffer refill.
      await p.waitForFunction(()=>track.currentTime>.1)
      for(const t of [1700,3600,5200]){
        await until(t)
        await p.evaluate(()=>{track.currentTime+=.1})
      }
    }
    if(name==='tap'){
      await until(4200)
      await p.tap('#openPlayer')
      await p.waitForSelector('#player[data-size=large]')
    }
    await until(6950)
    const read=()=>p.evaluate(start=>{
      const el=document.querySelector('#player'),r=el.getBoundingClientRect()
      return {ms:Math.round(performance.now()-start),home:document.querySelector('#stage').dataset.state,
        full:!!document.fullscreenElement,inert:el.inert,visibility:getComputedStyle(el).visibility,
        right:Math.round(r.right),target:!!document.elementFromPoint(38,33)?.closest('#player'),
        time:Math.round(track.currentTime*10)/10,paused:track.paused,events}
    },start)
    const first=await read()
    if(name==='tap')await until(11200)
    if(name==='resume'||name==='idle'){
      await p.evaluate(()=>{track.currentTime+=.1})
      await p.waitForTimeout(720)
    }
    const last=await read()
    console.log(name,JSON.stringify(first),last.ms-first.ms>300?JSON.stringify(last):'')
    assert.deepEqual(errors,[])
    assert.equal(first.home,'home')
    if(name!=='idle')assert.equal(first.full,true)
    if(name==='tap')assert.equal(first.visibility,'visible','a tap must renew the interval')
    else assert.ok(first.inert && first.visibility==='hidden',name+' exceeded the idle deadline')
    assert.ok(last.inert && last.visibility==='hidden' && last.right<=0 && !last.target,name+' visible again')
    if(name==='paused')assert.equal(last.paused,true)
    else assert.ok(!last.paused && last.time>0,name+' music did not progress')
    if(name==='resume')assert.ok(last.events.filter(([type])=>type==='playing').length>=4)
  }finally{await p.close()}
}
try{
  const cases=live?['fullscreen','idle']:['fullscreen','idle','slow','blocked','resume','paused','tap','offline']
  const failures=[]
  for(let i=0;i<cases.length;i+=2){
    const pair=await Promise.allSettled(cases.slice(i,i+2).map(trial))
    for(const result of pair)if(result.status==='rejected')failures.push(result.reason)
  }
  if(failures.length)throw new AggregateError(failures,'Home player failures')
}finally{await browser.close();server?.close()}
