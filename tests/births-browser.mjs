// Two real boost pickups in a controlled match. No final statistics are injected.
import {createRequire} from 'node:module'
import {serve} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url),engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch()
try{
  const p=await browser.newPage({viewport:{width:853,height:533},deviceScaleFactor:3,hasTouch:true,isMobile:true,locale:'ru-RU'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    localStorage.setItem('kv.boosts','on');localStorage.setItem('kv.musicPaused','yes')
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.advance=f,1):raf(f)
  })
  await p.route('**/match.js*',async r=>{
    const response=await r.fetch()
    await r.fulfill({response,body:(await response.text()).replace('const m={w,h,mode,limitSeconds','const m=globalThis.match={w,h,mode,limitSeconds')})
  })
  await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=ru')
  for(const id of ['play','last','begin','action'])await p.tap('#'+id)
  const outcome=await p.evaluate(async()=>{
    const {step}=await import('./match.js')
    const m=window.match
    m.nextSite=m.boosts.next=Infinity
    m.random=()=>.5
    // Pick up Budding. Force one division in open water.
    const give=kind=>{const u=m.units[0];m.boosts.item={x:u.x,y:u.y,kind,until:1200};step(m)}
    give('budding')
    let draws=0
    m.random=()=>++draws===4?0:.5
    step(m)
    const after=m.players[0].born
    // A site birth on the next step counts once even with Budding active.
    draws=0
    m.sites=[{x:m.units[0].x,y:m.units[0].y,life:100}]
    m.random=()=>++draws===3?0:.5
    step(m)
    m.random=()=>.5
    m.sites=[]
    for(const u of m.units)Object.assign(u,{x:u.team?580:500,y:320,vx:0,vy:0,noiseX:0,noiseY:0})
    m.boosts.combatRandom=()=>0
    give('biobomb')
    advance(performance.now()+100)
    return [after,m.players[0].born,m.players[0].kills,m.players[1].count,m.boosts.blasts[0].victims.length]
  })
  assert.deepEqual(outcome,[1,2,110,0,110])
  await p.waitForSelector('#tab-summary')
  assert.deepEqual((await p.locator('.statHead span').allTextContents()).slice(-3),['Рождено','Убито','Потеряно'])
  const table=await p.locator('.statTeam').evaluateAll(rows=>rows.map(r=>[...r.querySelectorAll('[role=cell]')].slice(-3).map(c=>c.textContent)))
  assert.deepEqual(table,[['112','110','0'],['110','0','110']])
  if(process.argv.includes('--capture'))await p.screenshot({path:'.work/d311/births.png',scale:'css'})
  await p.tap('[data-person="1"]')
  assert.deepEqual((await p.locator('#colonyVeil dd').allTextContents()).slice(0,5),['110','0','110','110','0'])
  await p.tap('#closeColony')
  await p.tap('[data-person="0"]')
  assert.deepEqual((await p.locator('#colonyVeil dd').allTextContents()).slice(0,5),['110','112','112','0','110'])
  assert.deepEqual(errors,[])
  console.log('Initial swarm, Budding, site, BioBomb and eliminated colony',table)
}finally{await browser.close();server.close()}
