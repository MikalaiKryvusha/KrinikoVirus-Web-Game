// Observe the public album at the transfer and playback boundaries.
// The control cases delay real MP3s. No game state is injected.
import {createRequire} from 'node:module'
import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {soundtrack} from '../web/soundtrack.js'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const live=process.argv.includes('--public')
const server=live?null:await serve()
const root=live?'https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/':'http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({args:['--mute-audio']})
const errors=[]
const bytes=soundtrack.map(t=>statSync('web/'+t.url).size)
async function open({hold,muted,exclude,fail,disconnected,slow,damaged,fragments,corruptTheme,stall,lateModule}={}){
  const p=await browser.newPage({viewport:{width:853,height:533},locale:'en',hasTouch:true,isMobile:true})
  p.setDefaultTimeout(stall?205000:live||slow?95000:12000)
  p.on('pageerror',err=>errors.push(err.message))
  const names=[],inFlight=new Set()
  let peak=0,release
  const gate=new Promise(resolve=>{release=resolve})
  if(lateModule)await p.route('**/soundtrack.js*',async route=>{
    await new Promise(resolve=>setTimeout(resolve,700))
    await route.continue()
  })
  if(corruptTheme){
    const mp3=readFileSync('web/'+soundtrack[0].url)
    await p.route('**/glass_slide_skirmish.mp3',async route=>{
      corruptTheme.push(route.request().headers().range??'initial')
      if(corruptTheme.length===1)return route.fulfill({contentType:'audio/mpeg',body:mp3.subarray(0,12345)})
      if(corruptTheme.length===2)return route.abort('failed')
      if(corruptTheme.length===3)return route.fulfill({status:206,contentType:'audio/mpeg',
        headers:{'Content-Range':'bytes 12345-'+(mp3.length-1)+'/'+mp3.length},body:Buffer.alloc(mp3.length-12345)})
      assert.equal(await p.isVisible('#boot'),false)
      assert.equal(await p.isVisible('#play'),true)
      assert.equal(await p.isVisible('#player'),false)
      await route.continue()
    })
  }
  if(fragments){
    const mp3=readFileSync('web/'+soundtrack[1].url)
    await p.route('**/cold_iron_maneuver.mp3',async route=>{
      fragments.push(route.request().headers().range??'initial')
      if(fragments.length===1)return route.fulfill({contentType:'audio/mpeg',body:mp3.subarray(0,12345)})
      if(fragments.length===2)return route.fulfill({status:206,contentType:'audio/mpeg',
        headers:{'Content-Range':'bytes 12345-45677/'+mp3.length},body:mp3.subarray(12345,45678)})
      if(fragments.length===3)return route.abort('failed')
      await route.continue()
    })
  }
  if(damaged){
    let attempts=0
    await p.route('**/siege_at_sector_four.mp3',async route=>{
      attempts++
      if(attempts===1)return route.fulfill({contentType:'audio/mpeg',body:Buffer.alloc(64)})
      if(attempts===2)return route.fulfill({contentType:'audio/mpeg',body:Buffer.alloc(bytes[2])})
      if(attempts===3)return route.abort('failed')
      await route.continue()
    })
  }
  if(slow){
    const cdp=await p.context().newCDPSession(p)
    await p.route('**/glass_slide_skirmish.mp3',async route=>{
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:48000,uploadThroughput:-1})
      await route.continue()
    })
  }
  p.on('request',req=>{
    if(!req.url().endsWith('.mp3'))return
    names.push(req.url().split('/').pop())
    inFlight.add(req)
    peak=Math.max(peak,inFlight.size)
  })
  for(const event of ['requestfinished','requestfailed'])p.on(event,r=>inFlight.delete(r))
  if(hold!==undefined||fail!==undefined||disconnected)await p.route('**/music/*.mp3',async route=>{
    const index=soundtrack.findIndex(t=>route.request().url().endsWith(t.url))
    if(disconnected)return route.abort('internetdisconnected')
    if(index===fail){fail=undefined;return route.abort('failed')}
    if(index===hold)await gate
    await route.continue()
  })
  await p.addInitScript(({muted,exclude})=>{
    if(muted)localStorage.setItem('kv.musicPaused','yes')
    for(const id of exclude)localStorage.setItem('kv.stars.'+id,'0')
    window.album=[]
    window.transfers=[]
    const request=window.fetch
    window.fetch=(url,options)=>{
      if(String(url).endsWith('.mp3'))transfers.push({url,priority:options.priority,menu:!!performance.getEntriesByName('menu-ready').length})
      return request(url,options)
    }
    const make=URL.createObjectURL.bind(URL)
    URL.createObjectURL=blob=>{
      const url=make(blob)
      album.push({url,bytes:blob.size,at:performance.now()})
      return url
    }
    window.Audio=class extends Audio{
      constructor(){
        super()
        window.latest=this
        this.addEventListener('playing',()=>window.played.push(this.src))
      }
    }
    window.played=[]
  },{muted,exclude:exclude?[exclude].flat():[]})
  await p.goto(root+'?lang=en',{waitUntil:'domcontentloaded'})
  if(disconnected){
    await p.waitForFunction(n=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.mp3')).length>=n,bytes.length)
    assert.equal(await p.isVisible('#boot'),false)
    assert.equal(await p.isVisible('#play'),true)
    assert.equal(await p.isVisible('#player'),false)
    assert.equal(names[0],'glass_slide_skirmish.mp3')
    disconnected=false
    await p.evaluate(()=>window.dispatchEvent(new Event('online')))
  }
  await p.waitForSelector('#play',{timeout:live?60000:5000})
  async function loaded(n){await p.waitForFunction(n=>album.length>=n,n)}
  async function playing(index){
    await p.waitForFunction(size=>!latest.paused && latest.currentTime>.05 &&
      album.find(item=>item.url===latest.src)?.bytes===size,bytes[index])
  }
  async function finish(attempts=bytes.length){
    release()
    await loaded(bytes.length)
    const data=await p.evaluate(()=>({
      ready:performance.getEntriesByName('menu-ready')[0].startTime,
      transfers,
      sizes:album.map(t=>t.bytes)
    }))
    assert.equal(data.transfers[0].url,soundtrack[0].url)
    assert.equal(data.transfers[0].menu,false)
    for(const {url,priority,menu} of data.transfers){
      const theme=url===soundtrack[0].url
      assert.equal(priority,theme?'high':'low')
      if(!theme)assert.equal(menu,true,url)
    }
    assert.deepEqual(data.sizes.sort(),[...bytes].sort())
    assert.equal(peak,1,'MP3 transfers overlapped')
    assert.equal(names.length,attempts)
    console.log('Album',data.sizes.length,'peak',peak,'requests',names.length,'menu ready at',Math.round(data.ready),'ms')
  }
  return {p,release,names,loaded,playing,finish}
}
async function battle(p){
  for(const id of ['play','time','begin','action'])await p.tap('#'+id)
  await p.waitForSelector('#stage[data-state=play]')
}
try{
  if(!live && process.argv.includes('--stall')){
    const [normal]=server.listeners('request')
    const ranges=[]
    server.removeListener('request',normal)
    server.on('request',(req,res)=>{
      if(req.url==='/'+soundtrack[0].url){
        ranges.push(req.headers.range??'initial')
        if(ranges.length===1){
          res.writeHead(200,{'Content-Type':'audio/mpeg'})
          return res.write(readFileSync('web/'+soundtrack[0].url).subarray(0,8192))
        }
      }
      normal(req,res)
    })
    const start=Date.now()
    const {p,playing,finish}=await open({stall:true})
    await playing(0)
    assert.ok(Date.now()-start>=180000)
    assert.deepEqual(ranges,['initial','bytes=8192-'])
    console.log('Three-minute stall recovered after',Date.now()-start,'ms',ranges)
    await finish(bytes.length+1)
    await p.close()
  }
  if(!live && process.argv.includes('--slow')){
    const {p,playing,names}=await open({slow:true})
    p.setDefaultTimeout(95000)
    await playing(0)
    const ms=await p.evaluate(()=>performance.getEntriesByName(new URL('music/glass_slide_skirmish.mp3',location.href).href)[0].duration)
    assert.ok(ms>60000,'Expected a real transfer longer than 60 seconds')
    assert.equal(names.filter(n=>n==='glass_slide_skirmish.mp3').length,1)
    console.log('Continuous slow download succeeded in',Math.round(ms),'ms without restarting')
    await p.close()
  }
  {
    const {p,finish,playing,names}=await open({muted:true})
    await finish()
    if(!live)assert.ok(await p.evaluate(()=>performance.measure('loader','boot-visible','menu-ready').duration<2500))
    assert.ok(await p.evaluate(()=>latest.paused))
    await p.context().setOffline(true)
    await p.tap('#settings')
    await p.tap('#musicSettings')
    for(let i=0;i<bytes.length;i++){
      await p.locator('.musicEntry > button').nth(i).tap()
      await playing(i)
    }
    assert.equal(names.length,bytes.length)
    console.log('All ten songs played with networking disabled')
    await p.close()
  }
  if(!live){
    {
      const {p,finish,playing}=await open({lateModule:true})
      await playing(0)
      await finish()
      console.log('Delayed soundtrack module still issued a single high-priority theme request')
      await p.close()
    }
    {
      const {p,names,release,playing,finish}=await open({hold:0})
      await battle(p)
      await p.waitForFunction(()=>document.querySelector('#clock').textContent==='4:59')
      assert.deepEqual(names,['glass_slide_skirmish.mp3'])
      assert.equal(await p.isVisible('#boot'),false)
      assert.equal(await p.isVisible('#player'),false)
      assert.deepEqual(await p.evaluate(()=>played),[])
      release()
      await playing(1)
      await finish()
      assert.ok(await p.evaluate(()=>!played.includes(album[0].url)))
      await p.tap('#pause')
      await p.tap('#back')
      await playing(0)
      console.log('Battle clock advanced without the menu file. Late theme waited for return home.')
      await p.close()
    }
    {
      const corruptTheme=[]
      const {p,finish,playing}=await open({corruptTheme})
      await playing(0)
      await finish(bytes.length+3)
      assert.deepEqual(corruptTheme,['initial','bytes=12345-','bytes=12345-','initial'])
      console.log('Menu remained usable through range retry and wrong digest',corruptTheme)
      await p.close()
    }
    {
      const {p,loaded,finish,playing}=await open({hold:1,exclude:soundtrack.slice(1,-1).map(t=>t.id)})
      await loaded(1)
      await battle(p)
      assert.equal(await p.isVisible('#player'),false)
      await finish()
      await p.keyboard.press('m')
      await p.evaluate(async()=>{
        const buttons=Array.from({length:16},()=>({pressed:false}))
        Object.defineProperty(navigator,'getGamepads',{value:()=>[{index:0,buttons,axes:[0,0]}]})
        for(const pressed of [true,false,true,false]){
          buttons[3].pressed=pressed
          await new Promise(requestAnimationFrame)
        }
      })
      assert.equal(await p.isVisible('#player'),false)
      await p.tap('#pause')
      await p.tap('#action')
      await p.waitForSelector('#stage[data-state=play]')
      await p.waitForTimeout(1100)
      assert.equal(await p.isVisible('#player'),false)
      assert.equal(await p.locator('#cardStars .lit').count(),0)
      // The one element keeps the position of the menu song it played last.
      assert.ok(await p.evaluate(()=>latest.paused && latest.volume===0))
      await p.tap('#pause')
      await p.tap('#back')
      await playing(0)
      console.log('All battle ratings zero: silent with no card after download, shortcuts and resume. Menu music returned.')
      await p.close()
    }
    {
      const fragments=[]
      const {p,finish,playing}=await open({fragments,muted:true})
      await finish(bytes.length+3)
      assert.deepEqual(fragments,['initial','bytes=12345-','bytes=45678-','bytes=45678-'])
      await p.tap('#settings')
      await p.tap('#musicSettings')
      await p.locator('.musicEntry > button').nth(1).tap()
      await playing(1)
      console.log('Resumed from the first missing byte',fragments)
      await p.close()
    }
    {
      const {p,finish,names}=await open({damaged:true,muted:true})
      p.setDefaultTimeout(40000)
      await finish(bytes.length+3)
      assert.equal(names.filter(n=>n==='siege_at_sector_four.mp3').length,4)
      console.log('Truncated, wrong and interrupted responses were retried until complete')
      await p.close()
    }
    {
      const {p,loaded,release,finish}=await open({hold:1,fail:1})
      await loaded(bytes.length-1)
      await p.tap('#settings')
      await p.tap('#musicSettings')
      const note=p.locator('.musicEntry > button').nth(1)
      await note.tap()
      assert.equal(await note.getAttribute('aria-pressed'),'true')
      await note.tap()
      assert.equal(await note.getAttribute('aria-pressed'),'false')
      release()
      await finish(bytes.length+1)
      await p.waitForTimeout(500)
      assert.ok(await p.evaluate(()=>latest.paused && localStorage.getItem('kv.musicPaused')==='yes'))
      console.log('Second tap cancelled a pending retry')
      await p.close()
    }
    for(const fail of [undefined,1]){
      const {p,playing,release,loaded}=await open({disconnected:true,fail,hold:fail===1?2:1})
      await loaded(1)
      await battle(p)
      assert.equal(await p.isVisible('#player'),false)
      release()
      await playing(fail===1?2:1)
      await p.waitForSelector('#player.playing:not([inert])')
      console.log('Recovered from offline startup, battle failure:',fail??'none')
      await p.close()
    }
    {
      const {p,loaded,playing,finish}=await open({hold:3,exclude:soundtrack[1].id})
      await loaded(3)
      await battle(p)
      await playing(2)
      await finish()
      await playing(2)
      console.log('The only downloaded eligible battle track kept playing')
      await p.close()
    }
    {
      const {p,loaded,release,playing,finish}=await open({hold:1})
      await loaded(1)
      await battle(p)
      await p.waitForFunction(()=>document.querySelector('#clock').textContent==='4:59')
      // Nothing eligible has arrived. The menu song has already faded away.
      assert.ok(await p.evaluate(()=>latest.paused && latest.volume===0))
      assert.equal(await p.isVisible('#player'),false)
      release()
      await playing(1)
      await finish()
      console.log('Battle started before music, first ready battle track joined it')
      await p.close()
    }
    {
      const {p,loaded,release,finish,names}=await open({hold:1,fail:3})
      await loaded(1)
      await p.tap('#settings')
      await p.tap('#musicSettings')
      const note=p.locator('.musicEntry > button').last()
      await note.tap()
      assert.equal(await p.textContent('#trackTitle'),'Cold Logic of War')
      assert.equal(await p.isVisible('#player'),false)
      await note.tap()
      release()
      await finish(bytes.length+1)
      assert.equal(names[2],'cold_logic_of_war.mp3')
      assert.equal(names.at(-1),'vector_of_conquest.mp3')
      assert.ok(await p.evaluate(()=>latest.paused))
      console.log('Priority, cancelled preview and retry after interrupted download passed')
      await p.close()
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server?.close()}
