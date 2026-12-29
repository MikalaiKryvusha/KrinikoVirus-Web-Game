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
    const cards=p.locator('#boostChoices button')
    assert.equal(await cards.count(),9)
    const grid=p.locator('#boostChoices')
    await p.waitForTimeout(300)
    assert.ok(await grid.evaluate(el=>el.scrollHeight>el.clientHeight))
    const thumb=p.locator('#boostChoices + .scrollTrack div')
    await thumb.waitFor({state:'visible'})
    assert.ok(await thumb.evaluate(el=>el.offsetHeight>=22&&el.offsetTop===0))
    const closeBefore=await p.locator('#action').boundingBox()
    const detailBefore=await p.locator('#boostDetail').boundingBox()
    if(width===568){
      const session=await p.context().newCDPSession(p)
      const touch=(type,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:260,y}]:[]})
      const bounds=await grid.boundingBox()
      const bottom=Math.floor(bounds.y+bounds.height-6)
      await touch('touchStart',bottom)
      for(let y=bottom-8;y>bounds.y+2;y-=8)await touch('touchMove',y)
      // Stop the swipe before release. A fling consumes the next tap
      // to stop scrolling instead of switching tabs on mobile Chromium.
      await p.waitForTimeout(140)
      await touch('touchEnd')
      await session.detach()
      await p.waitForFunction(()=>document.getElementById('boostChoices').scrollTop>0)
    }
    const descriptions=new Set()
    for(const choice of await cards.all()){
      await choice.tap()
      assert.equal(await choice.getAttribute('aria-pressed'),'true')
      const description=await p.innerText('#boostDetail')
      assert.deepEqual(await p.locator('#boostDetail').boundingBox(),detailBefore)
      assert.ok(description)
      descriptions.add(description)
      assert.ok(await p.locator('#overlay').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
    }
    assert.equal(descriptions.size,await cards.count())
    assert.ok(await grid.evaluate(el=>el.scrollTop>0))
    await p.waitForFunction(()=>document.querySelector('#boostChoices + .scrollTrack div').offsetTop>0)
    assert.deepEqual(await p.locator('#action').boundingBox(),closeBefore)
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
    await p.tap('#helpBoosts')
    assert.equal(await grid.evaluate(el=>el.scrollTop),0)
    await p.tap('#action')
    const toggle=p.getByRole('switch',{name:locale==='ru-RU'?'Бусты':'Boosts'})
    for(const [mode,enabled] of [['domination',true],['ctf',true],['hunt',true],['growth',true],['survival',true],['time',true],['last',true],['domination',false]]){
      await p.tap('#play')
      await p.tap('#'+mode)
      if(mode==='domination'){
        assert.equal(await toggle.isChecked(),!enabled)
        await toggle.tap()
      }
      assert.equal(await toggle.isChecked(),enabled)
      assert.ok(await p.locator('#home').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
      if(enabled&&mode==='domination')await capture(p,'setup'+width)
      await p.tap('#begin')
      assert.equal(await p.isVisible('#boostRules'),false)
      assert.equal(await p.getAttribute('#hud','data-boosts'),String(enabled))
      assert.ok(await p.locator('#overlay').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
      if(enabled&&mode==='domination')await capture(p,'brief'+width)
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
  for(const [seed,kind] of [[1,'rush'],[40,'immunity'],[31,'wave'],[15,'reserve'],[24,'berserk'],[6,'biobomb'],[8,'fertility'],[2,'budding'],[14,'phobia']]){
    const offline=kind==='reserve'||kind==='biobomb'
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
    const id='#effect-0-'+kind
    const tick=await p.evaluate(id=>{
      let n=0
      while(n<180&&!document.querySelector(id)){window.advance(1);n++}
      return 600+6*n
    },id)
    const badge=p.locator(id)
    const ring=()=>badge.evaluate(el=>parseFloat(el.style.getPropertyValue('--remaining')))
    const box=await badge.boundingBox()
    assert.ok(box && box.x<30 && box.y+box.height>690,kind+' at bottom left')
    assert.match(await badge.locator('div').evaluate(el=>getComputedStyle(el).backgroundImage),/conic-gradient/)
    const duration=['wave','biobomb'].includes(kind)?1:20
    assert.equal(await badge.innerText(),duration+' с')
    await capture(p,kind+'-active')
    const full=await ring()
    await p.evaluate(()=>window.advance(1))
    const remaining=await ring()
    assert.ok(remaining>0 && remaining<full)
    await p.click('#pause')
    await p.evaluate(()=>window.advance(10))
    assert.equal(await ring(),remaining)
    await p.click('#action')
    if(seed===1||seed===2){
      const target=seed===1?1476:1350
      await p.evaluate(n=>window.advance(n),(target-tick-6)/6)
      await p.mouse.click(item.x*1280/m.w,item.y*720/m.h)
      const next=seed===1?[577,401]:[443,153]
      await p.mouse.click(next[0]*1280/m.w,next[1]*720/m.h)
      // The exact arrival depends on rounding pointer coordinates. Sample
      // every frame until the second pickup rather than missing a short pulse.
      const receipt=await p.evaluate(same=>{
        let before=null
        for(let i=0;i<240;i++){
          window.advance(1)
          const list=document.querySelector('#boostList'),now=parseInt(list.innerText)
          if(same?now>20:list.querySelectorAll('li').length===2)return {frames:i+1,before,now}
          before=now
        }
        return null
      },seed===1)
      console.log('Second pickup after frames',receipt)
      assert.ok(receipt)
      // A repeated pickup adds its full twenty seconds to the time left.
      if(seed===1)assert.ok(receipt.before>0 && Math.abs(receipt.now-receipt.before-20)<=1,JSON.stringify(receipt))
      assert.equal(await p.locator('#boostList li').count(),seed===1?1:2)
      if(seed===1){
        assert.equal(parseInt(await badge.innerText()),receipt.now)
        assert.ok(await ring()>.95)
      }else{
        assert.ok(await p.isVisible('#effect-0-wave'))
        assert.equal(await p.locator('#boostList ul:not(:empty)').count(),1)
        const second=await p.locator('#effect-0-wave').boundingBox()
        assert.equal(second.y,box.y)
        assert.ok(second.x>box.x && second.height<=32)
      }
      await capture(p,'stack'+seed)
    }
    await p.evaluate(n=>window.advance(n),seed===1?400:duration*10+1)
    assert.equal(await badge.isVisible(),false)
    if(seed===1){
      await p.evaluate(()=>window.advance(3000))
      await p.waitForSelector('#stage[data-state=result],#stage[data-state=tied]')
      await p.click('#action')
      assert.equal(await p.isVisible('#boostRules'),false)
      assert.equal(await p.getAttribute('#hud','data-boosts'),'true')
      assert.equal(await p.textContent('#clock'),'5:00')
      assert.equal(await p.locator('#boostList li').count(),0)
    }
    console.log(kind,'flag pickup, player timer, pause, expiry',offline?'offline':'web')
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
