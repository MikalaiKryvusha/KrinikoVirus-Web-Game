// Browser checks of the isolated KUIPS proposal and its private delivery.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_results_design.md]
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const url=process.argv[2]||pathToFileURL('dist/results/index.html').href
const errors=[]
for(const engine of [chromium,webkit]){
  const browser=await engine.launch()
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
    p.setDefaultTimeout(7500)
    p.on('pageerror',e=>errors.push(e.message))
    const tap=act=>p.locator('[data-act="'+act+'"]').tap()
    const values=()=>p.locator('.legend strong').allTextContents()
    const expect=async list=>assert.deepEqual(await values(),list.map(String))
    const response=await p.goto(url)
    assert.equal(response.status(),200)
    if(url.startsWith('https:'))assert((await response.body()).equals(readFileSync('dist/results/index.html')))
    const layout=async()=>{
      await p.waitForTimeout(70)
      const bad=await p.evaluate(()=>{
        const nodes=[...document.querySelectorAll('button,.group,.grid,.bar,.legend,#body,#panel,.foot,.hero,.chart,.board')]
        return nodes.filter(el=>el.clientWidth&&(el.scrollWidth>el.clientWidth+3||el.scrollHeight>el.clientHeight+3)).map(el=>el.className||el.id)
      })
      assert.deepEqual(bad,[])
      assert(!/undefined|NaN/.test(await p.locator('body').innerText()))
    }
    await layout()
    assert.deepEqual(await p.locator('.team>.value').allTextContents(),['100','48'])
    await tap('info');assert(await p.isVisible('#bubble'));await p.keyboard.press('Escape')
    await tap('view:chart');await expect([147,77,12,5]);await layout()
    await tap('group');await expect([224,17])
    await tap('metric:score');await expect([15,21])
    await tap('line:1');assert(await p.isVisible('.legend .off'))
    await tap('line:1');await tap('metric:lost')
    await expect([220+137+66-224,220-17])
    await tap('return');await tap('person:0')
    assert((await p.locator('.detailRows').innerText()).includes('720'))
    await tap('peak:0')
    assert.equal((await values())[0],'720')
    await tap('variant:B');await tap('view:events');await layout()
    await tap('event:4918')
    assert.equal(await p.locator('.graph').getAttribute('aria-valuenow'),'4918')
    await tap('variant:C');await layout()
    await p.locator('.graph').press('Home');await expect([110,110,110,110])
    await p.locator('.graph').press('End');await expect([525,211,0,0])
    for(const [width,height] of [[568,320],[390,844],[1280,800]]){
      await p.setViewportSize({width,height})
      await p.waitForTimeout(150)
      for(const lang of ['ru','en']){
        if((await p.getAttribute('html','lang'))!==lang)await tap('lang')
        for(const v of ['A','B','C']){
          await tap('variant:'+v);await layout()
          if(v!=='C'){await tap('view:chart');await layout()}
          const graph=p.locator('.graph'),r=await graph.boundingBox()
          await p.touchscreen.tap(r.x+r.width*.5,r.y+r.height*.5)
          const t=Number(await graph.getAttribute('aria-valuenow'))
          assert(t>2700&&t<3780,'touch at '+t)
          await tap('info');assert(await p.isVisible('#bubble'));await p.locator('h1').tap()
          assert(!await p.isVisible('#bubble'))
        }
      }
      console.log(engine.name(),width,height,'A B C, both languages, touch, tooltip and bounds OK')
    }
    await tap('preview:current');await p.locator('#dialog img').evaluate(img=>img.decode())
    await tap('close')
    if(url.startsWith('https:')){
      const sheet=await p.goto(new URL('sheet.html',url).href)
      assert((await sheet.body()).equals(readFileSync('dist/results/sheet.html')))
      await p.waitForTimeout(550)
      console.log('KUIPS',await p.title(),await p.locator('body').innerText().then(s=>s.slice(0,86)))
      await p.screenshot({path:'.work/kuips-results-'+engine.name()+'.jpg',quality:90})
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
