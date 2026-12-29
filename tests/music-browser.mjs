import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { serve } from '../tools/serve.mjs'
import * as fixture from './music-fixture.mjs'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(0,undefined,fixture)
const origin='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch()
const errors=[]
async function open(touch){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},
    hasTouch:touch,isMobile:touch,locale:touch?'ru-RU':'en-GB'})
  page.setDefaultTimeout(7500)
  page.on('pageerror',err=>errors.push(err))
  await page.addInitScript(()=>{
    const Original=window.Audio
    window.Audio=class extends Original{
      constructor(){super();window.testAudio=this}
    }
  })
  return page
}
try{
  const p=await open(true)
  await p.goto(origin+'/game')
  await p.tap('#settings')
  await p.tap('#musicSettings')
  await p.waitForSelector('.musicEntry')
  assert.equal(await p.locator('#chooseAudio').count(),0)
  assert.equal(await p.isVisible('#uploadLink'),true)
  assert.equal(await p.locator('.musicEntry').count(),3)
  assert.equal(await p.locator('.musicEntry .musicNote').count(),3)
  assert.ok(await p.locator('#library').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
  // Half of the scale at first, and the top of it is 0.6 of the full loudness.
  assert.equal(await p.inputValue('#musicVolume'),'50')
  await p.locator('#musicVolume').fill('37')
  // The slider sets the ceiling. The element rises to it once a song plays.
  await p.locator('.musicEntry').first().locator('button').first().tap()
  await p.waitForFunction(()=>testAudio.currentTime>.1 && Math.abs(testAudio.volume-.222)<.002)
  await p.tap('#closeMusic')
  await p.tap('#done')
  await p.tap('#play')
  await p.click('#last')
  await p.tap('#begin')
  await p.tap('#action')
  await p.waitForSelector('#player.playing[data-size=small]')
  const checkNote=async()=>assert.ok(await p.locator('#discMark').evaluate(el=>{
    // Measure against the disc before the entire stage rotates on portrait screens.
    const disc=el.parentElement
    return el.querySelectorAll('svg').length===1 && el.offsetWidth>0 &&
      el.offsetLeft+el.offsetWidth/2<disc.clientWidth/2 &&
      el.offsetTop+el.offsetHeight/2>disc.clientHeight/2
  }))
  await checkNote()
  const first=await p.innerText('#trackTitle')
  await p.tap('#openPlayer')
  await p.waitForSelector('#player[data-size=large]')
  await p.waitForTimeout(300)
  const placement=await p.evaluate(()=>{
    const a=document.querySelector('#player').getBoundingClientRect()
    const b=document.querySelector('#hud').getBoundingClientRect()
    // The portrait viewport rotates the landscape stage 90 degrees.
    return [a.top<20,innerWidth-a.right<20,Math.abs(b.top+b.height/2-innerHeight/2)<1]
  })
  assert.deepEqual(placement,[true,true,true])
  await checkNote()
  assert.equal(await p.innerText('#trackTitle'),first)
  await p.tap('#vinyl')
  assert.ok(await p.evaluate(()=>testAudio.paused))
  await p.tap('#vinyl')
  await p.waitForFunction(()=>!testAudio.paused)
  const ratedIndex=fixture.examples.findIndex(item=>item.title===first)
  assert.ok(ratedIndex>=0)
  await p.tap('#cardStars button:nth-child(5)')
  assert.equal(await p.locator('#cardStars .lit').count(),5)
  const earlier=await p.evaluate(()=>testAudio.src)
  await p.tap('#skip')
  await p.waitForFunction(t=>document.querySelector('#trackTitle').textContent!==t,first)
  // The title changes at once. The same element swaps songs after the fade.
  await p.waitForFunction(src=>testAudio.src!==src,earlier)
  const second=await p.innerText('#trackTitle')
  await p.waitForFunction(()=>testAudio.readyState>=2 && Number.isFinite(testAudio.duration))
  await p.evaluate(()=>{testAudio.currentTime=testAudio.duration-.12})
  await p.waitForFunction(t=>document.querySelector('#trackTitle').textContent!==t,second)
  await p.waitForSelector('#player[data-size=small]')
  await p.waitForSelector('#player[inert]',{state:'attached'})
  await p.waitForSelector('#player',{state:'hidden'})
  assert.equal(await p.evaluate(()=>document.elementFromPoint(innerWidth-36,36).id),'field')
  await p.touchscreen.tap(390-36,36)
  assert.equal(await p.locator('#hint').count(),0)
  await p.keyboard.press('m')
  await p.waitForSelector('#player:not([inert])[data-size=small]')
  await p.waitForTimeout(500)
  await p.keyboard.press('m')
  await p.waitForSelector('#player[data-size=large]')
  await checkNote()
  await p.tap('#pause')
  await p.tap('#back')
  await p.reload()
  await p.tap('#settings')
  await p.tap('#musicSettings')
  await p.waitForSelector('.musicEntry')
  assert.equal(await p.inputValue('#musicVolume'),'37')
  assert.equal(await p.locator('.musicEntry').nth(ratedIndex).locator('.lit').count(),5)
  await p.locator('.musicEntry').nth(ratedIndex).locator('.lit').last().tap()
  assert.equal(await p.locator('.musicEntry').nth(ratedIndex).locator('.lit').count(),0)
  console.log('Rotated touch, pause, skip, auto-advance, ratings, volume, persistence and timers passed')
  for(let i=0;i<3;i++){
    const lit=p.locator('.musicEntry').nth(i).locator('.lit')
    if(await lit.count())await lit.last().tap()
  }
  await p.tap('#closeMusic')
  await p.tap('#done')
  await p.tap('#play')
  await p.click('#last')
  await p.tap('#begin')
  await p.tap('#action')
  assert.equal(await p.isVisible('#player'),false)
  await p.keyboard.press('m')
  assert.equal(await p.isVisible('#player'),false)
  assert.ok(await p.evaluate(()=>testAudio.paused))
  assert.equal(await p.locator('#cardStars .lit').count(),0)
  assert.ok(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('kv.stars.')).every(k=>localStorage[k]==='0')))
  await p.close()

  const desktop=await open(false)
  await desktop.goto(origin+'/game')
  await desktop.click('#play')
  await desktop.click('#last')
  await desktop.click('#begin')
  await desktop.click('#action')
  await desktop.waitForSelector('#player.playing')
  await desktop.hover('#openPlayer')
  await desktop.waitForTimeout(300)
  assert.equal(await desktop.getAttribute('#player','data-size'),'small')
  await desktop.click('#openPlayer')
  await desktop.waitForSelector('#player[data-size=large]')
  await desktop.mouse.move(640,400)
  await desktop.waitForSelector('#player[data-size=small]')
  await desktop.keyboard.press('m')
  await desktop.waitForSelector('#player[data-size=large]')
  const before=await desktop.textContent('#trackTitle')
  await desktop.evaluate(()=>{
    Object.defineProperty(testAudio,'error',{value:{code:2},configurable:true})
    testAudio.dispatchEvent(new Event('error'))
    delete testAudio.error
  })
  await desktop.waitForFunction(t=>document.querySelector('#trackTitle').textContent!==t,before)
  await desktop.waitForSelector('#player.playing')
  assert.equal((await desktop.locator('#player').boundingBox()).x<60,true)
  await desktop.close()

  const offline=await open(false)
  await offline.route('**/tracks',route=>route.fulfill({json:[]}))
  await offline.goto(origin+'/game')
  await offline.click('#play')
  await offline.click('#last')
  await offline.click('#begin')
  await offline.click('#action')
  await offline.waitForSelector('#player.empty')
  const files=offline.locator('#audioFiles')
  await files.setInputFiles([{name:'broken.wav',mimeType:'audio/wav',buffer:Buffer.from('x')},
    {name:'Recovered.wav',mimeType:'audio/wav',buffer:fixture.silence(4)}])
  await offline.waitForSelector('#player.playing')
  assert.equal(await offline.innerText('#trackTitle'),'Recovered')
  assert.deepEqual(errors,[])
  console.log('Desktop expansion, collapse, keyboard and bad-file recovery passed')
}finally{
  await browser.close()
  server.close()
  await once(server,'close')
}
