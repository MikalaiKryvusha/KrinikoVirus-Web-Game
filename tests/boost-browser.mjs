import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { serve } from '../tools/serve.mjs'
import { createMatch, step } from '../web/match.js'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
const capture=async (p,name)=>{
  if(process.argv.includes('--capture'))await p.screenshot({path:'.work/boost-'+name+'.png',animations:'disabled'})
}
try{
  for(const [width,height,locale] of [[568,320,'ru-RU'],[390,844,'en-US']]){
    const p=await browser.newPage({viewport:{width,height},locale,isMobile:true,hasTouch:true})
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(url)
    await p.tap('#help')
    await p.tap('#helpBoosts')
    const buttons=p.locator('#boostChoices button')
    assert.ok(await buttons.count()>=3)
    const descriptions=new Set()
    for(const choice of await buttons.all()){
      await choice.tap()
      assert.equal(await choice.getAttribute('aria-pressed'),'true')
      const description=await p.innerText('#boostDetail')
      assert.ok(description)
      descriptions.add(description)
      assert.ok(await p.locator('#overlay').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
    }
    assert.equal(descriptions.size,await buttons.count())
    const frames=()=>p.locator('#boostChoices canvas').evaluateAll(nodes=>nodes.map(c=>c.toDataURL()))
    const initial=await frames()
    await p.waitForTimeout(330)
    const moving=await frames()
    assert.ok(moving.every((frame,i)=>frame!==initial[i]))
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.waitForTimeout(120)
    const still=await frames()
    await p.waitForTimeout(300)
    assert.deepEqual(await frames(),still)
    await capture(p,'guide'+width)
    await p.emulateMedia({reducedMotion:'no-preference'})
    await p.tap('#helpBasics')
    assert.ok(await p.isVisible('#basics'))
    await p.tap('#action')
    const toggle=p.getByRole('switch',{name:locale==='ru-RU'?'Бусты':'Boosts'})
    for(const [mode,enabled] of [['kills',true],['growth',true],['survival',true],['time',true],['last',true],['kills',false]]){
      await p.tap('#play')
      await p.tap('#'+mode)
      if(mode==='kills'){
        assert.equal(await toggle.isChecked(),!enabled)
        await toggle.tap()
      }
      assert.equal(await toggle.isChecked(),enabled)
      assert.ok(await p.locator('#home').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
      if(enabled&&mode==='kills')await capture(p,'setup'+width)
      await p.tap('#begin')
      assert.equal(await p.isVisible('#boostRules'),false)
      assert.equal(await p.getAttribute('#hud','data-boosts'),String(enabled))
      assert.ok(await p.locator('#overlay').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
      if(enabled&&mode==='kills')await capture(p,'brief'+width)
      await p.tap('#action')
      await p.waitForSelector('#stage[data-state=play]')
      await p.tap('#pause')
      await p.tap('#back')
      await p.reload()
    }
    console.log('All modes, saved switch and disabled retry',width,height,locale)
    await p.close()
  }
  // Drive the real frame loop on a controlled clock. The browser only gets
  // the seed, a gamepad and a mouse click. No mutable game state is exposed.
  for(const [seed,kind] of [[1,'rush'],[2,'wave'],[4,'reserve']]){
    const offline=seed===4
    const p=await browser.newPage({viewport:{width:1280,height:720},locale:'ru-RU',offline})
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{
      const pad={index:0,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
      const raf=window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame=fn=>fn.name==='frame'?(window.nextFrame=fn,1):raf(fn)
      window.advance=n=>{for(let i=0;i<n;i++)window.nextFrame(window.frameTime+=100)}
    })
    await p.goto(offline?pathToFileURL('dist/Krinik-O-Virus.html').href:url)
    await p.click('#play')
    await p.click('#time')
    await p.selectOption('#slot1','human')
    await p.focus('#boosts')
    await p.keyboard.press('Space')
    assert.equal(await p.getAttribute('#boosts','aria-checked'),'true')
    await p.evaluate(seed=>{window.realTime=Date.now;Date.now=()=>seed},seed)
    await p.click('#begin')
    await p.evaluate(()=>Date.now=window.realTime)
    await p.click('#action')
    await p.evaluate(()=>{window.nextFrame(window.frameTime=0);window.advance(100)})
    const m=createMatch(1333,750,seed,'time',false,3,3,null,true)
    while(m.ticks<600)step(m)
    const item=m.boosts.item
    assert.equal(item.kind,kind)
    await capture(p,kind)
    await p.mouse.click(item.x*1280/m.w,item.y*720/m.h)
    const result=await p.evaluate(()=>{
      const badge=document.getElementById('effect0')
      for(let n=0;n<180&&badge.hidden;n++)window.advance(1)
      return [badge.hidden,badge.dataset.kind,badge.textContent]
    })
    assert.deepEqual(result,[false,kind,({rush:'6 с',wave:'1 с',reserve:'10 с'})[kind]])
    await capture(p,kind+'-active')
    await p.click('#pause')
    await p.evaluate(()=>window.advance(10))
    assert.equal(await p.textContent('#effect0'),result[2])
    await p.click('#action')
    await p.evaluate(()=>window.advance(101))
    assert.equal(await p.isVisible('#effect0'),false)
    if(seed===1){
      await p.evaluate(()=>window.advance(3000))
      await p.waitForSelector('#stage[data-state=result],#stage[data-state=tied]')
      await p.click('#action')
      assert.equal(await p.isVisible('#boostRules'),false)
      assert.equal(await p.getAttribute('#hud','data-boosts'),'true')
      assert.equal(await p.textContent('#clock'),'5:00')
      assert.equal(await p.isVisible('#effect0'),false)
    }
    console.log(kind,'flag pickup, player timer, pause, expiry',offline?'offline':'web')
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
