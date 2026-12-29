// Finding 3 of review 49. Listen to another song and change your mind while
// the first one still fades. It keeps playing, so the card must come back.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch({args:['--mute-audio','--autoplay-policy=no-user-gesture-required']})
const errors=[]
try{
  for(const gap of [1200,150]){
    const p=await browser.newPage({viewport:{width:1280,height:720}})
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{const Base=window.Audio;window.Audio=class extends Base{constructor(){super();window.audio=this}}})
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=en')
    await p.waitForSelector('#play')
    // Both songs must be ready, or the second click would wait for a download.
    await p.waitForFunction(()=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.mp3')&&r.responseEnd).length>=3,null,{timeout:30000})
    await p.click('#settings');await p.click('#musicSettings')
    const entry=i=>p.locator('.musicEntry').nth(i).locator('button').first()
    await p.waitForFunction(()=>!audio.paused && audio.volume>.25)
    await entry(1).click()
    await p.waitForTimeout(gap)
    await entry(0).click()
    await p.waitForFunction(()=>!audio.paused && audio.volume>.25)
    await p.waitForSelector('#player.playing:not([inert])',{timeout:4000})
    assert.equal(await p.innerText('#trackTitle'),'Glass Slide Skirmish')
    assert.deepEqual(await p.locator('.musicEntry button:first-child').evaluateAll(list=>list.slice(0,2).map(b=>b.getAttribute('aria-pressed'))),['true','false'])
    console.log('Back to the first song after',gap,'ms, the player is visible')
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
