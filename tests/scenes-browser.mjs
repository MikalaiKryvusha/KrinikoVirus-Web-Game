import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {soundtrack} from '../web/soundtrack.js'
import {sceneTracks} from '../web/music.js'
import {createMatch,step} from '../web/match.js'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const browser=await chromium.launch()
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/?lang=en'
const errors=[]
// The music starts at a half of its scale, which ends at 60% of the element.
const FULL=.3
async function open(block=false,exclude=false){
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(7500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(({block,exclude})=>{
    if(exclude)localStorage.setItem('kv.stars.glass_slide_skirmish','0')
    window.voices=[]
    window.Audio=class extends Audio{
      constructor(){super();voices.push(this)}
      play(){
        if(block){block=false;window.denied=true;return Promise.reject(new DOMException('Denied','NotAllowedError'))}
        window.plays=(window.plays??0)+1
        return super.play()
      }
    }
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.frame=f,1):raf(f)
    window.runFrames=n=>{
      let t=performance.now()
      for(let i=0;i<n;i++)window.frame(t+=100)
    }
  },{block,exclude})
  await p.goto(url)
  await p.waitForSelector('#play')
  return p
}
const playing=p=>p.evaluate(()=>voices.filter(a=>!a.paused).map(a=>[a.src,a.volume]))
// Issue 19. One audio element serves the menu, settings, battle and results.
const single=async(p,where)=>assert.equal(await p.evaluate(()=>voices.length),1,'one player for the whole game, '+where)
// A blob URL no longer carries the filename. Verify the actual playing bytes.
const files=new Map(soundtrack.map(t=>[createHash('sha256').update(readFileSync('web/'+t.url)).digest('hex'),t]))
async function settled(p,scene){
  // The previous song still sounds on the same element while it fades out.
  const names=sceneTracks(soundtrack,scene)
  const digest=()=>p.evaluate(async full=>{
    const [a]=voices.filter(v=>!v.paused)
    if(!a || a.volume<full-.001 || !a.src.startsWith('blob:'))return null
    const src=a.src
    window.digests??={}
    digests[src]??=await (async()=>{
      const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch(src)).arrayBuffer()))
      return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
    })()
    return a.src===src?digests[src]:null
  },FULL)
  let hash
  for(const end=Date.now()+7500;Date.now()<end;await p.waitForTimeout(60)){
    hash=await digest()
    if(names.includes(files.get(hash)))return
  }
  assert.fail(scene+' '+files.get(hash)?.title)
}
try{
  const blocked=await open(true)
  await blocked.waitForFunction(()=>window.denied)
  assert.equal(await blocked.isVisible('#player'),false)
  await blocked.click('#fullscreen')
  await blocked.waitForSelector('#player.playing[data-size=small]:not([inert])')
  await settled(blocked,'menu')
  await single(blocked,'after a denied start')
  await blocked.close()
  const preview=await open(false,true)
  await preview.click('#settings')
  await preview.click('#musicSettings')
  await preview.locator('.musicEntry button').first().click()
  await settled(preview,'menu')
  await preview.click('#closeMusic')
  await preview.click('#done')
  await preview.waitForTimeout(1200)
  assert.deepEqual(await playing(preview),[])
  await single(preview,'preview')
  await preview.close()
  // A minute of Survival without a touch ends in every possible way. Look for
  // the maps here, so that a cleverer rival does not break this script.
  const scout=await open()
  await scout.route('**/match.js*',async route=>{
    const source=await (await route.fetch()).text(),head='export function createMatch('
    assert.ok(source.includes(head))
    await route.fulfill({contentType:'text/javascript',body:source.replace(head,'export function createMatch(...a){globalThis.setup=a;return build(...a)}\nfunction build(')})
  })
  await scout.reload()
  await scout.click('#play');await scout.click('#survival')
  await scout.selectOption('#minutes','1')
  await scout.click('#begin')
  const setup=await scout.evaluate(()=>JSON.parse(JSON.stringify(setup)))
  await scout.close()
  const maps={}
  for(let seed=1;seed<=400&&Object.keys(maps).length<3;seed++){
    const m=createMatch(...setup.map((v,i)=>i===2?seed:v??undefined))
    while(m.winner===null)step(m)
    maps[m.winner===-1?'tied':m.winner===m.players[m.human].team?'win':'lose']??=seed
  }
  console.log('Maps for each end',JSON.stringify(maps))
  for(const [seed,outcome] of [[maps.win,'win'],[maps.lose,'lose'],[maps.tied,'tied'],[9,'result']]){
    assert.ok(seed,'no map ends with '+outcome)
    const p=await open()
    await p.click('#play')
    await p.click('#survival')
    await p.selectOption('#minutes','1')
    if(outcome==='result')await p.selectOption('#slot0','ai')
    await p.evaluate(n=>Date.now=()=>n,seed)
    await p.click('#begin')
    await settled(p,'menu')
    await p.evaluate(()=>{
      window.trace=[]
      const a=voices[0],sample=()=>{trace.push([a.src,a.volume]);if(trace.length<130)setTimeout(sample,15)}
      sample()
    })
    await p.click('#action')
    await p.waitForFunction(()=>new Set(trace.map(([src])=>src)).size===2 && voices.at(-1).currentTime>.08 && trace.length>=130)
    if(outcome==='win'){
      // Out, swap at silence, then back in. The levels never jump.
      const trace=await p.evaluate(()=>window.trace)
      const swap=trace.findIndex(([src],i)=>i && src!==trace[i-1][0])
      console.log('transition',trace.length,'samples, swap at volume',trace[swap-1][1],'→',trace[swap][1])
      assert.ok(swap>5 && trace[swap][1]<=.03 && trace[swap-1][1]<=.07)
      for(let i=1;i<trace.length;i++)assert.ok(Math.abs(trace[i][1]-trace[i-1][1])<.11,'level jump '+trace[i-1]+' '+trace[i])
    }
    await settled(p,'battle')
    if(outcome==='lose'){
      const before=await p.evaluate(()=>{
        const a=voices.at(-1)
        a.currentTime=a.duration-.2
        return a.src
      })
      await p.waitForFunction(previous=>voices.at(-1).src!==previous,before)
      await settled(p,'battle')
    }
    await p.evaluate(()=>runFrames(602))
    const result=await p.getAttribute('#stage','data-state')
    console.log(seed,result,await p.textContent('#clock'))
    assert.equal(result,outcome)
    await settled(p,'results')
    await p.evaluate(()=>{window.loopProbe=voices.at(-1);window.plays=0})
    await p.waitForSelector('#player',{state:'hidden',timeout:8500})
    for(let i=0;i<2;i++){
      await p.evaluate(()=>{loopProbe.currentTime=loopProbe.duration-.45})
      await p.waitForFunction(()=>loopProbe.currentTime>.15 && loopProbe.currentTime<2 && !loopProbe.paused)
      assert.equal(await p.evaluate(full=>voices.at(-1)===loopProbe && loopProbe.volume>full-.05,FULL),true)
      assert.equal(await p.isVisible('#player'),false)
    }
    assert.equal(await p.evaluate(()=>plays),0,'a repeat never asks the browser for permission')
    console.log(outcome,'results wrapped twice without another play request')
    await p.click('#action')
    assert.equal(await p.textContent('#clock'),'1:00')
    await p.click('#action')
    if(outcome==='tied'){
      await settled(p,'battle')
      await p.keyboard.press('m')
      await p.click('#vinyl')
    }
    await p.click('#pause')
    await p.click('#back')
    if(outcome==='tied'){
      await p.waitForTimeout(1200)
      assert.deepEqual(await playing(p),[])
    }else await settled(p,'menu')
    await single(p,outcome)
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
