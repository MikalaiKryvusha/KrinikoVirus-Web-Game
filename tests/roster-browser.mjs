import { createRequire } from 'node:module'
import { strict as assert } from 'node:assert'
import { serve } from '../tools/serve.mjs'

const require=createRequire(import.meta.url)
const { chromium }=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
async function open(width,height,locale,extra={}){
  const p=await browser.newPage({viewport:{width,height},locale,...extra})
  p.on('pageerror',err=>errors.push(err))
  p.setDefaultTimeout(7500)
  return p
}
async function press(p,n,i) {
  await p.evaluate(async([n,i])=>{
    for(const pressed of [true,false]){
      window.pads[n].buttons[i].pressed=pressed
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    }
  },[n,i])
}
async function setup(p){
  await p.goto(url)
  await p.click('#play')
  await p.waitForSelector('#choose')
  assert.equal(await p.locator('#modes button').count(),5)
  assert.equal(await p.locator('#roster').isVisible(),false)
  assert.ok(await p.locator('#home').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
  await p.click('#last')
  await p.waitForSelector('#roster')
  assert.equal(await p.locator('#choose').isVisible(),false)
}
try{
  const p=await open(1280,720,'en-US')
  await p.addInitScript(()=>{
    window.pads=[0,1].map(index=>({index,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]}))
    Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads})
  })
  await setup(p)
  assert.equal(await p.inputValue('#control0'),'mouse')
  await p.selectOption('#slot1','human')
  assert.equal(await p.inputValue('#control1'),'pad0')
  await p.selectOption('#slot2','human')
  assert.equal(await p.inputValue('#control2'),'pad1')
  await p.selectOption('#slot3','human')
  assert.ok(await p.isDisabled('#begin'))
  await p.selectOption('#slot3','ai')
  await p.selectOption('#color3','5')
  assert.equal(await p.inputValue('#color3'),'5')
  console.log('Reserved colour',await p.locator('#color0 option[value="5"]').evaluate(el=>el.outerHTML))
  assert.ok(await p.locator('#color0 option[value="5"]').evaluate(el=>el.disabled))
  await p.click('#team3')
  assert.equal(await p.textContent('#team3'),'1')
  await p.click('#begin')
  await p.click('#action')
  await p.waitForSelector('#stage[data-state=play]')
  assert.equal(await p.locator('#hud .count').count(),4)
  await p.mouse.click(180,560)
  await press(p,0,0)
  await p.evaluate(()=>{window.pads[1].axes[0]=1})
  await p.waitForTimeout(300)
  await p.evaluate(()=>{window.pads[1].axes[0]=0})
  await press(p,1,0)
  await p.evaluate(()=>{window.removed=window.pads.pop()})
  await p.waitForSelector('#stage[data-state=pause]')
  assert.ok(await p.isDisabled('#action'))
  assert.match(await p.innerText('#reconnect'),/Gamepad #2/)
  await p.evaluate(()=>window.pads.push(window.removed))
  await p.waitForSelector('#action:enabled')
  await p.click('#action')
  await p.click('#pause')
  await p.click('#back')
  await p.reload()
  await p.click('#play')
  await p.click('#last')
  assert.equal(await p.inputValue('#color3'),'5')
  assert.equal(await p.inputValue('#control2'),'pad1')
  await p.close()
  console.log('Keyboard, two independent pad slots, occupied devices, reconnect and saved setup passed')

  const a=await open(568,320,'ru-RU',{hasTouch:true,isMobile:true})
  await setup(a)
  assert.equal(await a.inputValue('#control0'),'touch')
  await a.selectOption('#slot0','ai')
  await a.selectOption('#slot1','empty')
  assert.ok(await a.isDisabled('#begin'))
  await a.tap('#add1')
  for(let n=0;n<3;n++)await a.tap('#team1')
  assert.ok(await a.isDisabled('#begin'))
  await a.tap('#team1')
  await a.tap('#add2');await a.tap('#add3')
  await a.locator('#level2').fill('5')
  await a.locator('#temper3').fill('1')
  assert.equal(await a.inputValue('#level'),'3')
  assert.equal(await a.inputValue('#temper2'),'3')
  assert.ok(await a.locator('#home').evaluate(el=>el.scrollHeight===el.clientHeight&&el.scrollWidth===el.clientWidth))
  await a.tap('#begin')
  await a.tap('#action')
  assert.equal(await a.locator('#hud .count b span:visible').count(),4)
  assert.equal(await a.locator('#hud .casualties:visible').count(),4)
  assert.equal(await a.evaluate(()=>getComputedStyle(document.getElementById('pause')).webkitTapHighlightColor),'rgba(0, 0, 0, 0)')
  assert.ok(await a.locator('#hud').evaluate(el=>{
    const box=el.getBoundingClientRect()
    return Math.abs(box.left+box.width/2-innerWidth/2)<1
  }))
  await a.tap('#field')
  assert.equal(await a.locator('#hint').count(),0)
  await a.waitForTimeout(3500)
  assert.equal(await a.locator('#hint').count(),0)
  await a.tap('#pause')
  assert.equal(await a.locator('#stats .statName').count(),4)
  await a.tap('#back')
  await a.close()
  console.log('All AI, disabled invalid rosters, touch and separate skills passed')
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
