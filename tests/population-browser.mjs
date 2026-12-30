// Grow a real colony across the former limit and read the complete numbers
// on the field, at pause, after victory, in the graph and in player details.
import {createRequire} from 'node:module'
import {serve} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url),engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch()
try{
  for(const [width,height] of [[568,320],[853,533]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:3})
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
    const real=await p.evaluate(async()=>{
      const {step}=await import('./match.js')
      const m=window.match
      m.nextSite=m.boosts.next=Infinity
      for(const [id,effects] of m.boosts.effects.entries()){
        for(const kind of id?['reserve','phobia']:['reserve','budding']){
          effects[kind]={kind,owner:id,start:0,from:0,until:1200}
        }
      }
      m.random=()=>.00001
      for(let i=0;i<5;i++)step(m)
      delete m.boosts.effects[0].budding
      m.random=()=>.5
      window.t0=performance.now()+200
      advance(t0)
      return [m.players[0].count,m.history.totalBorn(m.players[0])]
    })
    assert.deepEqual(real,[3520,3520])
    assert.equal(await p.textContent('#mine'),'3520')
    assert.ok(await p.locator('#mine').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
    await p.tap('#pause')
    assert.equal(await p.locator('.statTeam[data-team="1"] .statResult').textContent(),'3520')
    await p.tap('#action')
    await p.evaluate(async()=>{
      const {step}=await import('./match.js')
      const m=window.match
      const first=m.units[0]
      for(const u of m.units)if(u.team===1)Object.assign(u,{x:first.x+95,y:first.y,vx:0,vy:0,noiseX:0,noiseY:0})
      m.boosts.item={x:first.x,y:first.y,kind:'biobomb',until:1200}
      m.boosts.combatRandom=()=>0
      step(m)
      advance(t0+500)
    })
    await p.waitForSelector('#tab-summary',{timeout:10000})
    assert.equal(await p.locator('.statTeam[data-team="1"] .statResult').textContent(),'3520')
    await p.tap('[data-person="0"]')
    const fields=await p.locator('#colonyVeil dd').allTextContents()
    assert.equal(fields[2],'3520')
    assert.ok(fields[5].startsWith('3520 '))
    await p.tap('[data-peak]')
    assert.equal(await p.locator('#legend strong').first().textContent(),'3520')
    assert.deepEqual(errors,[])
    console.log(width,'HUD, pause, final, detail and peak',fields)
    await p.close()
  }
}finally{await browser.close();server.close()}
