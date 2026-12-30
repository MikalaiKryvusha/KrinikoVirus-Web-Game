// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_fps.md]
// Exercise Settings on a live clock, then feed display timestamps
// to the same loop. Count actual canvas draws, separate from simulation ticks.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {languageNames,strings} from '../web/text.js'
import {openMatch} from '../design/stage.mjs'

const require=createRequire(import.meta.url)
const engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const engine=process.argv.includes('--webkit')?'webkit':'chromium'
const browser=await engines[engine].launch()
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/'
const errors=[]
async function pageFor(offline=false){
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,locale:'ru-RU',offline:offline&&engine==='chromium'})
  // WebKit's offline flag also blocks file: navigation on Windows.
  if(offline)await page.route(/^https?:/,route=>route.abort())
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(9500)
  await page.addInitScript(()=>{
    localStorage.setItem('kv.musicPaused','yes')
    const draw=CanvasRenderingContext2D.prototype.drawImage
    window.paints=0
    const open=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,options){
      if(type==='webgl2'&&options?.premultipliedAlpha)window.layer=this
      return open.call(this,type,options)
    }
    CanvasRenderingContext2D.prototype.drawImage=function(image,x,y,w,...other){
      if(this.canvas.id==='field'){
        // One backdrop makes one frame. The finished swarm is as large.
        if(image.width===this.canvas.width&&image!==window.layer)paints++
      }
      return draw.apply(this,arguments)
    }
    // The swarm travels to the graphics card in one list. Take the centre of
    // its first virus, independent of its breathing animation.
    const send=WebGL2RenderingContext.prototype.bufferSubData
    WebGL2RenderingContext.prototype.bufferSubData=function(target,offset,list,...rest){
      if(list instanceof Float32Array&&window.spriteX===null)window.spriteX=list[0]+list[2]/2
      return send.call(this,target,offset,list,...rest)
    }
  })
  return page
}
async function preferences(p,source=url){
  await p.goto(source)
  await p.tap('#settings')
  await p.waitForSelector('#fps')
}
async function live(){
  const p=await pageFor()
  await preferences(p)
  assert.equal(await p.inputValue('#fps'),'auto')
  await p.waitForFunction(()=>document.getElementById('fpsValue').textContent.includes('FPS'))
  const firstEstimate=await p.innerText('#fpsValue')
  await p.waitForTimeout(1400)
  const auto=await p.innerText('#fpsValue')
  assert.match(auto,/Авто · (30|60|120) FPS/)
  assert.equal(await p.evaluate(()=>localStorage.getItem('kv.fps')),null)
  if(engine==='chromium'){
    await p.tap('#fps')
    await p.waitForTimeout(300)
    await p.screenshot({path:'.work/fps-list.png'})
    await p.tap('#fps option[value="30"]')
  }else await p.selectOption('#fps','30')
  assert.equal(await p.textContent('#fpsValue'),'30 FPS')
  await p.reload()
  await p.tap('#settings')
  assert.equal(await p.inputValue('#fps'),'30')
  const observed=await p.evaluate(async()=>{
    const first=await new Promise(requestAnimationFrame),base=paints
    let at=first,frames=0
    while(at-first<1300){at=await new Promise(requestAnimationFrame);frames++}
    return {duration:at-first,frames,draws:paints-base}
  })
  assert.ok(observed.draws>0&&observed.draws<=Math.ceil(observed.duration*.03)+1,JSON.stringify(observed))
  console.log(engine,firstEstimate,'to',auto,'manual 30 after reload',observed)
  if(engine==='chromium'){
    await p.focus('#fps')
    await p.keyboard.press('Space')
    await p.keyboard.press('ArrowDown')
    await p.keyboard.press('Enter')
    assert.equal(await p.inputValue('#fps'),'60')
    await p.evaluate(async()=>{
      const pad={index:0,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]}
      Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
      document.getElementById('fps').focus()
      for(const pressed of [true,false]){
        pad.buttons[15].pressed=pressed
        await new Promise(requestAnimationFrame)
      }
    })
    assert.equal(await p.inputValue('#fps'),'120')
  }
  await p.selectOption('#fps','auto')
  await p.waitForFunction(()=>document.getElementById('fpsValue').textContent.includes('FPS'))
  assert.equal(await p.evaluate(()=>localStorage.getItem('kv.fps')),'auto')
  await p.evaluate(()=>localStorage.setItem('kv.fps','77'))
  await p.reload()
  await p.tap('#settings')
  assert.equal(await p.inputValue('#fps'),'auto')
  await p.close()
}
async function controlled(){
  const p=await pageFor()
  await p.route('**/match.js*',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:openMatch(await response.text())})
  })
  await p.addInitScript(()=>{
    const request=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=cb=>{
      if(cb.name!=='frame')return request(cb)
      window.advanceFrame=cb
      return 0
    }
    Date.now=()=>4
    localStorage.setItem('kv.boosts','off')
  })
  await preferences(p)
  const target=hz=>p.evaluate(hz=>{
    const start=performance.now()
    for(let i=0;i<35;i++)advanceFrame(start+i*1000/hz)
    return document.getElementById('fpsValue').textContent
  },hz)
  assert.equal(await target(120),'Авто · 120 FPS')
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  assert.equal(await target(30),'Авто · 120 FPS')
  await p.evaluate(()=>{
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  assert.equal(await target(60),'Авто · 60 FPS')
  assert.equal(await target(120),'Авто · 120 FPS')
  for(const [width,height] of [[568,320],[320,568],[844,390],[1280,800]]){
    await p.setViewportSize({width,height})
    for(const code of Object.keys(languageNames)){
      await p.selectOption('#lang',code)
      assert.equal(await p.getAttribute('#fps','aria-label'),strings[code].frameRate)
      assert.equal(await p.textContent('#fpsValue'),strings[code].automatic+' · 120 FPS')
      const clipped=await p.evaluate(()=>[...document.querySelectorAll('#preferences,#preferences label,#preferences button')].filter(el=>{
        const r=el.getBoundingClientRect()
        return r.top<-.5||r.left<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||el.scrollWidth>el.clientWidth+1
      }).map(el=>el.id))
      assert.deepEqual(clipped,[],code+' '+width)
    }
  }
  await p.selectOption('#lang','ru')
  await p.setViewportSize({width:568,height:320})
  await p.screenshot({path:'.work/fps-'+engine+'.png'})
  await p.selectOption('#fps','60')
  await p.selectOption('#fps','auto')
  assert.equal(await target(30),'Авто · 30 FPS')
  await p.selectOption('#fps','auto')
  let baseline
  for(const fps of [30,60,120]){
    await p.selectOption('#fps',String(fps))
    await p.reload()
    await p.tap('#settings')
    assert.equal(await target(120),fps+' FPS')
    const menu=await p.evaluate(()=>{
      const begin=performance.now()+1000,base=paints
      for(let i=0;i<120;i++)advanceFrame(begin+i*1000/120)
      return paints-base
    })
    assert.equal(menu,fps)
    await p.tap('#done')
    await p.tap('#play')
    await p.tap('#time')
    await p.tap('#begin')
    await p.waitForFunction(()=>!document.querySelector('#overlay .panel').getAnimations().length)
    const run=await p.evaluate(()=>{
      const $=id=>document.getElementById(id)
      // Behind the briefing the game rehearses its effects, some frames long.
      for(let i=0;i<12;i++)advanceFrame(performance.now()+i)
      $('action').click()
      // Reset only the pacing deadline, then keep the clock strictly increasing.
      document.dispatchEvent(new Event('visibilitychange'))
      const begin=performance.now()+1
      advanceFrame(begin)
      const base=paints,start=match.ticks,positions=[]
      for(let i=1;i<=120;i++){
        window.spriteX=null
        const n=paints
        advanceFrame(begin+i*1000/120)
        if(paints!==n)positions.push([match.ticks,spriteX])
      }
      return {draws:paints-base,ticks:match.ticks-start,positions,
        units:match.units.map(u=>[u.x,u.y,u.team]),players:match.players.map(q=>[q.count,q.born,q.kills])}
    })
    assert.equal(run.draws,fps)
    assert.equal(run.ticks,60)
    if(!baseline)baseline=run
    assert.deepEqual(run.players,baseline.players)
    assert.deepEqual(run.units,baseline.units)
    if(fps===120){
      const inBetween=run.positions.filter(([tick,x],i,a)=>i&&x!=null&&tick===a[i-1][0]&&Math.abs(x-a[i-1][1])>.0001)
      assert.ok(inBetween.length>50,'distinct positions between ticks: '+inBetween.length)
    }
    await p.tap('#pause')
    const paused=await p.evaluate(()=>{
      const n=paints,tick=match.ticks,start=performance.now()+3000
      for(let i=0;i<12;i++)advanceFrame(start+i*1000/120)
      return [match.ticks-tick,paints-n]
    })
    assert.deepEqual(paused,[0,0])
    console.log(engine,fps,'FPS, menu',menu,'battle',run.draws,'physics',run.ticks)
    await p.tap('#back')
    await p.tap('#settings')
  }
  await p.close()
}
// A browser rounds its clock to a tenth of a millisecond, and a match starts on
// the very edge of a step. Steps then fall unevenly, none in one frame and two in
// the next. The picture has to move on evenly all the same.
async function evenly(){
  const p=await pageFor()
  await p.route('**/match.js*',async r=>r.fulfill({contentType:'text/javascript',body:openMatch(await (await r.fetch()).text())}))
  await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='frame'?(window.advanceFrame=f,1):raf(f)})
  await preferences(p)
  await p.selectOption('#fps','60')
  await p.tap('#done');await p.tap('#play');await p.tap('#last');await p.tap('#begin')
  const seen=await p.evaluate(()=>{
    let now=Math.ceil(performance.now())+1000
    const frame=()=>{spriteX=null;advanceFrame(Math.round(10*(now+=1000/60))/10);return [match.ticks,spriteX]}
    for(let i=0;i<12;i++)frame()
    document.getElementById('action').click()
    // One virus crosses the field at a steady pace.
    for(let i=0;i<3;i++)frame()
    const u=match.units[0];match.units=[u,match.units.at(-1)];match.players[0].count=match.players[1].count=1
    match.random=()=>.5;u.vx=0;u.vy=0;u.noiseX=u.noiseY=0
    for(const q of match.players)q.flags=[]
    const go=match.random,list=[]
    for(let i=0;i<240;i++){u.vx=30;u.noiseX=0;list.push(frame())}
    return list
  })
  const steps=seen.slice(4).map(([tick,x],i)=>[tick-seen[i+3][0],x-seen[i+3][1]])
  const uneven=steps.filter(([n])=>n!==1).length,way=steps.map(([,d])=>d).sort((a,b)=>a-b)
  console.log(engine,'uneven steps',uneven,'way of a picture',way[0].toFixed(3),way[way.length>>1].toFixed(3),way.at(-1).toFixed(3))
  assert.ok(uneven>4,'the clock makes uneven steps, '+uneven)
  assert.ok(way[0]>.5*way[way.length>>1]&&way.at(-1)<1.6*way[way.length>>1],'every frame moves the picture alike')
  await p.close()
}
async function fallback(){
  const p=await pageFor()
  await p.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get:()=>{throw new Error('denied')}})
  })
  await preferences(p)
  await p.selectOption('#fps','120')
  await p.tap('#done')
  await p.tap('#settings')
  assert.equal(await p.inputValue('#fps'),'120')
  await p.close()
  const file=await pageFor(true)
  await preferences(file,pathToFileURL('dist/Krinik-O-Virus.html').href)
  await file.selectOption('#fps','30')
  await file.tap('#done')
  await file.tap('#settings')
  assert.equal(await file.textContent('#fpsValue'),'30 FPS')
  await file.close()
  console.log(engine,'storage denial and offline settings passed')
}
try{
  await live()
  await controlled()
  await evenly()
  await fallback()
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
