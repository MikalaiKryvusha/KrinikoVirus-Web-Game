// The graphics card can go away in the middle of a match. A driver reset ends
// the graphics process of the browser, then every canvas is blank, the prepared
// pictures of the viruses included. The next frames have to bring all of it back,
// also in a pause. A single lost context must not blacken the frame either.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_300.md]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {openMatch} from '../design/stage.mjs'
const require=createRequire(import.meta.url),engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const WEBKIT=process.argv.includes('--webkit'),server=await serve(),browser=await engines[WEBKIT?'webkit':'chromium'].launch()
const url='http://127.0.0.1:'+server.address().port+'/?lang=en',errors=[]
async function play(options={}){
  const p=await browser.newPage({viewport:{width:1000,height:640},...options})
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    localStorage.setItem('kv.musicPaused','yes');localStorage.setItem('kv.boosts','on')
    window.glasses=[];window.swarms=[]
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...rest){
      const c=get.call(this,type,...rest)
      if(type==='webgl2'&&c&&!window.glasses.includes(c))window.glasses.push(c)
      // Only the layer of the swarm asks for premultiplied colours by name.
      if(type==='webgl2'&&c&&rest[0]?.premultipliedAlpha&&!window.swarms.includes(c))window.swarms.push(c)
      return c
    }
  })
  await p.route('**/match.js*',async r=>r.fulfill({contentType:'text/javascript',body:openMatch(await (await r.fetch()).text())}))
  await p.goto(url);await p.click('#play');await p.click('#last');await p.click('#begin');await p.click('#action')
  await p.waitForFunction(()=>window.match?.ticks>40)
  return p
}
// Which share of the viruses shows its bright centre, and how bright is the field?
const look=p=>p.evaluate(()=>{
  const f=document.getElementById('field'),d=f.getContext('2d').getImageData(0,0,f.width,f.height).data,k=f.width/match.w
  const at=(x,y)=>{const i=4*(Math.round(y*k)*f.width+Math.round(x*k));return d[i]+d[i+1]+d[i+2]}
  let seen=0,light=0
  for(const u of match.units)if(Math.max(at(u.x-1,u.y-1),at(u.x,u.y),at(u.x-1.5,u.y-1.5))>330)seen++
  for(let i=0;i<d.length;i+=400)light+=d[i]+d[i+1]+d[i+2]
  return {seen:seen/match.units.length,light:light/(d.length/400)}
})
const pause=ms=>new Promise(done=>setTimeout(done,ms))
try{
  // Lose the lens after the camera saw the blast but before the last pass.
  // paintBoost checks the lens again and the replacement can be unavailable.
  const interrupted=await play()
  const fallback=await interrupted.evaluate(async()=>{
    const {blastsOf,prepareBlasts,paintBlasts}=await import('./blast.js')
    const c=document.getElementById('field').getContext('2d')
    const original=c.canvas.toDataURL(),view=c.getTransform()
    match.boosts.blasts.push({kind:'biobomb',from:match.ticks,owner:0,x:50,y:80,front:0,victims:[]})
    const selected=blastsOf(match)
    for(const gl of window.glasses)gl.getExtension('WEBGL_lose_context')?.loseContext()
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args)
    }
    const ready=prepareBlasts(),drawn=paintBlasts(c,match,selected)
    return [selected.length,ready,drawn.list.length,drawn.view.a===view.a,c.canvas.toDataURL()===original]
  })
  await interrupted.close()
  assert.deepEqual(fallback,[1,false,0,true,true],'plain field survives a failed lens replacement')
  const p=await play(),before=await look(p)
  assert.ok(before.seen>.6,'viruses are seen '+JSON.stringify(before))
  // One context after the other disappears right before a frame of the pause.
  await p.evaluate(()=>{for(const gl of window.glasses)gl.getExtension('WEBGL_lose_context')?.loseContext();document.getElementById('pause').click()})
  const still=await look(p)
  // One new context for a lost one, also when the event arrives after the frame.
  const again=await p.evaluate(async()=>{
    const alive=()=>window.swarms.filter(gl=>!gl.isContextLost()),frames=async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)}
    document.getElementById('action').click();await frames(20)
    const before=window.swarms.length,lost=alive()
    for(const gl of lost)gl.getExtension('WEBGL_lose_context').loseContext()
    // The pause draws at once, before the browser reports the loss.
    document.getElementById('pause').click();await new Promise(done=>setTimeout(done,150))
    document.getElementById('action').click();await frames(20)
    document.getElementById('pause').click()
    return {lost:lost.length,opened:window.swarms.length-before,alive:alive().length}
  })
  assert.deepEqual(again,{lost:1,opened:1,alive:1},'one new context for a lost one '+JSON.stringify(again))
  assert.ok(still.seen>.6&&still.light>.7*before.light,'the paused picture keeps its viruses '+JSON.stringify(still))
  await p.click('#action');await pause(300)
  // The lens of a bomb is lost in the middle of the blast.
  const blast=await p.evaluate(async()=>{
    const u=match.units.find(u=>u.team===0)
    match.boosts.item={kind:'biobomb',x:u.x,y:u.y,until:match.ticks+600}
    for(let i=0;i<120&&!match.boosts.blasts.length;i++)await new Promise(requestAnimationFrame)
    for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)
    for(const gl of window.glasses)gl.getExtension('WEBGL_lose_context')?.loseContext()
    const f=document.getElementById('field'),c=f.getContext('2d'),light=[]
    for(let n=0;n<6;n++){
      await new Promise(requestAnimationFrame)
      const d=c.getImageData(0,0,f.width,f.height).data
      let sum=0;for(let i=0;i<d.length;i+=400)sum+=d[i]+d[i+1]+d[i+2]
      light.push(sum/(d.length/400))
    }
    return light
  })
  assert.ok(Math.min(...blast)>.5*before.light,'no black frame in a blast '+blast.map(Math.round))
  await pause(1900)
  if(!WEBKIT){
    // The whole graphics process of this browser ends, twice, the second time in a pause.
    const crash=async()=>{const s=await browser.newBrowserCDPSession();await s.send('Browser.crashGpuProcess').catch(()=>{});await s.detach().catch(()=>{})}
    await crash();await p.waitForFunction(()=>document.getElementById('field').getContext('2d').isContextLost?.()===false);await pause(2500)
    const after=await look(p)
    assert.ok(after.seen>.6&&after.light>.7*before.light,'back in the running match '+JSON.stringify({before,after}))
    await p.click('#pause');await crash();await pause(3000)
    const paused=await look(p)
    assert.ok(paused.seen>.6&&paused.light>.7*before.light,'back in a pause '+JSON.stringify(paused))
    await p.click('#back');await crash();await pause(2500)
    const menu=await p.evaluate(()=>{const f=document.getElementById('field'),d=f.getContext('2d').getImageData(0,0,f.width,f.height).data;let s=0;for(let i=0;i<d.length;i+=400)s+=d[i]+d[i+1]+d[i+2];return s/(d.length/400)})
    assert.ok(menu>60,'the menu is painted again '+menu)
    // The pictures of the help stand on canvases of their own.
    const ink=()=>p.evaluate(()=>[...document.querySelectorAll('#overlay canvas')].filter(c=>c.offsetWidth).map(c=>{
      const x=document.createElement('canvas').getContext('2d');x.canvas.width=c.width;x.canvas.height=c.height;x.drawImage(c,0,0)
      const d=x.getImageData(0,0,c.width,c.height).data;let lit=0;for(let i=3;i<d.length;i+=4)lit+=d[i]>8;return lit/(d.length/4)}))
    await p.click('#help')
    for(const tab of ['helpModes','helpBoosts']){
      await p.click('#'+tab);await pause(300)
      const full=await ink();await crash();await pause(2000)
      const back=await ink()
      assert.ok(full.length&&back.length===full.length&&back.every((v,i)=>v>.8*full[i]),tab+' has its pictures again '+JSON.stringify({full,back}))
    }
  }
  await p.close()
  // With reduced motion the sparks of Caffeine still trail behind each virus.
  const calm=await play({reducedMotion:'reduce'}),ahead=await calm.evaluate(async()=>{
    const {paintSparks}=await import('./auras.js'),{flag}=await import('./match.js'),m=match,u=m.units.find(u=>u.team===0)
    const send=(x,y)=>{for(const f of [...m.players[0].flags])flag(m,0,f);flag(m,0,{x,y})}
    m.boosts.effects[0].rush={kind:'rush',owner:0,x:u.x,y:u.y,start:m.ticks,from:m.ticks,until:m.ticks+3000}
    // First to the right, then back to the left. The sparks have to follow.
    send(m.w-40,m.h/2);for(let i=0;i<150;i++)await new Promise(requestAnimationFrame)
    send(40,m.h/2);for(let i=0;i<240;i++)await new Promise(requestAnimationFrame)
    let wrong=0,all=0
    for(const v of m.units)if(v.team===0&&Math.hypot(v.vx,v.vy)>14){
      let x=0,y=0,n=0
      paintSparks({save(){},restore(){},drawImage(image,left,top,w,h){x+=left+w/2-v.x;y+=top+h/2-v.y;n++}},[v],m.boosts.effects,0,m.ticks)
      all++;if(!n||x*v.vx+y*v.vy>0)wrong++
    }
    return {wrong,all}
  })
  assert.ok(ahead.all>5&&ahead.wrong<=.1*ahead.all,'sparks point backwards '+JSON.stringify(ahead))
  assert.deepEqual(errors,[])
  console.log(WEBKIT?'WebKit: lost contexts, blast and reduced motion passed':'Lost contexts, a blast, three ends of the graphics process and reduced motion passed')
}finally{await browser.close();server.close()}
