// Compare the single-file gallery locally or through its private phone URL.
// [TESTED: 2026-12-29 · KUIPS and browser comparison, testcases/reports/2026-12-29_fields.md]
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {ids,studyDir,defaultLevel,more,soft} from './patterns.mjs'
const require=createRequire(import.meta.url)
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const root=studyDir+'/'
const url=process.argv.slice(2).find(arg=>arg.startsWith('https:'))||pathToFileURL(root+'index.html').href
const sizes=[[1280,800],[390,844],[844,390],[568,320]]
for(const engine of [chromium,webkit]){
  const browser=await engine.launch()
  const errors=[]
  try{
    const p=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true,isMobile:true})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('request',req=>{if(req.url()!==url&&!req.url().startsWith('data:'))errors.push('external request')})
    const response=await p.goto(url)
    assert.equal(response.status(),200)
    if(url.startsWith('https:'))assert((await response.body()).equals(await readFile(root+'index.html')))
    const click=selector=>p.locator(selector).first().tap({timeout:2600})
    const current=()=>p.locator('#big strong').textContent()
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height})
      await p.evaluate(()=>scrollTo(0,0))
      assert.equal(await p.locator('.tile').count(),ids.length)
      assert.equal(await p.locator('.tools input').inputValue(),String(defaultLevel))
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await p.screenshot({path:root+'/list-'+engine.name()+width+'.jpg',quality:90})
      await click('.tile')
      assert.equal(await current(),ids[0])
      assert(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=innerWidth))
      for(const [i,id] of ids.entries()){
        await p.locator('.options button').nth(i).tap({timeout:2600})
        assert.equal(await current(),id)
        const ok=await p.evaluate(async i=>{
          const field=document.querySelector('#big .texture'),scene=document.querySelector('#big .units')
          await Promise.all([field.decode(),scene.decode()])
          return field.src===document.querySelectorAll('.tile .texture')[i].src&&scene.src===document.querySelector('.tile .units').src&&field.naturalWidth===1920&&scene.naturalHeight===1200
        },i)
        assert(ok)
      }
      await p.keyboard.press('ArrowRight')
      assert.equal(await current(),ids[0])
      await p.screenshot({path:root+'/show-'+engine.name()+width+'.jpg',quality:92})
      await click('.bar .modes button:nth-child(2)')
      assert(await p.evaluate(()=>document.querySelector('#big .units').src===images.scene2))
      await click('.bar .modes button:nth-child(3)')
      assert(!await p.locator('#big .units').isVisible())
      await click('.bar .modes button:nth-child(1)')
      await click('#big')
      assert(!await p.locator('#back').isVisible())
      const box=await p.locator('#big').boundingBox()
      const {width:w,height:h}=box
      assert(Math.abs(Math.max(w,h)/Math.min(w,h)-1.6)<.01)
      assert(w>width-3 || h>height-3)
      assert(Math.abs(box.x*2+w-width)<3&&Math.abs(box.y*2+h-height)<3)
      if(width===390)await p.screenshot({path:root+'/portrait-'+engine.name()+'.jpg',quality:94})
      await p.mouse.move(width*.8,height/2)
      await p.mouse.down();await p.mouse.move(width*.2,height/2,{steps:10});await p.mouse.up()
      assert.equal(await current(),ids[1])
      await click('#big')
      await click('#back')
      assert(!await p.locator('dialog').isVisible())
      await p.locator('.tools input').fill('75')
      assert(await p.evaluate(fixedD=>getComputedStyle(document.querySelector('#new .texture')).filter==='brightness(0.75)'&&getComputedStyle(document.querySelector('#ref .texture')).filter===(fixedD?'brightness(0.6)':'none')&&getComputedStyle(document.querySelector('.units')).filter==='none',more||soft))
      await click('.tools .reset')
      console.log(engine.name(),width,height,ids.length,'backgrounds, 3 layers, full view, swipe, keyboard, light OK')
    }
    await click('.tile')
    await p.setViewportSize({width:390,height:844})
    await p.setViewportSize({width:844,height:390})
    assert.equal(await current(),ids[0])
    await p.keyboard.press('Escape')
    await p.locator('dialog').waitFor({state:'hidden',timeout:2000})
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
console.log('Verified at',new Date().toISOString())
