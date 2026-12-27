// Explicit, live smoke test. No invite or authorisation token is logged.
import { createRequire } from 'node:module'
import { strict as assert } from 'node:assert'

if(!process.argv.includes('--public'))throw Error('Use --public to run one live four-seat match')
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const url='https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/'
const browser=await chromium.launch()
const errors=[]
try{
  const host=await browser.newPage({viewport:{width:844,height:390},locale:'ru-RU',hasTouch:true,isMobile:true})
  const guest=await browser.newPage({viewport:{width:1280,height:800},locale:'en-US'})
  for(const p of [host,guest]){
    p.setDefaultTimeout(25000)
    p.on('pageerror',err=>errors.push(err.name))
  }
  await host.goto(url+'?lang=ru')
  await host.tap('#play')
  await host.tap('#growth')
  await host.tap('#add2')
  await host.tap('#add3')
  for(const slot of [2,3]){
    await host.tap('#team'+slot)
    await host.tap('#team'+slot)
  }
  await host.selectOption('#slot1','guest')
  await host.route('**/room',r=>r.abort('failed'),{times:1})
  await host.tap('#invite1')
  await host.tap('#retryRoom')
  await host.waitForFunction(()=>document.querySelector('#inviteLink').value.length>30)
  const link=await host.inputValue('#inviteLink')
  assert.equal(new URL(link).origin,new URL(url).origin)
  await guest.goto(link)
  await guest.click('#joinMatch')
  await host.waitForFunction(()=>document.querySelector('#invite1').textContent.includes('в игре'))
  await host.tap('#roomBack')
  await host.tap('#begin')
  for(const p of [host,guest])await p.waitForSelector('#stage[data-state=brief]')
  assert.equal(await host.innerText('#heading'),'Расцвет')
  assert.equal(await guest.innerText('#heading'),'Bloom')
  await host.tap('#action')
  await host.waitForSelector('#readyState:not(:empty)')
  await guest.waitForTimeout(1450)
  for(const p of [host,guest]){
    assert.equal(await p.textContent('#clock'),'2:00')
    assert.equal(await p.textContent('#mine'),'110')
  }
  await guest.click('#action')
  for(const p of [host,guest])await p.waitForSelector('#stage[data-state=play]')
  await host.touchscreen.tap(420,220)
  await guest.mouse.click(830,490)
  await guest.waitForFunction(()=>document.getElementById('clock').textContent==='1:53')
  for(const [p,slot] of [[host,'mine'],[guest,'theirs']]){
    assert.equal(await p.locator('#hud .local').count(),1)
    assert.equal(await p.locator('#hud .local b span').getAttribute('id'),slot)
    assert.equal(await p.locator('#hint,#foot').count(),0)
  }
  await host.tap('#pause')
  const snapshots=[]
  for(const p of [host,guest]){
    await p.waitForSelector('#stage[data-state=pause]')
    await p.waitForSelector('#stats[data-check]')
    snapshots.push(await p.locator('#stats').evaluate(el=>[el.dataset.tick,el.dataset.check]))
  }
  assert.deepEqual(snapshots[0],snapshots[1])
  assert.equal(await host.textContent('#clock'),await guest.textContent('#clock'))
  console.log('Host and guest agree at tick',snapshots[0][0])
  await guest.click('#action')
  await host.waitForSelector('#stage[data-state=play]')
  await host.tap('#pause')
  await host.waitForSelector('#stage[data-state=pause]')
  await host.tap('#back')
  await guest.waitForSelector('#stage[data-state=home]')
  assert.deepEqual(errors,[])
  console.log('Invite retry, two confirmations, game, shared pause, resume and closure passed')
}finally{
  await browser.close()
}
