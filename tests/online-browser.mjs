// Only --public uses a live room. No invite or authorisation token is logged.
import { createRequire } from 'node:module'
import { strict as assert } from 'node:assert'
import {serve} from '../tools/serve.mjs'
import worker,{exchange} from '../rooms/worker.mjs'
import {createMatch,step} from '../web/match.js'
import {applyOrder} from '../web/network.js'
import {TICKS_PER_SECOND} from '../web/objectives.js'
import {roomFixture} from './room-fixture.mjs'

const local=process.argv.includes('--local')
const padDrop=local&&process.argv.includes('--pad-drop')
let padPauses=0,pollRecovered=false
const results=local&&process.argv.includes('--results')
if(local===process.argv.includes('--public'))throw Error('Specify either --local or --public')
const boosts=process.argv.includes('--boosts')
const mode=process.argv.includes('--hunt')?'hunt':process.argv.includes('--ctf')?'ctf':process.argv.includes('--domination')?'domination':'growth'
const legacy=process.argv.includes('--legacy')
if(legacy&&(!local||boosts))throw Error('Use --legacy only with --local and no --boosts')
const server=local?await serve():null
const room=local?roomFixture():null
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const url=local?'http://127.0.0.1:'+server.address().port+'/':'https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/'
const browser=await chromium.launch()
const errors=[]
let delayLeave=false
let delayJoin=false
let oldClock=legacy
// The one-minute room may end early if only one alliance survives. Replay
// the accepted orders without browser timing to check the exact final tick.
async function expectedFinish(){
  const r=JSON.parse(room.sql.prepare('SELECT body FROM rooms').get().body)
  const {match,orders}=await exchange(room.db,{op:'poll',room:r.id,auth:r.host,cursor:0})
  const {w,h,seed,mode,players,boosts,minutes}=match
  const control=createMatch(w,h,seed,mode,true,3,3,players,boosts,minutes)
  const limit=minutes*60*TICKS_PER_SECOND
  let i=0
  while(control.winner===null&&control.ticks<limit){
    while(orders[i]?.tick<=control.ticks+1)applyOrder(control,orders[i++])
    step(control)
  }
  assert.notEqual(control.winner,null)
  const survivors=new Set(control.players.filter(p=>p.count).map(p=>p.team))
  if(survivors.size>1)assert.equal(control.ticks,limit)
  console.log('Room seed',seed,'surviving teams',survivors.size,'finish tick',control.ticks)
  return String(control.ticks)
}
try{
  const host=await browser.newPage({viewport:{width:844,height:390},locale:'ru-RU',hasTouch:true,isMobile:true})
  const guest=await browser.newPage({viewport:{width:1280,height:800},locale:'en-US'})
  for(const p of [host,guest]){
    p.setDefaultTimeout(25000)
    p.on('pageerror',err=>errors.push(err.name))
    // Same live room and replay under two different local rendering budgets.
    if(results)await p.addInitScript(rate=>localStorage.setItem('kv.fps',rate),p===host?'30':'120')
    // Observe the image drawn by each client, including a guest who rejoins.
    if(local)await p.addInitScript(()=>{
      const draw=CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage=function(image,...rest){
        if(image.parentNode?.id==='battleArt')window.roomArt=image.getAttribute('src')
        return draw.call(this,image,...rest)
      }
    })
    if(local)await p.route('**/room',async route=>{
      const req=route.request()
      if(padDrop&&p===host&&JSON.parse(req.postData()||'{}').op==='pause'&&++padPauses===1)
        return route.abort('failed')
      if(delayJoin && p===guest && JSON.parse(req.postData()||'{}').op==='join'){
        delayJoin=false
        await new Promise(resolve=>setTimeout(resolve,1500))
      }
      const late=delayLeave && p===guest && JSON.parse(req.postData()||'{}').op==='leave'
      if(late)await new Promise(resolve=>setTimeout(resolve,1500))
      const response=await worker.fetch(new Request(req.url(),{
        method:req.method(),headers:req.headers(),body:req.postData()
      }),{DB:room.db})
      const body=await response.json()
      if(padDrop&&p===host&&padPauses===1&&response.ok&&JSON.parse(req.postData()||'{}').op==='poll')
        pollRecovered=true
      if(p===guest && boosts && JSON.parse(req.postData()||'{}').op==='confirm')
        await new Promise(resolve=>setTimeout(resolve,350))
      if(legacy)delete body.supportsBoosts
      if(oldClock)delete body.supportsMinutes
      await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),json:body})
    })
  }
  await host.goto(url+'?lang=ru')
  await host.tap('#play')
  await host.tap('#'+mode)
  const minutes=['ctf','domination'].includes(mode)?undefined:boosts?10:1
  if(minutes)await host.selectOption('#minutes',String(minutes))
  else{
    assert.equal(await host.isVisible('#minutes'),false)
    await host.selectOption('#target','250')
  }
  if(boosts||legacy)await host.tap('#boosts')
  await host.selectOption('#slot2','ai')
  await host.selectOption('#slot3','ai')
  for(const slot of [2,3])await host.selectOption('#team'+slot,String(slot-1))
  await host.locator('#level2').fill('7')
  await host.locator('#temper2').fill('2')
  await host.selectOption('#slot1','guest')
  await host.route('**/room',r=>r.abort('failed'),{times:1})
  await host.tap('#invite1')
  await host.tap('#retryRoom')
  await host.waitForFunction(()=>document.querySelector('#inviteLink').value.length>30)
  const link=await host.inputValue('#inviteLink')
  assert.equal(new URL(link).origin,new URL(url).origin)
  if(local&&!legacy){
    await host.goBack()
    await host.waitForSelector('#roomPanel',{state:'hidden'})
    await host.goForward()
    await host.waitForSelector('#roomPanel')
    await host.waitForFunction(link=>document.querySelector('#inviteLink').value===link,link)
    // Load the real client with a different stamp. It must not claim
    // the invitation. Reloading the current game can still use the link.
    await guest.route('**/version.js*',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace(/[a-f0-9]{64}/,'0'.repeat(64))
      await route.fulfill({response,body})
    },{times:1})
    await guest.goto(link)
    await guest.click('#joinMatch')
    await guest.waitForFunction(()=>document.querySelector('#roomStatus').textContent.includes('Game versions differ'))
    assert.equal(await host.isEnabled('#begin'),false)
    await guest.reload()
  }else await guest.goto(link)
  if(local&&boosts){
    delayJoin=true
    // Let a newer visit arrive AND leave before an old join is processed.
    const oldRequest=guest.waitForResponse(r=>r.url().endsWith('/room')&&JSON.parse(r.request().postData()).op==='join'&&r.status()===409,{timeout:6000})
    const sent=guest.waitForRequest(r=>r.url().endsWith('/room')&&JSON.parse(r.postData()).op==='join')
    await guest.click('#joinMatch')
    await sent
    await guest.click('#roomBack')
    await guest.goto(link)
    await guest.click('#joinMatch')
    await guest.waitForFunction(()=>document.querySelector('#roomStatus').textContent.includes('Waiting'))
    await guest.click('#roomBack')
    await oldRequest
    await guest.goto(link)
  }
  await guest.click('#joinMatch')
  await host.waitForFunction(()=>document.querySelector('#invite1').textContent.includes('в игре'))
  // The host configures the match. A guest only selects a local device.
  await guest.waitForSelector('#joinBox:visible')
  assert.equal(await guest.locator('#roomPanel select:visible').count(),1)
  assert.equal(await guest.isVisible('#guestControl'),true)
  assert.equal(await guest.locator('#setup:visible,#minutes:visible,#boosts:visible,#target:visible').count(),0)
  if(local&&boosts){
    await guest.waitForTimeout(2600)
    assert.ok(await guest.isVisible('#roomPanel'),'a delayed join must not displace a newer visit')
    assert.match(await host.innerText('#invite1'),/в игре/)
  }
  if(!legacy){
    await guest.click('#roomBack')
    await host.waitForFunction(()=>!document.querySelector('#invite1').textContent.includes('в игре')&&document.querySelector('#inviteLink').value.length>30)
    const same=await host.inputValue('#inviteLink')===link
    // Same tab, only the fragment changes. Do not mask a stale UI by reloading.
    if(local)await guest.click('#author')
    await guest.goto(link)
    if(local)await guest.click('#closeAuthor')
    await guest.waitForSelector('#joinMatch:enabled')
    const available=await guest.isVisible('#joinMatch')&&await guest.isEnabled('#joinMatch')
    assert.deepEqual({same,available},{same:true,available:true})
    await guest.click('#joinMatch')
    await host.waitForFunction(()=>document.querySelector('#invite1').textContent.includes('в игре'))
    if(local&&boosts){
      delayLeave=true
      const delivered=guest.waitForResponse(r=>r.url().endsWith('/room')&&JSON.parse(r.request().postData()).op==='leave')
      await guest.click('#roomBack')
      await guest.goto(link)
      await guest.click('#joinMatch')
      await guest.waitForFunction(()=>document.querySelector('#roomStatus').textContent.includes('Waiting'))
      assert.equal((await delivered).status(),403)
      delayLeave=false
      await guest.waitForTimeout(1250)
      assert.ok(await guest.isVisible('#roomPanel'),'late leave must not cancel re-entry')
      assert.match(await host.innerText('#invite1'),/в игре/)
    }
  }
  if(local&&!legacy){
    await host.goBack()
    await host.waitForSelector('#roomPanel',{state:'hidden'})
    assert.equal(await host.getAttribute('#stage','data-state'),'setup')
  }else await host.tap('#roomBack')
  if(legacy){
    await host.tap('#begin')
    await host.waitForSelector('#netStatus:visible')
    assert.match(await host.innerText('#netStatus'),/бусты недоступны/)
    await host.tap('#boosts')
    await host.tap('#begin')
    await host.waitForFunction(()=>document.querySelector('#netStatus').textContent.includes('5:00'))
    assert.equal(await guest.isVisible('#netStatus'),false)
    assert.equal(await guest.isVisible('#setup'),false)
    assert.equal(await host.isVisible('#minutes'),true)
    oldClock=false
    await host.waitForResponse(r=>r.url().endsWith('/room')&&JSON.parse(r.request().postData()).op==='poll')
  }
  if(padDrop){
    await host.evaluate(()=>{
      window.pad={index:0,connected:true,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    })
    await host.selectOption('#control0','pad0')
  }
  const startReply=host.waitForResponse(r=>r.url().endsWith('/room')&&JSON.parse(r.request().postData()).op==='start')
  await host.tap('#begin')
  const config=(await (await startReply).json()).match
  assert.equal(config.mode,mode)
  if(!minutes)assert.equal(config.target,250)
  assert.deepEqual([config.players[2].level,config.players[2].temper,config.minutes],[7,2,minutes])
  for(const p of [host,guest]){
    await p.waitForSelector('#stage[data-state=brief]')
    if(!minutes)assert.match(await p.innerText('#winRule'),/250/)
    assert.equal(await p.isVisible('#boostRules'),false)
    assert.equal(await p.getAttribute('#hud','data-boosts'),String(boosts))
  }
  assert.equal(await host.innerText('#heading'),{growth:'Расцвет',ctf:'Захват флага',domination:'Доминирование',hunt:'Охота'}[mode])
  assert.equal(await guest.innerText('#heading'),{growth:'Bloom',ctf:'Capture the Flag',domination:'Domination',hunt:'Hunt'}[mode])
  assert.ok((await guest.innerText('#modeRules')).includes(boosts?'Boosts ✓':'Boosts ×'),
    'Guest must see the host boost setting before confirmation')
  await host.tap('#action')
  await host.waitForSelector('#readyState:not(:empty)')
  if(local&&process.argv.includes('--waiting')){
    assert.ok(await host.isVisible('#back'))
    await host.goBack()
    await host.waitForSelector('#stage[data-state=home]')
    await host.waitForFunction(()=>history.state?.kvMenu==='home')
    await guest.waitForSelector('#stage[data-state=home]')
    assert.deepEqual(errors,[])
    console.log('Host Back while waiting closed the room for both clients')
  }else{
  await guest.waitForTimeout(1450)
  for(const p of [host,guest]){
    assert.equal(await p.textContent('#clock'),(minutes??0)+':00')
    if(minutes)assert.ok((await p.textContent('#controlRule')).includes(minutes+':00'))
    assert.equal(await p.textContent('#mine'),'110')
  }
  if(local&&boosts){
    await guest.evaluate(()=>{
      const buttons=Array.from({length:16},()=>({pressed:false}))
      const pad={index:0,buttons,axes:[0,0]}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
      buttons[0].pressed=true
    })
    await guest.waitForTimeout(500)
    await guest.evaluate(()=>navigator.getGamepads()[0].buttons[0].pressed=false)
    assert.deepEqual(errors,[],'Game loop while the guest holds A during confirmation')
  }else await guest.click('#action')
  for(const p of [host,guest])await p.waitForSelector('#stage[data-state=play]')
  if(local){
    for(const p of [host,guest])await p.waitForFunction(()=>window.roomArt)
    assert.equal(await host.evaluate(()=>roomArt),await guest.evaluate(()=>roomArt))
    console.log('Both players have the same background',await host.evaluate(()=>roomArt))
  }
  await host.touchscreen.tap(420,220)
  // Read only the guest's flag commands from the host's reply. The first
  // move must already have crossed the network before the guest releases.
  const guestOrder=kind=>host.waitForResponse(async r=>{
    if(!r.url().endsWith('/room')||!r.ok())return false
    const data=await r.json()
    return data.orders?.some(o=>o.seat===1&&o.kind===kind)
  })
  const added=guestOrder('add')
  await guest.mouse.click(830,490)
  await added
  // The relay schedules kickoff 1.2 seconds after both confirmations.
  // A tick-one order is visible only once the guest simulation has advanced.
  await guest.waitForFunction(t=>document.getElementById('clock').textContent!==t,(minutes??0)+':00')
  const moved=guestOrder('move')
  await guest.mouse.down()
  await guest.mouse.move(700,470)
  await moved
  const released=guestOrder('move')
  await guest.mouse.move(660,460)
  await guest.mouse.up()
  await released
  console.log('Host received the held flag move and its final position')
  await guest.waitForFunction(time=>document.getElementById('clock').textContent===time,!minutes?'0:18':boosts?'9:48':'0:53')
  const removed=guestOrder('remove')
  await guest.mouse.click(660,460,{button:'right'})
  await removed
  console.log('Host received the guest right-click removal')
  for(const [p,slot] of [[host,'mine'],[guest,'theirs']]){
    assert.equal(await p.locator('#hud .local').count(),1)
    assert.equal(await p.locator('#hud .local b span').getAttribute('id'),slot)
    assert.equal(await p.locator('#hint,#foot').count(),0)
  }
  // A late order can rewind the client just as the room pauses. It replays
  // up to 180 ticks per frame. Compare both clients at the relay's exact tick.
  const stopped=[host,guest].map(p=>p.waitForResponse(async r=>
    r.url().endsWith('/room')&&r.ok()&&(await r.json()).paused===true))
  if(padDrop){
    await host.evaluate(()=>pad.connected=false)
    await host.waitForSelector('#reconnect:visible')
    assert.equal(await host.isEnabled('#action'),false)
    await guest.waitForSelector('#stage[data-state=pause]',{timeout:8000})
    assert.equal(padPauses,2,'one lost request and one confirmed pause')
    assert.ok(pollRecovered,'a successful poll precedes the retry')
    await host.evaluate(()=>pad.connected=true)
    await host.waitForSelector('#action:enabled')
    console.log('Both sides paused after a dropped controller pause')
  }else if(local&&boosts)await guest.goBack()
  else await host.tap('#pause')
  const snapshots=[],replies=await Promise.all(stopped)
  for(const [i,p] of [host,guest].entries()){
    const {tick}=await replies[i].json()
    assert.ok(Number.isInteger(tick)&&tick>0,'confirmed pause tick')
    await p.waitForSelector('#stage[data-state=pause]')
    await p.waitForSelector('#stats[data-check][data-tick="'+tick+'"]')
    snapshots.push(await p.locator('#stats').evaluate(el=>[el.dataset.tick,el.dataset.check]))
  }
  assert.deepEqual(snapshots[0],snapshots[1])
  if(mode==='hunt'){
    const readHunter=p=>p.evaluate(()=>document.querySelector('#hud .hunter .tallyPoints')?.id??null)
    const hunter=await readHunter(host)
    assert.equal(await readHunter(guest),hunter)
    console.log('Both clients see',hunter??'unclaimed DNA')
  }
  assert.equal(await host.textContent('#clock'),await guest.textContent('#clock'))
  console.log('Host and guest agree at tick',snapshots[0][0])
  if(local&&boosts){
    await guest.reload()
    await guest.click('#joinMatch')
    await guest.waitForSelector('#stage[data-state=pause]')
    await guest.waitForFunction(t=>document.querySelector('#stats').dataset.tick===t,snapshots[0][0])
    assert.equal(await guest.getAttribute('#stats','data-check'),snapshots[0][1])
    await guest.waitForFunction(()=>window.roomArt)
    assert.equal(await host.evaluate(()=>roomArt),await guest.evaluate(()=>roomArt))
    assert.equal(await host.textContent('#clock'),await guest.textContent('#clock'))
    console.log('Restored paused guest from seed, including both AI settings')
  }
  if(results){
    // [TESTED: 2026-12-29 · testcases/reports/2026-12-29_220.md] Move the local relay's paused clock back before the
    // first order. Both clients must rebuild their reports from the seed.
    assert.equal(minutes,1)
    room.sql.exec("UPDATE rooms SET body=json_set(body,'$.paused',json_extract(body,'$.start'))")
    for(const p of [host,guest])await p.waitForSelector('#stats[data-tick="0"]')
  }
  await (padDrop?host:guest).click('#action')
  await host.waitForSelector('#stage[data-state=play]')
  if(padDrop)await guest.waitForSelector('#stage[data-state=play]')
  if(results){
    room.sql.exec("UPDATE rooms SET body=json_set(body,'$.start',json_extract(body,'$.start')-61000)")
    const finish=await expectedFinish()
    const reports=[]
    for(const p of [host,guest]){
      await p.waitForSelector('#tab-summary')
      assert.equal(await p.isVisible('#action'),false)
      await p.click('#tab-events')
      const events=await p.locator('[data-event]').evaluateAll(nodes=>nodes.map(el=>el.dataset.event))
      assert.equal(events.at(-1),finish)
      await p.locator('[data-event]').last().click()
      assert.equal(await p.getAttribute('#plot','aria-valuenow'),finish)
      await p.click('[data-metric=count]')
      await p.setViewportSize({width:844,height:390})
      // Mounting the legend can change only the height before ResizeObserver fires.
      await p.waitForFunction(()=>{
        const graph=document.querySelector('#plot'),box=graph.querySelector('svg').viewBox.baseVal
        return box.width===graph.clientWidth&&box.height===graph.clientHeight
      })
      reports.push({events,paths:await p.locator('#plot polyline').evaluateAll(lines=>lines.map(l=>l.getAttribute('points')))})
    }
    assert.deepEqual(reports[0],reports[1])
    await guest.goBack()
    await guest.waitForSelector('#tab-summary[aria-selected=true]')
    assert.equal(await guest.evaluate(()=>history.state.kvMenu),'guestPlay')
    console.log('Rewind, complete room, same events and curves, no rematch')
  }else{
    await host.tap('#pause')
    await host.waitForSelector('#stage[data-state=pause]')
  }
  await host.tap('#back')
  await guest.waitForSelector('#stage[data-state=home]')
  assert.deepEqual(errors,[])
  console.log('Invite retry, two confirmations, game, shared pause, resume and closure passed')
  }
}finally{
  await browser.close()
  server?.close()
  room?.sql.close()
}
