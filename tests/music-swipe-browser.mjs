// [TESTED: 2026-12-28 · Chromium, testcases/reports/2026-12-28_161.md]
// Swipe the player itself and its controls on the live stage.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=process.argv.includes('--public')?null:await serve()
const root=server?'http://127.0.0.1:'+server.address().port+'/':'https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/'
const browser=await chromium.launch()
try{
  for(const rotated of [false,true]){
    const viewport=rotated?{width:390,height:844}:{width:853,height:533}
    const p=await browser.newPage({viewport,isMobile:true,hasTouch:true,locale:'ru-RU'})
    const errors=[]
    p.setDefaultTimeout(12000)
    p.on('pageerror',err=>errors.push(err.message))
    await p.addInitScript(()=>{
      window.Audio=class extends Audio{constructor(){super();window.recording=this}}
      window.fieldTouches=0
      document.addEventListener('pointerdown',e=>{if(e.target.id==='field')window.fieldTouches++})
    })
    const cdp=await p.context().newCDPSession(p)
    const card=p.locator('#player')
    async function swipe(selector,dx,dy=0,cancel=false){
      await p.waitForTimeout(540)
      const box=await p.locator(selector).boundingBox()
      assert.ok(box,selector)
      const send=(type,k)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:k===undefined?[]:[{
        x:box.x+box.width/2+(rotated?-dy:dx)*k,y:box.y+box.height/2+(rotated?dx:dy)*k,id:1
      }]})
      await send('touchStart',0)
      for(let n=1;n<=5;n++)await send('touchMove',n/5)
      await send(cancel?'touchCancel':'touchEnd')
    }
    async function dismiss(selector){
      const before=await p.evaluate(()=>[recording.src,recording.currentTime,localStorage.getItem('kv.musicPaused')])
      await swipe(selector,-38)
      await card.waitFor({state:'hidden',timeout:1450})
      const after=await p.evaluate(()=>[recording.src,recording.currentTime,localStorage.getItem('kv.musicPaused')])
      assert.ok(before[0]===after[0] && after[1]>before[1] && before[2]===after[2],selector)
      assert.equal(await p.locator('#cardStars .lit').count(),3)
      assert.equal(await p.evaluate(()=>window.fieldTouches),0)
    }
    await p.goto(root+'?lang=ru')
    await p.tap('#fullscreen')
    await p.waitForSelector('#player.playing[data-size=small]:not([inert])')
    if(!rotated && !process.argv.includes('--public')){
      // Start on a star, rebuffer mid-swipe and release outside.
      await p.tap('#openPlayer')
      await p.waitForTimeout(300)
      const box=await p.locator('#cardStars button:nth-child(4)').boundingBox()
      const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{
        x:box.x+box.width/2+x,y:box.y+box.height/2+y,id:1
      }]})
      await finger('touchStart',0,0)
      await finger('touchMove',-10,0)
      await p.evaluate(()=>new Promise(resolve=>{
        recording.addEventListener('playing',()=>resolve(),{once:true})
        recording.currentTime+=.2
      }))
      await finger('touchMove',-130,65)
      await finger('touchEnd')
      await card.waitFor({state:'hidden',timeout:1450})
      await p.evaluate(()=>{recording.currentTime+=.2})
      await p.waitForTimeout(600)
      assert.equal(await card.isVisible(),false)
      assert.equal(await p.locator('#cardStars .lit').count(),3)
      // Recall and dismiss a pending battle track before its first byte.
      for(const change of [null,'#skip','#cardStars button:nth-child(3)']){
        let release
        const hold=new Promise(resolve=>{release=resolve})
        await p.route('**/cold_iron_maneuver.mp3',async route=>{
          await hold
          await route.continue()
        },{times:1})
        await p.reload()
        for(const id of ['play','time','begin','action'])await p.tap('#'+id)
        assert.equal(await card.isVisible(),false)
        await p.keyboard.press('m')
        await card.waitFor()
        assert.equal(await p.innerText('#trackTitle'),'Cold Iron Maneuver')
        if(change){
          await p.tap('#openPlayer')
          await p.tap(change)
        }
        await swipe(change?'#skip':'#openPlayer',-38)
        await card.waitFor({state:'hidden',timeout:1450})
        release()
        await p.waitForFunction(()=>window.recording?.currentTime>.5)
        assert.equal(await card.isVisible(),false,'download undid a swipe after '+change)
      }
      // The final case deliberately excluded the song used by the preview.
      assert.equal(await p.evaluate(()=>localStorage.getItem('kv.stars.cold_iron_maneuver')),'0')
      await p.evaluate(()=>localStorage.removeItem('kv.stars.cold_iron_maneuver'))
      await p.reload()
      // A browser may wait for a touch before it lets a fresh page sound.
      await p.waitForSelector('#play')
      await p.touchscreen.tap(422,8)
      await p.waitForSelector('#player[data-size=small]:not([inert])')
    }
    await p.waitForFunction(()=>window.recording?.currentTime>.08)
    await dismiss('#openPlayer')
    await p.tap('#settings')
    await p.tap('#musicSettings')
    await p.locator('.musicEntry > button').nth(1).tap()
    await p.waitForSelector('#player.playing:not([inert])')
    await swipe('#openPlayer',0,36)
    assert.ok(await card.isVisible())
    await swipe('#openPlayer',-38,0,true)
    assert.ok(await card.isVisible())
    await p.tap('#openPlayer')
    await p.waitForSelector('#player[data-size=large]')
    await dismiss('#skip')
    await p.tap('#closeMusic')
    await p.tap('#done')
    for(const id of ['play','time','begin','action'])await p.tap('#'+id)
    await p.waitForSelector('#player.playing:not([inert])')
    await p.tap('#openPlayer')
    await dismiss('#vinyl')
    await p.keyboard.press('m')
    await p.tap('#openPlayer')
    await dismiss('#cardStars button:nth-child(4)')
    await p.keyboard.press('m')
    await p.tap('#openPlayer')
    await p.tap('#vinyl')
    await p.waitForFunction(()=>recording.paused)
    assert.deepEqual(errors,[])
    console.log(viewport,'home, preview and battle swipes passed. Playback, rating and field unaffected.')
    await p.close()
  }
}finally{await browser.close();server?.close()}
