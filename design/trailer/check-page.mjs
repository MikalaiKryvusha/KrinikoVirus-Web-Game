// Run against the private gallery URL supplied as the sole argument.
// [TESTED: 2026-12-29 · private downloads in testcases/reports/2026-12-29_210.md]
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const url=process.argv[2]
const root='dist/instagram/2.1.0/'
const browser=await chromium.launch({channel:'msedge',args:['--mute-audio']})
try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ru-RU',acceptDownloads:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(25000)
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}}))
  const response=await p.goto(url)
  assert.equal(response.status(),200)
  assert((await response.body()).equals(readFileSync(root+'index.html')))
  for(const lang of ['ru','en']){
    if(lang==='en')await p.tap('#en')
    await p.waitForFunction(()=>document.querySelector('video').readyState>=1)
    await p.screenshot({path:'.work/promo210/page-'+lang+'.png',fullPage:true})
    const meta=await p.evaluate(()=>{const v=document.querySelector('video');return [v.videoWidth,v.videoHeight,v.duration,document.body.scrollWidth]})
    assert.deepEqual(meta,[1080,1920,60,390])
    await p.locator('video').evaluate(async v=>{v.muted=true;await v.play()})
    await p.waitForFunction(()=>document.querySelector('video').currentTime>.25)
    await p.locator('video').evaluate(v=>{v.currentTime=55})
    await p.waitForFunction(()=>{const v=document.querySelector('video');return v.currentTime>55.25&&!v.seeking})
    await p.locator('video').evaluate(v=>v.pause())
    for(const what of ['caption','link']){
      await p.tap('[data-copy='+what+']')
      assert.equal(await p.evaluate(()=>window.copied),what==='caption'?readFileSync(root+'krinik-o-virus-'+lang+'.txt','utf8').trim():'https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game')
    }
    for(const ext of lang==='ru'?['jpg','mp4','txt','pack']:['jpg','mp4','txt']){
      const [d]=await Promise.all([p.waitForEvent('download'),p.tap('#'+ext)])
      const name=ext==='pack'?'Krinik-O-Virus-2.1.0-RU-EN.zip':'krinik-o-virus-'+lang+'.'+ext
      assert.equal(d.suggestedFilename(),name)
      assert.ok(readFileSync(await d.path()).equals(readFileSync(root+name)))
      console.log('Verified',name)
    }
    console.log(lang,'links, caption, playback, seek and dimensions',meta)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
