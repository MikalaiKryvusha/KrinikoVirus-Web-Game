// Settings -> live game renderer -> trace -> optional report. The clock driver
// makes selected slow frames repeatable. No device performance is inferred.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {strings} from '../web/text.js'
import {reportFixture} from './report-fixture.mjs'
const require=createRequire(import.meta.url)
const engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const engine=process.argv.includes('--webkit')?'webkit':'chromium'
const browser=await engines[engine].launch(),server=await serve(),fixture=reportFixture()
const errors=[],requests=[]
const url='http://127.0.0.1:'+server.address().port+'/?lang=ru'
async function open(offline=false,automatic=false){
  const p=await browser.newPage({viewport:{width:640,height:360},hasTouch:true,locale:'ru-RU',acceptDownloads:true,
    reducedMotion:offline?'reduce':'no-preference',offline:offline&&engine==='chromium'})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(automatic=>{
    const context=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,options){
      const gl=context.call(this,type,options)
      if(type==='webgl2'&&options?.alpha===false)window.effectContexts.add(gl)
      return gl
    }
    window.effectContexts=new Set()
    if(!automatic)localStorage.setItem('kv.fps','60')
    localStorage.setItem('kv.musicPaused','yes')
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.advance=f,1):raf(f)
    window.time=0
    window.framesFor=n=>{
      for(let i=0;i<n;i++)advance(window.time+=i%73===31?127:i%37===1?52:34)
    }
  },automatic)
  if(offline)await p.route(/^https?:/,r=>r.abort())
  else await p.route('**/submit',async route=>{
    const req=route.request()
    const headers={'Access-Control-Allow-Origin':new URL(url).origin,'Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Allow-Methods':'POST'}
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers})
    const submitted=req.postDataJSON()
    requests.push(submitted)
    const r=await fixture.send('submit',submitted)
    // Drop the reply after committing the first write, then return a
    // different receipt. Neither response may be shown as success.
    if(requests.length===1)return route.abort('failed')
    if(requests.length===2)return route.fulfill({status:202,headers,body:JSON.stringify({receipt:crypto.randomUUID()})})
    await route.fulfill({status:r.status,headers,body:await r.text()})
  })
  await p.goto(offline?pathToFileURL('dist/Krinik-O-Virus.html').href:url)
  await p.tap('#settings');await p.tap('#benchSettings')
  return p
}
async function complete(p){
  await p.tap('#benchStart')
  await p.evaluate(()=>framesFor(13))
  assert.ok(await p.isVisible('#benchLive'))
  assert.equal(await p.evaluate(()=>getComputedStyle(document.getElementById('field')).animationName),'none',
    'menu zoom must stop during measurement')
  await p.evaluate(()=>framesFor(530))
  await p.waitForSelector('#benchResult')
  const matrix=await p.evaluate(()=>document.querySelector('#field').getContext('2d').getTransform().toString())
  console.log('Menu transform after run',matrix)
  assert.equal(await p.evaluate(()=>document.querySelector('#field').getContext('2d').getTransform().isIdentity),true)
  await p.tap('#benchFPS')
  await p.tap('#benchPlot')
  const before=Number(await p.getAttribute('#benchPlot','aria-valuenow'))
  await p.focus('#benchPlot');await p.keyboard.press('ArrowRight')
  assert.equal(Number(await p.getAttribute('#benchPlot','aria-valuenow')),before+1)
  await p.tap('#benchMillis')
  const [file]=await Promise.all([p.waitForEvent('download'),p.tap('#benchCSV')])
  const rows=readFileSync(await file.path(),'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(',').map(Number))
  assert.ok(rows.length>400&&rows.every((r,i)=>r.length===9&&r[0]===i+1&&r.every(Number.isFinite)))
  assert.equal(Number(await p.getAttribute('#benchPlot','aria-valuemax')),rows.length)
  assert.deepEqual(rows.filter((r,i)=>!i||rows[i-1][8]!==r[8]).map(r=>r[8]),[0,2,0,1,0])
  assert.ok(Math.max(...rows.map(r=>r[7]))>1200,'dense benchmark')
  const bomb=rows.findIndex(r=>r[8]===1)
  assert.ok(rows[bomb-1][7]-rows[bomb][7]>200,'mass casualties in the CSV')
  assert.ok(rows.every(r=>Math.abs(1000/r[2]-r[3])<=.0051))
  console.log('CSV',engine,rows.length,await p.innerText('#benchCounts'))
  return rows
}
try{
  for(const hz of [30,120]){
    const early=await open(false,true)
    await early.tap('#benchStart')
    await early.evaluate(hz=>{for(let i=0;i<60;i++)advance(window.time+=1000/hz)},hz)
    assert.ok(await early.isVisible('#benchLive'),'Auto interrupted the first run at '+hz+' Hz')
    await early.evaluate(()=>{for(let i=0;i<200;i++)advance(window.time+=100)})
    await early.tap('#benchReview')
    assert.ok((await early.innerText('#benchPayload')).includes(' · '+hz+' FPS · '))
    assert.equal(await early.evaluate(()=>localStorage.getItem('kv.fps')),null)
    await early.tap('#benchBack');await early.tap('#benchBack')
    await early.waitForSelector('#play')
    await early.close()
    console.log('Early automatic start',hz,'Hz passed')
  }
  const p=await open()
  const rows=await complete(p)
  assert.equal(requests.length,0)
  await p.tap('#benchReview')
  assert.equal(requests.length,0)
  await p.tap('#benchBack')
  await p.tap('#benchReview')
  assert.equal(requests.length,0)
  await p.evaluate(()=>{const b=document.querySelector('#benchSend');b.click();b.click()})
  await p.waitForFunction(t=>document.querySelector('#benchMessage').textContent===t,strings.ru.benchFail)
  assert.equal(requests.length,2)
  const [backup]=await Promise.all([p.waitForEvent('download'),p.tap('#benchSave')])
  assert.deepEqual(JSON.parse(readFileSync(await backup.path(),'utf8')),requests[0])
  assert.equal(requests.length,2)
  await p.tap('#benchSend')
  await p.waitForFunction(t=>document.querySelector('#benchMessage').textContent.startsWith(t),strings.ru.benchSent)
  assert.ok(!await p.isVisible('#benchSave'))
  assert.equal(requests.length,3)
  assert.deepEqual(requests[0],requests[1])
  assert.deepEqual(requests[0],requests[2])
  assert.equal(fixture.sql.prepare('SELECT COUNT(*) AS n FROM inbox').get().n,1)
  for(const [i,s] of requests[0].stats.entries()){
    const gaps=rows.filter(r=>!i||r[8]===i-1).map(r=>r[2]).sort((a,b)=>a-b)
    assert.deepEqual([s.frames,s.p99,s.max],[gaps.length,gaps[Math.ceil(.99*gaps.length)-1],gaps.at(-1)])
    assert.deepEqual([s.over33,s.over50,s.over100],[33,50,100].map(ms=>gaps.filter(v=>v>ms).length))
  }
  assert.equal(requests[0].error,'none')
  await p.tap('#benchBack')
  await p.tap('#benchStart')
  await p.evaluate(()=>framesFor(15))
  await p.tap('#benchStop')
  await p.waitForSelector('#benchIntro')
  assert.ok(await p.evaluate(()=>document.querySelector('#field').getContext('2d').getTransform().isIdentity))
  // An interrupted trace has its own time scale. It cannot inherit a prior
  // sample when a retry loses the context before drawing its first frame.
  await p.tap('#benchStart')
  const marks=await p.evaluate(()=>{
    const ticks=[],draw=CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText=function(text,...args){
      if(this.canvas.id==='benchPlot')ticks.push(String(text))
      return draw.call(this,text,...args)
    }
    framesFor(36)
    document.getElementById('field').dispatchEvent(new Event('contextlost'))
    CanvasRenderingContext2D.prototype.fillText=draw
    return ticks.slice(-4)
  })
  assert.equal(marks.length,4)
  assert.ok(!marks.at(-1).startsWith('18 '),'partial axis '+marks)
  await p.tap('#benchStart')
  await p.evaluate(()=>document.getElementById('field').dispatchEvent(new Event('contextlost')))
  assert.ok(!await p.isVisible('#benchTime')&&!await p.isVisible('#benchMillis')&&!await p.isVisible('#benchCSV'))
  await p.tap('#benchReview')
  assert.ok((await p.innerText('#benchPayload')).includes('context-lost'))
  await p.tap('#benchBack')
  await p.tap('#benchStart')
  await p.evaluate(()=>{
    framesFor(18)
    for(const gl of effectContexts)if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext()
    framesFor(100)
  })
  assert.ok(await p.isVisible('#benchResult'),'lost WebGL interrupts the measurement')
  await p.tap('#benchReview')
  assert.ok((await p.innerText('#benchPayload')).includes('context-lost'))
  await p.tap('#benchBack')
  await p.tap('#benchStart');await p.evaluate(()=>framesFor(15))
  await p.setViewportSize({width:700,height:375})
  await p.waitForFunction(()=>document.querySelector('#field').width===700)
  await p.evaluate(()=>framesFor(1))
  await p.waitForSelector('#benchIntro')
  assert.equal(await p.innerText('#benchMessage'),strings.ru.benchAbort)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#preferences')
  assert.equal(await p.inputValue('#fps'),'60')
  await p.tap('#done')
  for(const name of ['play','last','begin','action','field','pause'])await p.tap('#'+name)
  await p.waitForSelector('#stage[data-state=pause]')
  await p.close()
  const offline=await open(true)
  await complete(offline)
  await offline.tap('#benchReview')
  assert.ok(!await offline.isVisible('#benchSend'))
  assert.equal(await offline.innerText('#benchMessage'),strings.ru.benchOffline)
  assert.equal(requests.length,3)
  await offline.close()
  assert.deepEqual(errors,[])
  console.log('No automatic submission, receipt retry, resize, match and offline passed')
}finally{fixture.sql.close();await browser.close();server.close()}
