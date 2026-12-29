// Field proportions across rotation, browser bars and fullscreen. See bug 48.
// Reads the transform of real sprite draws and taps through the real layout.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch()
const url='http://127.0.0.1:'+server.address().port+'/?lang=ru'
const errors=[]
const shapes=[['fullscreen',1280,800],['portrait bars',800,1200],['portrait fullscreen',800,1280],
  ['landscape bars',1280,690],['phone landscape',844,390],['phone portrait',390,844],['window again',1280,720]]
// A room keeps the field of its host, so only there a margin can remain.
// `shared` freezes the field in the same way without a second player.
async function open(width,height,shared=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>errors.push(e.message))
  if(shared)await p.route('**/main.js*',async route=>{
    const response=await route.fetch(),source=await response.text(),frozen=source.replace(/reshapeField\(m,\.\.\.fieldSize\(\)\)/,'0')
    assert.notEqual(frozen,source)
    await route.fulfill({response,body:frozen})
  })
  await p.addInitScript(()=>{
    localStorage.setItem('kv.musicPaused','yes')
    const draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(...a){
      if(this.canvas.id==='field' && a.length===5){
        const t=this.getTransform()
        if(a[3]>600){window.sheet=[a[1]*t.a+t.e,a[2]*t.d+t.f,a[3]*t.a,a[4]*t.d];window.view=t;window.scale=[t.a,t.d]}
      }
      return draw.apply(this,a)
    }
    // The first virus in the list for the graphics card, under the same view.
    const send=WebGL2RenderingContext.prototype.bufferSubData
    WebGL2RenderingContext.prototype.bufferSubData=function(target,offset,list,...rest){
      if(list instanceof Float32Array&&window.view){const t=window.view;window.sprite=[(list[0]+list[2]/2)*t.a+t.e,(list[1]+list[3]/2)*t.d+t.f]}
      return send.call(this,target,offset,list,...rest)
    }
    // Watch where the base of a flag lands on the canvas.
    const translate=CanvasRenderingContext2D.prototype.translate
    CanvasRenderingContext2D.prototype.translate=function(x,y){
      translate.call(this,x,y)
      if(this.canvas.id==='field'){const t=this.getTransform();(window.poles??=[]).push([t.e,t.f]);if(poles.length>12)poles.shift()}
    }
  })
  await p.goto(url)
  await p.waitForSelector('#play')
  return p
}
const setup=async(p,mode='last')=>{await p.click('#play');await p.click('#'+mode);await p.click('#begin')}
// Convert a fraction of the landscape stage to viewport coordinates.
const spot=(p,x,y)=>p.evaluate(([x,y])=>{
  const r=document.querySelector('#field').getBoundingClientRect()
  return innerHeight>innerWidth?[r.right-y*r.width,r.top+x*r.height]:[r.left+x*r.width,r.top+y*r.height]
},[x,y])
async function check(p,name){
  await p.waitForTimeout(260)
  const r=await p.evaluate(()=>{
    const f=document.querySelector('#field')
    return {scale,sheet,canvas:[f.width,f.height],css:[f.clientWidth,f.clientHeight],view:[innerWidth,innerHeight]}
  })
  assert.ok(Math.abs(r.scale[0]/r.scale[1]-1)<.002,name+' stretch '+r.scale)
  assert.deepEqual(r.css,[Math.max(...r.view),Math.min(...r.view)],name+' fills the screen')
  assert.ok(Math.abs(r.canvas[0]/r.canvas[1]-r.css[0]/r.css[1])<.01,name+' canvas ratio')
  // The backdrop covers every pixel, so no trail or blank strip remains.
  assert.ok(r.sheet[0]<=.01 && r.sheet[1]<=.01 && r.sheet[0]+r.sheet[2]>=r.canvas[0]-.01 && r.sheet[1]+r.sheet[3]>=r.canvas[1]-.01,name+' '+r.sheet)
  return r
}
// The backdrop is drawn past the field exactly by the margins. In a local
// match there are none, whatever happened to the screen. See bug 66.
function fills(r,name){
  const scale=Math.sqrt(r.canvas[0]*r.canvas[1]/1e6)
  assert.ok(Math.abs(r.scale[0]/scale-1)<.004,name+' leaves a margin, scale '+r.scale+' instead of '+scale)
}
// Tap an empty place and compare it with the pole that was drawn.
async function tapFlag(p,name,x,y){
  const [cx,cy]=await spot(p,x,y)
  await p.evaluate(()=>{window.poles=[]})
  await p.touchscreen.tap(cx,cy)
  await p.waitForTimeout(120)
  const near=await p.evaluate(([x,y])=>{
    const f=document.querySelector('#field')
    return Math.min(...poles.map(([a,b])=>Math.hypot(a*f.clientWidth/f.width-x*f.clientWidth,b*f.clientHeight/f.height-y*f.clientHeight)))
  },[x,y])
  assert.ok(near<1.5,name+' flag missed the finger by '+near)
  await p.touchscreen.tap(cx,cy)
  await p.waitForTimeout(60)
}
try{
  const p=await open(1280,720)
  await setup(p)
  await p.click('#action')
  fills(await check(p,'window'),'window')
  for(const [name,width,height] of shapes){
    await p.setViewportSize({width,height})
    const r=await check(p,name),{scale}=r
    fills(r,name)
    // Away from the middle too, a wrong margin shows only there.
    for(const [x,y] of [[.5,.47],[.27,.6],[.73,.62]])await tapFlag(p,name,x,y)
    console.log(name.padEnd(20),'scale',scale[0].toFixed(3),scale[1].toFixed(3))
  }
  await p.close()
  // A tap in the margin of a shared field belongs to nobody.
  const g=await open(1280,720,true)
  await setup(g)
  await g.click('#action')
  await g.setViewportSize({width:1280,height:1000})
  await check(g,'tall')
  // The opponent keeps its own flag. Look only at the column under the finger.
  const column=()=>g.evaluate(()=>{
    const f=document.querySelector('#field')
    return poles.filter(([x])=>Math.abs(x/f.width-.5)<.003).length
  })
  await g.evaluate(()=>{window.poles=[]})
  await g.touchscreen.tap(...await spot(g,.5,.05))
  await g.waitForTimeout(150)
  assert.equal(await column(),0,'no flag in the margin')
  await g.touchscreen.tap(...await spot(g,.5,.5))
  await g.waitForTimeout(150)
  assert.ok(await column()>0,'the same column accepts a flag inside the field')
  if(process.argv.includes('--capture'))await g.screenshot({path:'.work/viewport-margin.png'})
  await g.close()

  // Before START the offline field takes the new shape and keeps its seed.
  const q=await open(1280,720)
  await setup(q,'time')
  await q.setViewportSize({width:1280,height:800})
  await q.waitForTimeout(200)
  assert.equal(await q.getAttribute('#stage','data-state'),'brief')
  await q.click('#action')
  let r=await check(q,'reshaped before START')
  assert.ok(Math.abs(r.sheet[0])<1 && Math.abs(r.sheet[1])<1)
  assert.ok(Math.abs(r.scale[0]-Math.sqrt(1280*800/1e6))<.002,'fills the screen without margins')
  await q.close()

  // Bug 51. The compact player keeps its full design beside four colonies.
  const k=await open(1280,800)
  await k.click('#play');await k.click('#last')
  for(const i of [2,3])await k.selectOption('#slot'+i,'ai')
  await k.click('#begin');await k.click('#action')
  for(const [width,height] of [[1280,800],[1065,665],[665,1065],[960,540],[844,390],[390,844],[568,320]]){
    await k.setViewportSize({width,height})
    await k.waitForTimeout(120)
    if(await k.evaluate(()=>document.querySelector('#player').inert))await k.keyboard.press('m')
    await k.waitForSelector('#player[data-size=small]:not([inert])')
    await k.waitForTimeout(560)
    const card=await k.evaluate(()=>{
      const el=document.querySelector('#player'),box=el.getBoundingClientRect()
      const seen=s=>[...el.querySelectorAll(s)].filter(n=>n.offsetWidth>0 && n.offsetHeight>0).length
      return {width:el.offsetWidth,height:el.offsetHeight,stars:seen('#cardStars button'),skip:seen('#skip'),title:seen('#trackTitle'),
        inside:box.left>=0 && box.top>=0 && box.right<=innerWidth && box.bottom<=innerHeight}
    })
    assert.deepEqual(card,{width:390,height:108,stars:5,skip:1,title:1,inside:true},'player at '+width+'×'+height)
    if(process.argv.includes('--capture') && width===1065)await k.screenshot({path:'.work/viewport-player.png'})
  }
  await k.close()

  // Real fullscreen, in and out, through the game's own button.
  const f=await open(1000,700)
  await setup(f)
  await f.click('#action')
  for(let i=0;i<2;i++){
    await f.click('#fullscreen')
    await f.waitForTimeout(250)
    fills(await check(f,'fullscreen button '+i),'fullscreen button '+i)
  }
  await f.close()

  // A rematch from the scoreboard has another shape on an unchanged canvas.
  const s=await browser.newPage({viewport:{width:1280,height:720}})
  s.setDefaultTimeout(6000)
  s.on('pageerror',e=>errors.push(e.message))
  await s.addInitScript(()=>{
    localStorage.setItem('kv.musicPaused','yes')
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.frame=f,1):raf(f)
    window.runFrames=n=>{let t=performance.now();for(let i=0;i<n;i++)window.frame(t+=100)}
    const draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(...a){
      if(this.canvas.id==='field' && a.length===5){
        const t=this.getTransform()
        if(a[3]>600){window.sheet=[a[1]*t.a+t.e,a[2]*t.d+t.f,a[3]*t.a,a[4]*t.d];window.scale=[t.a,t.d]}
      }
      return draw.apply(this,a)
    }
  })
  await s.goto(url)
  await setup(s,'survival')
  await s.click('#action')
  await s.evaluate(()=>runFrames(3))
  await s.setViewportSize({width:1280,height:800})
  await s.waitForTimeout(200)
  for(let i=0;i<7 && await s.getAttribute('#stage','data-state')==='play';i++)await s.evaluate(()=>runFrames(600))
  assert.notEqual(await s.getAttribute('#stage','data-state'),'play')
  await s.click('#action')
  assert.equal(await s.getAttribute('#stage','data-state'),'brief')
  await s.click('#action')
  await s.evaluate(()=>runFrames(3))
  r=await check(s,'rematch')
  assert.ok(Math.abs(r.scale[0]-Math.sqrt(1280*800/1e6))<.002,'rematch fills the screen, scale '+r.scale)
  assert.deepEqual(errors,[])
  console.log('Fullscreen, START reshape and rematch keep one scale')
}finally{
  await browser.close()
  server.close()
}
