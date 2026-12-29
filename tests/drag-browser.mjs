// Compare identical seeded matches while the mouse is still down. The local
// renderer probe only reads the simulation. No match state is injected.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const browser=await chromium.launch()
async function trial(kind){
  const p=await browser.newPage({viewport:{width:960,height:540}})
  p.setDefaultTimeout(5000)
  await p.addInitScript(kind=>{
    localStorage.setItem('kv.musicPaused','yes')
    if(kind==='pause')localStorage.setItem('kv.fps','30')
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.nextFrame=f,1):raf(f)
  },kind)
  await p.route('**/paint.js*',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace(/export function paint\([^)]*\) \{/,s=>s+'window.observed=m;')
      .replace('trackBanners(flags,m.w)','trackBanners(flags,m.w);window.drawn=flags.map(f=>[f.owner,f.x,f.held])')
    await route.fulfill({response,body})
  })
  await p.goto('http://127.0.0.1:'+server.address().port+'/')
  for(const name of ['play','last'])await p.click('#'+name)
  await p.evaluate(()=>{Date.now=()=>101})
  await p.click('#begin')
  await p.click('#action')
  const x=kind==='planted'?780:170
  await p.mouse.click(x,310)
  if(kind==='pause'){
    // Pause before a second paint. The frozen flag must be back at its
    // origin and no longer raised, even if a drag was in progress.
    await p.evaluate(()=>nextFrame(performance.now()+20))
    const original=await p.evaluate(()=>observed.players[0].flags[0].x)
    await p.mouse.down()
    await p.mouse.move(780,310)
    assert.ok(await p.evaluate(()=>observed.players[0].flags[0].x)>original)
    await p.keyboard.press('Space')
    await p.waitForSelector('#stage[data-state=pause]')
    assert.equal(await p.evaluate(()=>observed.players[0].flags[0].x),original)
    assert.deepEqual(await p.evaluate(()=>drawn.filter(([owner])=>owner===0)),[[0,original,false]])
    await p.mouse.up()
    await p.close()
    return
  }
  if(kind==='drag'){
    await p.mouse.down()
    await p.mouse.move(780,310)
  }
  const result=await p.evaluate(()=>{
    let t=performance.now()+200
    for(let i=0;i<20;i++)window.nextFrame(t+=100)
    const {players,units,ticks}=window.observed
    const own=units.filter(u=>u.team===0)
    return {ticks,flags:players[0].flags,positions:own.map(u=>[u.x,u.y])}
  })
  console.log(kind,result.ticks,result.flags,'mean x',result.positions.reduce((a,[x])=>a+x,0)/result.positions.length)
  if(kind==='drag')await p.mouse.up()
  await p.close()
  return result
}
try{
  const drag=await trial('drag'),planted=await trial('planted'),control=await trial('control')
  assert.equal(drag.flags.length,1)
  assert.deepEqual(drag.flags,planted.flags)
  assert.deepEqual(drag,planted)
  assert.notDeepEqual(drag.positions,control.positions)
  await trial('pause')
}finally{await browser.close();server.close()}
