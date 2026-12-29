// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_rules220.md] Delayed roster transitions.
// Both browsers use the local worker and a private in-memory database.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import worker from '../rooms/worker.mjs'
import {roomFixture} from './room-fixture.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch()
const url='http://127.0.0.1:'+server.address().port+'/'
const {db,sql}=roomFixture(),errors=[]
const creating=Promise.withResolvers(),starting=Promise.withResolvers()
const operation=r=>r.url().endsWith('/room')&&JSON.parse(r.postData()).op
const pad=(p,index)=>p.evaluate(async i=>{
  for(const pressed of [true,false]){
    window.pad.buttons[i].pressed=pressed
    await new Promise(requestAnimationFrame)
  }
},index)
try{
  const host=await browser.newPage({locale:'en-US'}),guest=await browser.newPage({locale:'en-US'})
  let starts=0
  for(const p of [host,guest]){
    p.setDefaultTimeout(10000)
    p.on('pageerror',err=>errors.push(err.message))
    await p.addInitScript(()=>{
      localStorage.setItem('kv.musicPaused','yes')
      window.pad={connected:true,index:0,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]}
      window.pads=[window.pad]
      Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads})
    })
    await p.route('**/room',async route=>{
      const r=route.request()
      if(operation(r)==='create')await creating.promise
      if(operation(r)==='start'&&++starts===1)return route.fulfill({status:409,json:{},headers:{'Access-Control-Allow-Origin':'*'}})
      const res=await worker.fetch(new Request(r.url(),{method:r.method(),headers:r.headers(),body:r.postData()}),{DB:db})
      if(operation(r)==='start')await starting.promise
      await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),json:await res.json()})
    })
  }
  await host.goto(url)
  await host.click('#play')
  await host.click('#ctf')
  await host.selectOption('#slot1','guest')
  const create=host.waitForRequest(r=>operation(r)==='create')
  await host.click('#invite1')
  await create
  await pad(host,1)
  await host.waitForSelector('#roomPanel',{state:'hidden'})
  await host.selectOption('#slot1','ai')
  creating.resolve()
  await host.selectOption('#slot2','guest')
  await host.click('#invite2')
  await host.waitForFunction(()=>document.querySelector('#inviteLink').value.length>30)
  const link=await host.inputValue('#inviteLink')
  await guest.goto(link)
  await guest.waitForSelector('#joinMatch')
  // A nonstandard controller can omit the four directional buttons.
  await guest.evaluate(()=>{window.fullPadButtons=pad.buttons;pad.buttons=pad.buttons.slice(0,12)})
  await pad(guest,0)
  await pad(guest,0)
  assert.deepEqual(errors,[])
  await guest.evaluate(()=>{pad.buttons=fullPadButtons;document.activeElement.blur()})
  await pad(guest,13)
  assert.equal(await guest.evaluate(()=>document.activeElement.id),'guestControl')
  const device=await guest.inputValue('#guestControl')
  await pad(guest,15)
  assert.notEqual(await guest.inputValue('#guestControl'),device)
  await pad(guest,1)
  await guest.waitForSelector('#roomPanel',{state:'hidden'})
  await guest.goto(link)
  await guest.click('#joinMatch')
  await host.waitForSelector('#invite2:has-text("joined")')
  await host.click('#roomBack')
  const room=JSON.parse(sql.prepare('SELECT body FROM rooms').get().body)
  assert.deepEqual(Object.keys(room.seats),['2'])
  await host.click('#begin')
  await host.waitForSelector('#netStatus:visible')
  await host.waitForSelector('#begin:enabled')
  const sent=host.waitForRequest(r=>operation(r)==='start')
  // Two controllers can issue commands in the same animation frame.
  await host.evaluate(async()=>{
    const second=structuredClone(pad)
    second.index=1
    pads.push(second)
    await new Promise(requestAnimationFrame)
    document.getElementById('begin').focus()
    pad.buttons[9].pressed=second.buttons[0].pressed=true
    await new Promise(requestAnimationFrame)
    pad.buttons[9].pressed=second.buttons[0].pressed=false
  })
  await sent
  assert.equal(await host.inputValue('#target'),'100')
  await host.goBack()
  await host.waitForFunction(()=>history.state.kvMenu==='setup')
  assert.equal(await host.evaluate(()=>document.getElementById('setup').inert),true)
  await pad(host,9)
  const slot=await host.locator('#slot2').boundingBox()
  await host.mouse.click(slot.x+10,slot.y+10)
  await host.keyboard.press('Escape')
  assert.equal(await host.inputValue('#slot2'),'guest')
  starting.resolve()
  for(const p of [host,guest])await p.waitForSelector('#stage[data-state=brief]')
  assert.equal(starts,2)
  await host.click('#action')
  await guest.click('#action')
  for(const p of [host,guest])await p.waitForSelector('#stage[data-state=play]')
  assert.deepEqual(errors,[])
  console.log('Delayed invitation, replacement, controller, refusal, retry, pending Back and shared start passed')
}finally{
  creating.resolve()
  starting.resolve()
  await browser.close()
  server.close()
  sql.close()
}
