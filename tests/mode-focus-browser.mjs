// [TESTED: 2026-12-28 · Chromium, testcases/reports/2026-12-28_160.md]
// Exercise the visible selection, including mixed input and re-entry.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=process.argv.includes('--public')?null:await serve()
const root=server?'http://127.0.0.1:'+server.address().port+'/':'https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/'
const browser=await chromium.launch()
try{
  for(const touch of [false,true]){
    const p=await browser.newPage({viewport:{width:853,height:533},locale:'ru-RU',hasTouch:touch,isMobile:touch})
    p.setDefaultTimeout(7000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(touch=>{
      if(touch)localStorage.setItem('kv.mode','kills')
      localStorage.setItem('kv.musicPaused','yes')
      const buttons=Array.from({length:16},()=>({pressed:false}))
      Object.defineProperty(navigator,'getGamepads',{value:()=>[{index:0,buttons,axes:[0,0]}]})
    },touch)
    const press=i=>p.evaluate(async i=>{
      for(const state of [true,false]){
        navigator.getGamepads()[0].buttons[i].pressed=state
        for(let n=0;n<3;n++)await new Promise(requestAnimationFrame)
      }
    },i)
    const check=async expected=>{
      await p.waitForSelector('#stage[data-state=choose]')
      await p.waitForTimeout(230)
      const marked=await p.locator('#modes button').evaluateAll(cards=>{
        const looks=cards.map(b=>getComputedStyle(b).backgroundColor)
        const base=looks.find(color=>looks.filter(x=>x===color).length>3)
        return cards.filter((b,i)=>looks[i]!==base||b.matches('[aria-pressed=true],.pad,:focus-visible')||
          getComputedStyle(b).filter!=='none').map(b=>b.id)
      })
      assert.deepEqual(marked,expected?[expected]:[])
      assert.equal(await p.locator('#choose .pad:not(:focus)').count(),0,'stale controller highlight')
    }
    await p.goto(root+'?lang=ru')
    if(touch)await p.tap('#play')
    else await p.click('#play')
    await check()
    if(touch){
      const cdp=await p.context().newCDPSession(p)
      const swipe=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x,y,id:1}]})
      const box=await p.locator('#survival').boundingBox()
      const x=box.x+box.width/2,y=box.y+box.height/2
      for(const end of ['touchEnd','touchCancel']){
        await swipe('touchStart',x,y)
        await check('survival')
        await swipe('touchMove',x-45,y-12)
        await swipe(end)
        await check()
      }
      await swipe('touchStart',x,y)
      await swipe('touchMove',x-80,y)
      await swipe('touchEnd')
      await p.waitForTimeout(140)
      await p.tap('#hunt')
      await p.waitForSelector('#stage[data-state=setup]')
      assert.equal(await p.innerText('#ruleName'),'Охота')
      await p.tap('#cancel')
      await check()
    }else{
      await p.hover('#time')
      await check('time')
      await p.hover('#survival')
      await check('survival')
      await p.mouse.move(8,400)
      await check()
      await p.click('#time')
      await p.selectOption('#minutes','7')
      await p.click('#cancel')
      await check()
      assert.equal(await p.innerText('#time small'),'7:00')
      await p.reload()
      await p.waitForSelector('#play')
      await press(0)
      await check()
      await press(13)
      await check('last')
      await press(12)
      assert.equal(await p.evaluate(()=>document.activeElement.id),'modeBack')
      await p.hover('#time')
      await check('time')
      await p.mouse.move(8,400)
      await check()
      await press(13)
      await check('last')
      await press(15)
      await check('time')
      await p.hover('#ctf')
      await check('ctf')
      await p.keyboard.press('Tab')
      await check('growth')
      await press(15)
      await check('survival')
      await press(9)
      await p.waitForSelector('#stage[data-state=setup]')
      assert.equal(await p.innerText('#ruleName'),'Выживание')
      await press(1)
      await check()
    }
    assert.deepEqual(errors,[])
    console.log(touch?'Touch, cancellation, swipe, tap and return':'Mouse, keyboard, controller, saved time and re-entry','passed')
    await p.close()
  }
}finally{await browser.close();server?.close()}
