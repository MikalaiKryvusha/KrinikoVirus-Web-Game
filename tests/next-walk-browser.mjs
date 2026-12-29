// The cases of testcases/TC_next_walk.md on the finished build, by touch.
// The match is not altered. Only the frames are delivered faster.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const address=process.argv[2]??pathToFileURL(resolve('dist/Krinik-O-Virus.html')).href
const browser=await chromium.launch(),errors=[]
const p=await browser.newPage({viewport:{width:853,height:452},hasTouch:true,locale:'ru-RU'})
p.setDefaultTimeout(30000)
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>{
  localStorage.setItem('kv.musicPaused','yes')
  const raf=requestAnimationFrame
  window.requestAnimationFrame=f=>f.name==='frame'?(window.frame=f,raf(t=>window.fast||f(t))):raf(f)
  const draw=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(...a){
    if(this.canvas.id==='field'&&a.length===5&&a[3]>600){const t=this.getTransform();window.sheet=[t.a,t.d,a[1]*t.a+t.e,a[2]*t.d+t.f,(a[1]+a[3])*t.a+t.e,(a[2]+a[4])*t.d+t.f]}
    return draw.apply(this,a)
  }
})
const read=(n,expected,actual)=>console.log(n,'· expected',expected,'· actual',JSON.stringify(actual))
try{
  await p.goto(address)
  await p.tap('#play')
  const card=await p.locator('#ctf svg').evaluate(el=>getComputedStyle(el).color)
  await p.tap('#ctf')
  const symbol=await p.locator('#modeSymbol svg').evaluate(el=>getComputedStyle(el).color)
  read(1,card,symbol);assert.equal(symbol,card)
  for(const i of [0,2,3])await p.selectOption('#slot'+i,'ai')
  await p.tap('#boosts');await p.tap('#begin');await p.tap('#action')
  await p.waitForTimeout(2500)
  await p.setViewportSize({width:853,height:533});await p.waitForTimeout(300)
  const field=await p.evaluate(()=>{const f=document.querySelector('#field');return {sheet,w:f.width,h:f.height,ideal:Math.sqrt(f.width*f.height/1e6)}})
  read(2,'scale '+field.ideal.toFixed(3)+' twice, '+[field.w,field.h],field.sheet.map(v=>+v.toFixed(3)))
  assert.ok(Math.abs(field.sheet[0]-field.sheet[1])<1e-6&&Math.abs(field.sheet[0]/field.ideal-1)<.004)
  assert.ok(field.sheet[2]<=.01&&field.sheet[3]<=.01&&field.sheet[4]>=field.w-.01&&field.sheet[5]>=field.h-.01)
  const plates=await p.locator('.teamMeter').evaluateAll(l=>l.map(el=>[el.offsetWidth-el.parentElement.offsetWidth,parseFloat(getComputedStyle(el).borderRadius)>=el.offsetHeight/2]))
  read(3,'width difference 0, round',plates);assert.deepEqual(plates,Array(4).fill([0,true]))
  await p.screenshot({path:'.work/walk-field.png'})
  // Play on without waiting for the wall clock.
  const state=await p.evaluate(async()=>{
    window.fast=true
    let t=performance.now()
    const stage=document.querySelector('#stage')
    for(let i=0;i<60000&&stage.dataset.state==='play';i++){window.frame(t+=100);if(i%200===0)await new Promise(r=>setTimeout(r))}
    window.fast=false
    return stage.dataset.state
  })
  const heading=await p.textContent('#heading'),results=await p.locator('.statTeam .statResult').allTextContents()
  read(4,'result, a winner, four scores',[state,heading,results]);assert.ok(['result','tied'].includes(state)&&results.length===4)
  await p.waitForTimeout(400)
  await p.tap('#resultInfo');await p.waitForTimeout(300)
  const hint=await p.locator('#resultTip').evaluate(el=>[getComputedStyle(el).opacity,getComputedStyle(el).borderRadius,el.innerText.slice(0,60)])
  await p.screenshot({path:'.work/walk-hint.png'})
  await p.tap('#heading');await p.waitForTimeout(300)
  const closed=await p.isVisible('#resultTip')
  read(5,'opacity 1, radius 14px, then hidden',[hint,!closed]);assert.ok(hint[0]==='1'&&hint[1]==='14px'&&!closed)
  await p.tap('#tab-events')
  const rail=p.locator('#analysis + .scrollTrack')
  const events=await p.locator('#analysis button').count()
  if(await rail.isVisible()){
    const clear=await p.evaluate(()=>{const x=document.querySelector('#analysis + .scrollTrack').getBoundingClientRect().left;return [...document.querySelectorAll('#analysis button')].every(b=>b.getBoundingClientRect().right<=x)})
    const thumb=await rail.locator('div').boundingBox()
    await p.mouse.move(thumb.x+4,thumb.y+4);await p.mouse.down();await p.mouse.move(thumb.x+4,533,{steps:4});await p.mouse.up()
    const rest=await p.locator('#analysis').evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)
    read(6,'clear, 0 left',[events+' events',clear,rest]);assert.ok(clear&&rest<2)
  }else{read(6,'few events, no rail',events);assert.ok(events<10)}
  await p.screenshot({path:'.work/walk-events.png'})
  await p.tap('#back')
  for(const [lang,word] of [['ru','раньше всех доберётся до ДНК'],['en','reaches the DNA first'],['ja','いちばん早くDNA']]){
    await p.waitForSelector('#stage[data-state=home]')
    await p.selectOption('#quickLang',lang)
    await p.tap('#help');await p.tap('#helpModes');await p.tap('#lesson-hunt')
    const text=await p.textContent('#lesson p')
    read(7,lang+' «'+word+'»',text.includes(word));assert.ok(text.includes(word))
    await p.tap('#action')
  }
  assert.deepEqual(errors,[])
  console.log('No page errors')
}finally{await browser.close()}
