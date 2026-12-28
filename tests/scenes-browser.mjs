import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {soundtrack} from '../web/soundtrack.js'
import {sceneTracks} from '../web/music.js'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const browser=await chromium.launch()
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/?lang=en'
const errors=[]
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
        if(block){block=false;return Promise.reject(new DOMException('Denied','NotAllowedError'))}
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
const playing=p=>p.evaluate(()=>voices.filter(a=>!a.paused).map(a=>[a.src.split('/').pop(),a.volume]))
async function settled(p,scene){
  await p.waitForFunction(()=>voices.filter(a=>!a.paused).length===1 && voices.at(-1).volume>=.549)
  const [[file]]=await playing(p)
  assert.ok(sceneTracks(soundtrack,scene).some(t=>t.url==='music/'+file),scene+' '+file)
}
try{
  const blocked=await open(true)
  await blocked.hover('#player')
  assert.equal(await blocked.getAttribute('#player','data-size'),'small')
  await blocked.click('#openPlayer')
  await settled(blocked,'menu')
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
  await preview.close()
  for(const [seed,outcome] of [[1,'win'],[3,'lose'],[10,'tied'],[1,'result']]){
    const p=await open()
    await p.click('#play')
    await p.click('#survival')
    await p.selectOption('#minutes','1')
    if(outcome==='result')await p.selectOption('#slot0','ai')
    await p.evaluate(n=>Date.now=()=>n,seed)
    await p.click('#begin')
    await settled(p,'menu')
    await p.click('#action')
    await p.waitForFunction(()=>voices.at(-1).currentTime>.08)
    if(outcome==='win'){
      const a=await playing(p)
      await p.waitForTimeout(310)
      const b=await playing(p)
      console.log('transition',a,b)
      assert.ok(a.length===2&&b.length===2&&a[0][1]>b[0][1]&&a[1][1]<b[1][1])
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
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
