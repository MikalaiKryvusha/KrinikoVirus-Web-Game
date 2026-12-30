// Observe the playing bytes in both builds. A label alone cannot distinguish
// playback of the selected track from a fade out of the previous track.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {soundtrack} from '../web/soundtrack.js'
import {displayTitle} from '../web/music.js'
const require=createRequire(import.meta.url),{chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch({args:['--mute-audio']})
try{
  for(const offline of [false,true]){
    const p=await browser.newPage({offline,viewport:{width:853,height:533},isMobile:true,hasTouch:true})
    p.setDefaultTimeout(15000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{
      window.Audio=class extends Audio{constructor(){super();window.playerAudio=this}}
    })
    await p.goto(offline?pathToFileURL('dist/Krinik-O-Virus.html').href:'http://127.0.0.1:'+server.address().port+'/')
    await p.tap('#settings');await p.tap('#musicSettings')
    for(const track of soundtrack.slice(-4,-1)){
      const title=displayTitle(track)
      await p.evaluate(()=>{window.previousSong=playerAudio.src})
      await p.locator('.musicEntry').filter({hasText:title}).locator('button').first().tap()
      await p.waitForFunction(title=>document.getElementById('trackTitle').textContent===title&&
        playerAudio.src!==previousSong&&!playerAudio.paused&&playerAudio.currentTime>.25&&playerAudio.volume>.1,title)
      const digest=await p.evaluate(async()=>{
        const bytes=await (await fetch(playerAudio.src)).arrayBuffer()
        const sum=await crypto.subtle.digest('SHA-256',bytes)
        return Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('')
      })
      assert.equal(digest,track.sha256,title)
      console.log(offline?'Offline':'Website',title,'playing, bytes match')
    }
    assert.deepEqual(errors,[])
    await p.close()
  }
}finally{await browser.close();server.close()}
