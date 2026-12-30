// Click the flag where the player sees it, even mid-animation.
// [TESTED: 2026-12-30 · testcases/reports/2026-12-30_301.md]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {openMatch} from '../design/stage.mjs'
const require=createRequire(import.meta.url)
const engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch()
const errors=[]
async function trial(touch){
  const p=await browser.newPage({viewport:{width:1264,height:790},hasTouch:touch,isMobile:touch})
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(touch=>{
    // Playwright's Windows WebKit can dispatch touches but advertises zero slots.
    if(touch&&!navigator.maxTouchPoints)Object.defineProperty(navigator,'maxTouchPoints',{value:1})
    Date.now=()=>11
    localStorage.setItem('kv.musicPaused','yes')
    localStorage.setItem('kv.boosts','on')
    localStorage.setItem('kv.fps','120')
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.advance=f,1):raf(f)
    let now=performance.now()
    window.run=(n,dt=1000/60)=>{for(let i=0;i<n;i++)advance(now+=dt)}
    const send=WebGL2RenderingContext.prototype.bufferSubData
    WebGL2RenderingContext.prototype.bufferSubData=function(target,offset,list,...rest){
      if(list instanceof Float32Array)window.firstX=list[0]+list[2]/2
      return send.call(this,target,offset,list,...rest)
    }
  },touch)
  await p.route('**/match.js*',async r=>r.fulfill({contentType:'text/javascript',body:openMatch(await (await r.fetch()).text())}))
  await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=en')
  if(!touch){
    // Measure the camera away from the three crests, at an exact age. The
    // last position verifies that the early impulse does not add a late kick.
    const trace=await p.evaluate(async()=>{
      const {paintBlasts}=await import('./blast.js')
      const f=document.createElement('canvas');f.width=1264;f.height=790
      const c=f.getContext('2d',{alpha:false})
      const blast={x:435,y:212,from:25,kind:'wave',owner:0}
      const m={players:[{color:1}],boosts:{blasts:[blast]}}
      return [0,2,6,12,60].map(age=>{
        m.ticks=blast.from+age
        c.fillStyle='black';c.fillRect(0,0,f.width,f.height)
        c.fillStyle='white';c.fillRect(1050,465,20,20)
        paintBlasts(c,m)
        const px=c.getImageData(980,400,260,200).data
        let sum=0,n=0
        for(let i=0;i<px.length;i+=4)if(px[i+1]>200){sum+=980+i/4%260+.5;n++}
        return Math.round(sum/n)
      })
    })
    console.log('Push camera at 0, 2, 6, 12 and 60 ticks',trace)
    // Build 329 displaced the sample by 37 px on tick two. Expect 6–13
    // additional pixels, then the original return at ticks 12 and 60.
    assert.equal(trace[0],1060)
    assert.ok(trace[1]>=1103&&trace[1]<=1110,'early pull '+trace)
    assert.ok(trace[2]>trace[1]&&Math.abs(trace[3]-1100)<=2&&Math.abs(trace[4]-1068)<=2,'return '+trace)
    // At the right edge a returning Push samples the reflected texture.
    // A visible mark and the inverse pointer transform must agree.
    const reflected=await p.evaluate(async()=>{
      const {paintBlasts,blastPoint}=await import('./blast.js')
      const f=document.createElement('canvas');f.width=1280;f.height=781
      const c=f.getContext('2d',{alpha:false})
      c.fillStyle='black';c.fillRect(0,0,f.width,f.height)
      c.fillStyle='white';c.fillRect(1228,415,9,9)
      const wave={x:155,y:240,from:101,kind:'wave',owner:0}
      const frame=paintBlasts(c,{ticks:117,players:[{color:1}],boosts:{blasts:[wave]}})
      return {green:c.getImageData(1275,400,1,1).data[1],point:blastPoint(frame,1275.5,400.5)}
    })
    console.log('Reflected mark',reflected)
    assert.ok(reflected.green>200&&Math.hypot(reflected.point.x-1232,reflected.point.y-419)<1)
  }
  for(const name of ['play','last','begin','action']){
    if(name==='begin')await p.selectOption('#control0',touch?'touch':'mouse')
    await p[touch?'tap':'click']('#'+name)
  }
  await p.evaluate(()=>{
    for(const q of match.players){q.role='manual';q.flags=[]}
    run(24)
    // Keep both swarms clear of the flag. Only the player colour in the
    // right-hand patch belongs to the cloth. Read its centre from the canvas.
    for(const u of match.units){u.x*=.45;u.y*=.45}
    window.flags=match.players[0].flags
    window.readCloth=()=>{
      const field=document.getElementById('field')
      const d=field.getContext('2d').getImageData(980,360,260,235).data
      let n=0,x=0,y=0
      for(let i=0;i<d.length;i+=4)if(d[i+1]>145&&d[i+1]-d[i]>65&&d[i+2]-d[i]>55){
        x+=(i/4)%260;y+=Math.floor(i/4/260);n++
      }
      if(n<50)throw Error('Missing flag pixels: '+n)
      return [980+Math.round(x/n),360+Math.round(y/n)]
    }
    flags.push({x:1054,y:497});run(1)
  })
  const click=async point=>{
    if(!touch)return p.mouse.click(...point)
    await p.evaluate(()=>{
      window.released=false
      document.querySelector('#field').addEventListener('pointerup',()=>{window.released=true},{once:true})
    })
    await p.touchscreen.tap(...point)
    await p.waitForFunction(()=>window.released,null,{timeout:3000})
  }
  const count=()=>p.evaluate(()=>flags.length)
  const still=await p.evaluate(()=>readCloth())
  await click(still)
  assert.equal(await count(),0,'steady cloth')
  const bent=await p.evaluate(()=>{
    flags.push({x:1054,y:497})
    // At an odd tick the lens leans away from the pole.
    if(match.ticks%2===0)run(1)
    match.boosts.blasts.push({kind:'wave',x:435,y:212,from:match.ticks,owner:1,victims:[],front:0})
    run(7)
    return readCloth()
  })
  await click(bent)
  const remain=await count()
  console.log(touch?'Touch':'Mouse',{still,bent,remain})
  if(Math.hypot(bent[0]-still[0],bent[1]-still[1])<40)errors.push('expected displacement')
  if(!touch){
    const facing=await p.evaluate(()=>{
      match.boosts.blasts=[]
      flags.length=0
      let stamp=performance.now()
      performance.now=()=>stamp
      match.players[1].flags.push({x:601,y:300})
      run(1)
      flags.push({x:607,y:300});run(1)
      match.players[1].flags.length=0
      stamp+=16;run(1)
      return [...document.querySelector('#field').getContext('2d').getImageData(585,273,1,1).data]
    })
    await click([585,273])
    const turning=await count()
    console.log('Turning cloth',facing,turning)
    assert.ok(facing[1]>facing[0]+40,'visible cloth under the pointer')
    const old=await p.evaluate(()=>match.w)
    await p.setViewportSize({width:1371,height:729})
    await p.waitForFunction(w=>match.w!==w,old)
    const offset=await p.evaluate(()=>{
      window.firstX=null
      run(1,1000/120)
      if(firstX===null)throw Error('No sprite after resize')
      return Math.abs(firstX-match.units[0].x)
    })
    console.log('First frame after resize',offset)
    errors.push(...[turning&&'turn',offset>1&&'resize'].filter(Boolean))
  }
  if(remain)errors.push(touch?'touch lens':'mouse lens')
  await p.close()
}
try{
  await trial(false)
  await trial(true)
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
