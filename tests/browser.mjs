import { createRequire } from 'node:module'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
import { serve } from '../tools/serve.mjs'

const require=createRequire(import.meta.url)
const { chromium }=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
async function open(width,height,locale,extra={}) {
  const page=await browser.newPage({viewport:{width,height},locale,...extra})
  page.on('pageerror',err=>errors.push(err))
  page.setDefaultTimeout(7500)
  return page
}
async function pole(page,x,y,expected=true) {
  await page.waitForTimeout(140)
  const result=await page.locator('#field').evaluate((el,[x,y])=>{
    const dpr=el.width/el.clientWidth
    const px=el.getContext('2d').getImageData(Math.round(x*dpr)-3,Math.round(y*dpr)-14,7,14).data
    let white=0
    for(let i=0;i<px.length;i+=4) if(px[i]>185 && px[i+1]>215 && px[i+2]>210)white++
    return white
  },[x,y])
  assert.equal(result>5,expected,'pole at '+[x,y]+' bright pixels '+result)
}
async function state(p,name) {await p.waitForSelector('#stage[data-state="'+name+'"]')}
async function play(p) {
  await p.click('#play')
  await p.click('#last')
  await p.click('#begin')
  await p.click('#action')
  await state(p,'play')
}
try {
  assert.equal((await fetch(url+'GOAL.md')).status,404)
  const p=await open(1280,800,'ru-RU')
  await p.goto(url)
  await state(p,'home')
  assert.equal(await p.textContent('#play'),'Играть')
  assert.equal(await p.getAttribute('#fullscreen','aria-label'),'На весь экран')
  await p.click('#fullscreen')
  await p.waitForFunction(()=>!!document.fullscreenElement)
  await p.waitForSelector('#fullscreen[aria-pressed=true]')
  await p.evaluate(()=>document.exitFullscreen())
  await p.waitForSelector('#fullscreen[aria-pressed=false]')
  await p.click('#settings')
  await p.click('#lang')
  await p.click('#sound')
  await p.click('#done')
  await p.click('#help')
  await state(p,'help')
  await p.click('#action')
  await p.click('#play')
  await p.click('#time')
  await p.focus('#level')
  await p.keyboard.press('End')
  await p.focus('#temper')
  await p.keyboard.press('Home')
  await p.reload()
  await state(p,'home')
  assert.equal(await p.textContent('#play'),'Play')
  await p.click('#settings')
  assert.equal(await p.getAttribute('#sound','aria-pressed'),'false')
  await p.click('#sound')
  await p.click('#done')
  await p.click('#play')
  await p.click('#time')
  assert.equal(await p.inputValue('#temper'),'1')
  assert.equal(await p.inputValue('#level'),'5')
  assert.equal(await p.getAttribute('#time','aria-pressed'),'true')
  await p.click('#begin')
  await p.click('#action')
  await state(p,'play')
  assert.deepEqual(await p.locator('#field').boundingBox(),{x:0,y:0,width:1280,height:800})
  for(const [x,y] of [[640,24],[8,780],[12,14],[1278,797],[270,630],[300,100],[980,45],[750,150],[540,220],[200,300]]) await p.mouse.click(x,y)
  assert.equal(await p.locator('#flags,#flagCount').count(),0)
  assert.equal(await p.locator('#hint').count(),0)
  await p.click('#fullscreen')
  await p.waitForSelector('#fullscreen[aria-pressed=true]')
  assert.equal(await p.getAttribute('#fullscreen','aria-label'),'Exit fullscreen')
  await p.click('#fullscreen')
  await p.waitForSelector('#fullscreen[aria-pressed=false]')
  await state(p,'play')
  await p.mouse.click(650,430)
  await pole(p,650,430,false)
  await p.mouse.click(640,24)
  await pole(p,640,24,false)
  await p.mouse.click(650,430)
  await p.click('#pause')
  await state(p,'pause')
  assert.equal(await p.locator('#flags').count(),0)
  const clock=await p.textContent('#clock')
  await p.waitForTimeout(1100)
  assert.equal(await p.textContent('#clock'),clock)
  await p.click('#action')
  const stats=await p.evaluate(async()=>{
    const frames=[]
    let last=performance.now()
    for(let i=0;i<120;i++){
      const now=await new Promise(requestAnimationFrame)
      if(i)frames.push(now-last)
      last=now
    }
    frames.sort((a,b)=>a-b)
    return {median:frames[59],p95:frames[113],elapsed:frames.reduce((x,y)=>x+y)}
  })
  console.log('Desktop frame intervals, ms',stats)
  await p.click('#pause')
  await p.click('#back')
  await state(p,'home')
  await p.close()

  const mobile=await open(390,844,'ru-RU',{hasTouch:true,isMobile:true})
  await mobile.goto(url)
  await state(mobile,'home')
  assert.deepEqual(await mobile.locator('#stage').evaluate(x=>[x.clientWidth,x.clientHeight]),[844,390])
  await mobile.tap('#fullscreen')
  await mobile.waitForSelector('#fullscreen[aria-pressed=true]')
  await mobile.tap('#play')
  await mobile.click('#last')
  await mobile.tap('#begin')
  await mobile.tap('#action')
  await mobile.touchscreen.tap(60,200)
  await pole(mobile,200,330)
  assert.equal(await mobile.locator('#hint').count(),0)
  await mobile.tap('#fullscreen')
  await mobile.waitForSelector('#fullscreen[aria-pressed=false]')
  await mobile.setViewportSize({width:844,height:390})
  await mobile.waitForTimeout(300)
  await mobile.touchscreen.tap(214,314)
  await pole(mobile,200,330,false)
  const touch=await mobile.context().newCDPSession(mobile)
  const finger=(type,x,y)=>touch.send('Input.dispatchTouchEvent',{
    type,touchPoints:x===undefined?[]:[{x,y,id:1}]
  })
  await mobile.touchscreen.tap(270,210)
  await mobile.touchscreen.tap(236,210)
  await pole(mobile,270,210,false)
  await mobile.touchscreen.tap(270,210)
  await mobile.touchscreen.tap(324,210)
  await mobile.touchscreen.tap(302,210)
  await pole(mobile,270,210)
  await pole(mobile,324,210,false)
  await finger('touchStart',270,210)
  await mobile.waitForTimeout(425)
  await finger('touchMove',530,280)
  await pole(mobile,270,210)
  await finger('touchCancel')
  await pole(mobile,270,210)
  await pole(mobile,530,280,false)
  await finger('touchStart',265,200)
  await mobile.waitForTimeout(425)
  await finger('touchMove',530,280)
  await pole(mobile,270,210)
  await finger('touchEnd')
  await pole(mobile,530,280)
  await pole(mobile,270,210,false)
  await mobile.touchscreen.tap(530,280)
  await pole(mobile,530,280,false)
  console.log('Touch radius, nearest, drag, cancellation and release passed')
  await mobile.touchscreen.tap(422,20)
  await pole(mobile,422,20)
  await mobile.tap('#pause')
  await state(mobile,'pause')
  await mobile.tap('#back')
  await mobile.close()
  console.log('Touch and rotation, counters, pause and retry passed')

  const pad=await open(1024,640,'en-US')
  await pad.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled')}})
    const buttons=Array.from({length:16},()=>({pressed:false}))
    window.pad={buttons,axes:[0,0]}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]})
  })
  await pad.goto(url)
  await state(pad,'home')
  const press=async i=>pad.evaluate(async i=>{
    for(const pressed of [true,false]){
      window.pad.buttons[i].pressed=pressed
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    }
  },i)
  await press(0); await state(pad,'choose')
  await press(0); await state(pad,'setup')
  await press(0); await state(pad,'brief')
  await press(0); await state(pad,'play')
  await press(0)
  await pole(pad,512,320)
  await press(0)
  await pad.evaluate(()=>{window.pad.axes[0]=1})
  await pad.waitForTimeout(300)
  await pad.evaluate(()=>{window.pad.axes[0]=0})
  await pole(pad,512,320,false)
  await press(9);await state(pad,'pause')
  await press(13);await press(0);await state(pad,'home')
  await pad.click('#settings');await pad.click('#lang')
  assert.equal(await pad.textContent('#locale'),'Русский')
  await pad.close()
  const restricted=await open(960,540,'en-US')
  await restricted.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>{throw new DOMException('Denied','SecurityError')}}))
  await restricted.goto(url)
  await restricted.evaluate(()=>{
    document.documentElement.requestFullscreen=()=>Promise.reject(new Error('Denied'))
  })
  await restricted.click('#fullscreen')
  await restricted.waitForSelector('#screenMessage')
  assert.equal(await restricted.getAttribute('#fullscreen','aria-pressed'),'false')
  await restricted.evaluate(()=>delete document.documentElement.requestFullscreen)
  await restricted.click('#fullscreen')
  await restricted.waitForSelector('#fullscreen[aria-pressed=true]')
  await restricted.click('#fullscreen')
  await restricted.waitForSelector('#fullscreen[aria-pressed=false]')
  await play(restricted)
  await restricted.waitForFunction(()=>document.querySelector('#clock').textContent!=='0:00')
  await restricted.mouse.click(958,1)
  await pole(restricted,958,86)
  await restricted.mouse.click(944,68)
  await state(restricted,'play')
  await pole(restricted,958,86,false)
  await restricted.close()
  console.log('Gamepad adapter with simulated input and storage denial passed')

  const offline=await open(844,390,'en-US')
  await offline.goto(pathToFileURL(resolve('dist/Krinik-O-Virus.html')).href)
  await state(offline,'home')
  await play(offline)
  await offline.click('#field')
  await pole(offline,422,195)
  const wave=await offline.evaluate(async()=>{
    const ctx=document.querySelector('#field').getContext('2d')
    const samples=[]
    for(let i=0;i<5;i++){
      const data=ctx.getImageData(428,169,12,22).data
      samples.push(data.reduce((s,n)=>s+n,0))
      await new Promise(resolve=>setTimeout(resolve,250))
    }
    return new Set(samples).size
  })
  assert.ok(wave>1)
  await offline.close()
  assert.deepEqual(errors,[])
  console.log('Offline launch passed',browser.version())
} finally {
  await browser.close()
  server.close()
  await once(server,'close')
}
