// Drive the public interface on a fixed map. Speed up frame delivery
// while leaving the game clock, timers, movement and winners untouched.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {serve} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/?lang=ru'
const browser=await chromium.launch()
const errors=[]
async function smallScreen(width,height,teams){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto(url)
  await page.tap('#play')
  await page.tap('#domination')
  for(let i=2;i<teams;i++)await page.selectOption('#slot'+i,'ai')
  await page.tap('#begin')
  await page.tap('#action')
  const meters=await page.locator('.teamMeter').evaluateAll(nodes=>nodes.map(el=>{
    const bar=el.querySelector('i')
    return [el.offsetHeight,bar.offsetHeight,el.scrollWidth<=el.clientWidth,bar.offsetWidth]
  }))
  assert.equal(meters.length,teams)
  for(const [h,bar,fit,w] of meters)assert.ok(h<=18&&bar===4&&fit&&w>=30,JSON.stringify(meters))
  assert.ok(await page.evaluate(()=>{
    const meter=document.querySelector('.teamMeter').getBoundingClientRect()
    const player=document.querySelector('#player').getBoundingClientRect()
    return player.right<=meter.left||player.bottom<=meter.top
  }),'compact player must not cover the team meter')
  const alignment=await page.evaluate(()=>{
    const clock=document.querySelector('#clock').getBoundingClientRect()
    const groups=Array.from(document.querySelectorAll('.hudTeam'))
    const left=document.querySelector('.hudSide:first-child .hudTeam:last-child').getBoundingClientRect()
    const right=document.querySelector('.hudSide:last-child .hudTeam:first-child').getBoundingClientRect()
    return [Math.abs(clock.left+clock.width/2-innerWidth/2),
      Math.abs(clock.left-left.right-6),Math.abs(right.left-clock.right-6),...groups.map(el=>
      Math.abs(el.querySelector('.sideNumber').getBoundingClientRect().left-
        el.querySelector('.teamMeter i').getBoundingClientRect().left))]
  })
  assert.ok(alignment.every(n=>n<.1),JSON.stringify(alignment))
  // The pole planted at point A must remain visible above the rim.
  const sample=()=>page.evaluate(()=>{
    const el=document.getElementById('field')
    const data=el.getContext('2d').getImageData(Math.round(el.width*.35)-3,Math.round(el.height*.5)-42,26,21).data
    let count=0
    for(let i=0;i<data.length;i+=4)if(data[i+1]>175&&data[i+2]>150)count++
    return count
  })
  const before=await sample()
  await page.touchscreen.tap(Math.round(width*.35),height*.5)
  await page.waitForTimeout(200)
  const after=await sample()
  await page.screenshot({path:'.work/meters-'+width+'-'+teams+'.png'})
  assert.ok(after>before+8,JSON.stringify({width,before,after}))
  console.log('Meters, pole',width,teams,meters,before,after)
  await page.close()
}
async function zoneSignals(){
  const p=await browser.newPage({viewport:{width:960,height:540}})
  await p.goto(url)
  await p.waitForSelector('#play')
  const samples=await p.evaluate(async()=>{
    const {paint}=await import('./paint.js')
    const {createMatch,step}=await import('./match.js')
    const {CLAIM_TICKS}=await import('./objectives.js')
    const run=n=>{for(let i=0;i<n;i++)step(m)}
    const m=createMatch(960,540,101,'domination',false)
    m.random=()=>.5
    const canvas=document.createElement('canvas')
    canvas.width=m.w;canvas.height=m.h
    document.body.replaceChildren(canvas)
    const c=canvas.getContext('2d')
    const bg=canvas.cloneNode()
    const [a,b]=m.objective.points
    // Colours ease in real time. Paint until they settle, keep an early look.
    let early
    async function sample(){
      early=null
      for(const end=performance.now()+1700;performance.now()<end;await new Promise(requestAnimationFrame)){
        c.fillStyle='#061524';c.fillRect(0,0,m.w,m.h)
        paint(c,m,bg)
        early??=Array.from(c.getImageData(a.x,a.y-28,1,1).data)
      }
      const pixel=(p,offset)=>Array.from(c.getImageData(p.x,p.y+offset,1,1).data)
      return [pixel(a,-28),pixel(a,46),pixel(b,-28)]
    }
    const neutral=await sample()
    const left=m.units.find(u=>u.team===0),right=m.units.find(u=>u.team===1)
    Object.assign(left,{x:a.x-20,y:a.y})
    Object.assign(right,{x:b.x+20,y:b.y})
    // The ring outside the dashes fills clockwise in the colour of the team.
    const arc=async()=>{
      await sample()
      const at=k=>{const t=k*2*Math.PI-Math.PI/2;return Array.from(c.getImageData(Math.round(a.x+44*Math.cos(t)),Math.round(a.y+44*Math.sin(t)),1,1).data)}
      return [.1,.3,.45,.55,.7,.95].map(at)
    }
    run(CLAIM_TICKS/2)
    const half=await arc()
    run(CLAIM_TICKS/2)
    const owned=await sample(),turning=early
    const full=await arc()
    right.x=a.x+20
    // Compare the warmest and the whitest moment of the slow golden cycle.
    run(360-m.ticks)
    const contested=await sample()
    run(90)
    const pulse=await sample()
    return {neutral,owned,turning,contested,pulse,half,full}
  })
  await p.screenshot({path:'.work/contested-zone.png'})
  await p.close()
  console.log('Control point signals',samples)
  const {neutral,owned,turning,contested,pulse,half,full}=samples
  const teal=([r,g,b])=>g>150&&b>130&&r<140
  assert.deepEqual(half.map(teal),[true,true,true,false,false,false],'half of the capture ring '+JSON.stringify(half))
  assert.ok(!full.some(teal),'the ring disappears after the capture '+JSON.stringify(full))
  // The first painted frame after a capture is still close to white.
  assert.ok(turning[0]>owned[0][0]+60,'colour eases from '+turning+' to '+owned[0])
  assert.ok(neutral[0].slice(0,3).every(n=>n>210))
  assert.ok(owned[0][1]>owned[0][0]&&owned[2][0]>owned[2][1])
  assert.deepEqual(contested[0],neutral[0])
  assert.deepEqual(pulse[0],neutral[0])
  assert.ok(contested[1][0]>contested[1][2]&&pulse[1][2]>contested[1][2])
  assert.deepEqual(owned[2],pulse[2])
}
async function match(mode,boosts,offline){
  const p=await browser.newPage({viewport:{width:960,height:540},locale:'ru-RU',offline})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    localStorage.setItem('kv.mode','kills')
    localStorage.setItem('kv.musicPaused','yes')
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>fn.name==='frame'?(window.nextFrame=fn,1):raf(fn)
    let t
    window.advance=n=>{
      t??=performance.now()+200
      for(let i=0;i<n&&document.querySelector('#stage').dataset.state==='play';i++){
        window.nextFrame(t)
        t+=100
      }
      return document.querySelector('#stage').dataset.state
    }
  })
  await p.goto(offline?pathToFileURL(resolve('dist/Krinik-O-Virus.html')).href:url)
  await p.click('#play')
  assert.equal(await p.locator('#kills').count(),0)
  assert.equal(await p.locator('#modes button:is([aria-pressed=true],:focus)').count(),0)
  await p.click('#'+mode)
  assert.equal(await p.isVisible('#minutes'),false)
  if(boosts)await p.click('#boosts')
  await p.evaluate(()=>{window.realNow=Date.now;Date.now=()=>101})
  await p.click('#begin')
  await p.evaluate(()=>Date.now=window.realNow)
  const rules=await p.innerText('#winRule')
  assert.ok(rules.includes('100'))
  assert.ok(!rules.includes('10 секунд'))
  await p.click('#action')
  const advance=n=>p.evaluate(n=>window.advance(n),n)
  const meters=()=>p.locator('.teamMeter').evaluateAll(nodes=>nodes.map(el=>Number(el.getAttribute('aria-valuenow'))))
  const shot=name=>p.screenshot({path:'.work/'+mode+'-'+Number(boosts)+'-'+name+'.png'})
  await advance(5)
  assert.deepEqual(await meters(),[0,0])
  await shot('open')
  await p.mouse.click(mode==='ctf'?480:336,270)
  await advance(160)
  await shot('claim')
  await p.click('#pause')
  const paused=await meters()
  await advance(25)
  assert.deepEqual(await meters(),paused)
  await p.click('#action')
  // Let the swarm return to the nearby growth marker after the first rush.
  await p.mouse.click(mode==='ctf'?480:336,270)
  await p.mouse.click(464,407)
  let state=await advance(160)
  await shot('mid')
  for(let i=0;i<42&&state==='play';i++)state=await advance(80)
  assert.ok(['win','lose','tied'].includes(state))
  const scores=await meters()
  const summary=await p.locator('.statTeam').evaluateAll(rows=>Object.fromEntries(rows.map(r=>[r.dataset.team,Number(r.querySelector('.statResult').textContent)])))
  // Capture the Flag also ends when a single team is left on the field.
  const wiped=await p.locator('#hud .count.out').count()
  if(state!=='tied')assert.ok(Math.max(...scores)===100 || mode==='ctf'&&wiped===1,JSON.stringify({scores,wiped}))
  assert.deepEqual(scores,[summary[1],summary[2]])
  assert.equal(await p.locator('.statTeam.winner .statCrown svg').count(),state==='tied'?0:1)
  await p.waitForTimeout(300)
  await shot('finish')
  await p.click('#action')
  await p.waitForSelector('#stage[data-state=brief]')
  assert.deepEqual(await meters(),[0,0])
  console.log(mode,boosts?'boosts':'plain',offline?'offline':'web',paused,state,scores,summary)
  await p.close()
}
try{
  await zoneSignals()
  await smallScreen(568,320,4)
  await smallScreen(844,390,3)
  await smallScreen(480,270,2)
  await smallScreen(960,540,2)
  for(const mode of ['domination','ctf'])for(const boosts of [false,true])await match(mode,boosts,boosts)
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
