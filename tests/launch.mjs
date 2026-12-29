import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { serve } from '../tools/serve.mjs'
import { gameBuild } from '../web/version.js'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const origin='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
try {
  const page=await browser.newPage({viewport:{width:853,height:453},deviceScaleFactor:3,hasTouch:true,locale:'en-US',isMobile:true})
  page.setDefaultTimeout(7500)
  const sounds=[]
  const modules=new Set()
  page.on('request',req=>{
    const url=new URL(req.url())
    if(/\.(js|css)$/.test(url.pathname))modules.add(url.pathname+url.search)
  })
  page.on('request',req=>{if(req.url().endsWith('.mp3')) sounds.push(req.url())})
  let resume
  const gate=new Promise(resolve=>{resume=resolve})
  await page.route('**/main.js*',async route=>{
    await gate
    await route.continue()
  })
  await page.goto(origin+'?lang=ru',{waitUntil:'commit'})
  await page.waitForSelector('#boot')
  await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length>0)
  assert.equal(await page.textContent('#bootStatus'),'Загрузка…')
  assert.equal(await page.isVisible('#play'),false)
  await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('glass_slide_skirmish.mp3')))
  assert.deepEqual(sounds,[origin+'music/glass_slide_skirmish.mp3'])
  resume()
  await page.waitForSelector('#play')
  assert.equal(await page.textContent('#play'),'Играть')
  assert.equal(await page.textContent('h1'),'Krinik-O-Virus')
  assert.equal(await page.locator('#boot').count(),0)
  // A stale module beside a new one breaks the start after an update.
  const shipped=readdirSync('web').filter(name=>/\.(js|css)$/.test(name))
  assert.deepEqual([...modules].sort(),shipped.map(name=>'/'+name+'?v='+gameBuild.version).sort())
  await page.unroute('**/main.js*')
  const padding=await page.locator('h1 span').evaluate(el=>{
    const css=getComputedStyle(el)
    return parseFloat(css.paddingInlineEnd)+parseFloat(css.letterSpacing)
  })
  assert.ok(padding>3)
  await page.route('**/paint.js*',route=>route.abort())
  await page.goto(origin+'?lang=en',{waitUntil:'commit'})
  await page.waitForSelector('#retry')
  assert.equal(await page.textContent('#bootStatus'),'Could not load the game')
  await page.unroute('**/paint.js*')
  await page.click('#retry')
  await page.waitForSelector('#play')
  assert.equal(await page.textContent('#play'),'Play')
  console.log('Loader visible without game script, intact wordmark margin, failure and retry passed')

  const offline=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,locale:'ru-RU',offline:true})
  await offline.addInitScript(()=>{
    const Original=window.Audio
    window.Audio=class extends Original{
      constructor(){super();window.testAudio=this}
    }
  })
  await offline.goto(pathToFileURL(resolve('dist/Krinik-O-Virus.html')).href)
  await offline.tap('#settings')
  await offline.tap('#musicSettings')
  await offline.waitForSelector('.musicEntry')
  assert.equal(await offline.locator('#chooseAudio').count(),0)
  assert.equal(await offline.isVisible('#uploadLink'),false)
  assert.equal(await offline.locator('.musicEntry').count(),11)
  const lengths=new Set()
  for(const entry of await offline.locator('.musicEntry').all()){
    const btn=entry.locator('button').first()
    const known=[...lengths]
    if(await btn.getAttribute('aria-pressed')!=='true')await btn.tap()
    // One element plays every song, so wait until it holds the next one.
    await offline.waitForFunction(known=>testAudio.currentTime>.1 && testAudio.duration>90 && !testAudio.paused &&
      !known.includes(testAudio.duration),known)
    assert.ok(await offline.evaluate(()=>testAudio.src.startsWith('data:audio/mpeg;base64,')))
    lengths.add(await offline.evaluate(()=>testAudio.duration))
    console.log('Offline playback',await entry.locator('span').first().textContent(),await offline.evaluate(()=>testAudio.duration))
  }
  assert.equal(lengths.size,11,'Each supplied recording has a distinct duration')
}finally{
  await browser.close()
  server.close()
}
