// Exercise both pointer buttons on a live match. The local renderer probe
// only reads the flag lists. It cannot change a command or a player.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'

const require=createRequire(import.meta.url)
const engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
try{
  for(const name of ['chromium','webkit']){
    const browser=await engines[name].launch()
    try{
      const p=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,locale:'ru-RU'})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(10000)
      await p.addInitScript(()=>{
        localStorage.setItem('kv.musicPaused','yes')
        if(!navigator.maxTouchPoints)Object.defineProperty(navigator,'maxTouchPoints',{value:1})
        if(!matchMedia('(any-pointer:fine)').matches){
          const native=window.matchMedia
          window.matchMedia=q=>q==='(any-pointer:fine)'?{matches:true}:native.call(window,q)
        }
      })
      await p.route('**/match.js*',async r=>{
        const response=await r.fetch()
        const body=(await response.text()).replace('const m={w,h,mode,limitSeconds','const m=window.observed={w,h,mode,limitSeconds')
        await r.fulfill({response,body})
      })
      await p.goto('http://127.0.0.1:'+server.address().port+'/')
      await p.click('#play')
      await p.click('#last')
      await p.selectOption('#slot1','human')
      await p.selectOption('#control0','mouse')
      await p.selectOption('#control1','touch')
      await p.click('#begin')
      await p.click('#action')
      const flags=()=>p.evaluate(()=>observed.players.map(q=>q.flags.map(f=>[Math.round(f.x),Math.round(f.y)])))
      const right=(x,y)=>p.mouse.click(x,y,{button:'right'})
      await right(440,440)
      assert.deepEqual(await flags(),[[],[]])
      await p.mouse.click(440,440)
      await p.mouse.click(800,440)
      await p.touchscreen.tap(615,300)
      await p.waitForFunction(()=>observed.players[1].flags.length===1)
      const [own,other]=await flags()
      assert.equal(own.length,2)
      await right(615,300)
      await p.mouse.click(440,440,{button:'middle'})
      assert.deepEqual(await flags(),[own,other],'other player and middle button')
      await right(440,440)
      assert.deepEqual(await flags(),[[own[1]],other],'remove only the selected flag')
      await right(440,440)
      assert.deepEqual(await flags(),[[own[1]],other],'a second click must not replant')
      await right(816,413)
      assert.deepEqual(await flags(),[[],other],'secondary click on the cloth')
      await p.mouse.click(500,400)
      await p.mouse.click(500,400)
      assert.deepEqual(await flags(),[[],other],'primary toggle preserved')
      assert.equal(await p.locator('#field').evaluate(el=>el.dispatchEvent(new MouseEvent('contextmenu',{cancelable:true}))),false)
      // Do this last. A right-click on the pause dialog can open the OS menu.
      await p.mouse.click(800,440)
      await p.click('#pause')
      await p.waitForSelector('#stage[data-state=pause]')
      await right(800,440)
      assert.deepEqual(await flags(),[[own[1]],other],'paused')
      assert.deepEqual(errors,[])
      console.log(name,'base, cloth, empty ground, other player, pause, middle button and primary toggle passed')
    }finally{await browser.close()}
  }
}finally{server.close()}
