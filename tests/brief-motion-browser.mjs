// Observe rehearsal and the actual CSS animation separately. Time is measured
// locally, not used as a pass condition on a different device.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {openMatch} from '../design/stage.mjs'
const require=createRequire(import.meta.url),engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch({args:process.argv.includes('--webkit')?[]:['--enable-gpu','--use-angle=d3d11']})
try{
  for(const [boosts,reduce,quick] of [[true,false,false],[false,false,false],[true,true,false],[true,false,true]]){
    const p=await browser.newPage({viewport:boosts?{width:853,height:533}:{width:568,height:320},hasTouch:true,isMobile:true,deviceScaleFactor:3,reducedMotion:reduce?'reduce':'no-preference'})
    p.setDefaultTimeout(16000)
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(boosts=>{
      localStorage.setItem('kv.musicPaused','yes')
      Date.now=()=>25
      localStorage.setItem('kv.boosts',boosts?'on':'off')
      window.events=[]
      window.record=what=>{
        if(!window.tracking)return
        const panel=document.querySelector('#overlay .panel')
        const opening=panel.getAnimations().some(a=>a.animationName==='panelIn'&&a.playState==='running')
        window.events.push({what,at:performance.now(),opening,state:document.getElementById('stage').dataset.state})
      }
      const link=WebGL2RenderingContext.prototype.linkProgram
      WebGL2RenderingContext.prototype.linkProgram=function(...args){record('link');return link.apply(this,args)}
    },boosts)
    await p.route('**/match.js*',async r=>{
      const response=await r.fetch()
      await r.fulfill({response,body:openMatch(await response.text())})
    })
    await p.route('**/main.js*',async r=>{
      const response=await r.fetch()
      const body=(await response.text()).replace('function drawMatch(phase=1,scene=m,background=bg){',
        "$& window.record(scene===m?'field':'warm')")
      await r.fulfill({response,body})
    })
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=ru')
    await p.tap('#play');await p.tap('#last')
    if(!boosts)await p.selectOption('#slot2','ai')
    await p.evaluate(quick=>{
      const el=document.querySelector('#overlay .panel')
      el.addEventListener('animationstart',()=>record('start'))
      el.addEventListener('animationend',()=>record('end'))
      document.getElementById('begin').addEventListener('click',()=>{
        window.tracking=true;record('begin')
        const frame=()=>{record('raf');if(window.tracking)requestAnimationFrame(frame)}
        requestAnimationFrame(frame)
        if(quick)setTimeout(()=>document.getElementById('action').click(),0)
      },true)
    },quick)
    await p.tap('#begin')
    const expected=boosts?9:2
    await p.waitForFunction(n=>events.filter(e=>e.what==='warm').length>=n,expected)
    if(!quick&&!reduce)await p.waitForFunction(()=>events.some(e=>e.what==='end'))
    const data=await p.evaluate(()=>{window.tracking=false;return {events,ticks:match.ticks}})
    const select=type=>data.events.filter(e=>e.what===type)
    const warm=select('warm'),raf=select('raf'),start=data.events[0].at
    const frames=raf.filter(r=>r.opening)
    const gaps=frames.slice(1).map((e,i)=>e.at-frames[i].at)
    // With reduced motion the first rehearsal may precede the observer's
    // first RAF. Its mandatory field restore is not an initial paint.
    const first=data.events.findIndex(e=>e.what==='raf'||e.what==='warm')
    const initial=data.events.slice(0,first).filter(e=>e.what==='field').length
    const during=warm.filter(e=>e.opening&&e.state==='brief').length
    console.log(JSON.stringify({boosts,reduce,quick,initial,during,prepared:warm.length,
      frameCount:frames.length,maxGap:+Math.max(0,...gaps).toFixed(1),firstWarm:Math.round(warm[0].at-start),ticks:data.ticks,links:select('link').map(e=>[e.state,e.opening])}))
    assert.equal(warm.length,expected)
    if(!quick){
      assert.equal(data.ticks,0)
      if(!reduce)assert.ok(select('start').length&&select('end').length)
      assert.equal(during,0,'warm-up competes with the opening')
      assert.equal(initial,1,'one initial field paint')
      if(!boosts){
        const clock=await p.evaluate(()=>{
          const el=document.querySelector('#clock'),r=el.getBoundingClientRect()
          const s=Math.min(innerWidth/match.w,innerHeight/match.h)
          const overlaps=match.units.some(u=>u.x*s>r.left-9*s&&u.x*s<r.right+9*s&&u.y*s>r.top-9*s&&u.y*s<r.bottom+9*s)
          return {overlaps,veiled:el.classList.contains('veiled')}
        })
        console.log('Clock at tick zero',clock)
        assert.equal(clock.veiled,clock.overlaps)
      }
      await p.tap('#action')
    }
    await p.waitForFunction(()=>match.ticks>0)
    assert.deepEqual(errors,[])
    await p.close()
  }
}finally{await browser.close();server.close()}
