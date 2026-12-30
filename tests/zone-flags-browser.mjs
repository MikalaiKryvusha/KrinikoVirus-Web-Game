// Check the base and the painted pole, then remove the flag by its cloth.
// The game uses the same geometry for AI and player flags.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url),engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const engine=process.argv.includes('--webkit')?'webkit':'chromium'
const server=await serve(),browser=await engines[engine].launch()
try{
  for(const [width,height,touch] of [[1280,760,false],[853,533,true],[568,320,true]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?3:1})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(touch=>{
      // The Windows WebKit driver dispatches touch but advertises no slots.
      if(touch&&!navigator.maxTouchPoints)Object.defineProperty(navigator,'maxTouchPoints',{value:1})
      localStorage.setItem('kv.musicPaused','yes')
    },touch)
    await p.route('**/match.js*',async r=>{
      const response=await r.fetch()
      await r.fulfill({response,body:(await response.text()).replace('const m={w,h,mode,limitSeconds','const m=globalThis.match={w,h,mode,limitSeconds')})
    })
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=ru')
    for(const id of ['play','domination','begin','action'])await p.click('#'+id)
    const tap=async(x,y)=>{
      if(!touch)return p.mouse.click(x,y)
      await p.evaluate(()=>{
        window.released=false
        document.querySelector('#field').addEventListener('pointerup',()=>{window.released=true},{once:true})
      })
      await p.touchscreen.tap(x,y)
      await p.waitForFunction(()=>window.released)
    }
    const spots=await p.evaluate(async()=>{
      const {fitField}=await import('./paint.js')
      const s=fitField(match,innerWidth,innerHeight).scale
      return match.objective.points.map((q,i)=>({x:(q.x+i*14)*s,y:q.y*s,s}))
    })
    for(const {x,y} of spots)await tap(x,y)
    await p.waitForTimeout(300)
    const marks=await p.evaluate(async()=>{
      const {flagGeometry}=await import('./paint.js')
      const field=document.querySelector('#field'),c=field.getContext('2d')
      return match.players[0].flags.map(f=>{
        const gfx=flagGeometry(f,match,innerWidth,innerHeight)
        const x=Math.round(f.x*field.width/match.w),y=Math.round((f.y-4)*field.height/match.h)
        const ink=c.getImageData(x-2,y-2,5,5).data
        let bright=0
        for(let i=0;i<ink.length;i+=4)if(ink[i]>150&&ink[i+1]>180&&ink[i+2]>180)bright++
        return [gfx.x-f.x,gfx.y-f.y,bright]
      })
    })
    assert.equal(marks.length,2)
    assert.ok(marks.every(([dx,dy,ink])=>dx===0&&dy===0&&ink>0),JSON.stringify(marks))
    if(process.argv.includes('--capture'))await p.screenshot({path:'.work/d311/'+engine+width+'.png',scale:'css'})
    for(const {x,y,s} of spots)await tap(x+14*s,y-27*s)
    assert.equal(await p.evaluate(()=>match.players[0].flags.length),0)
    assert.deepEqual(errors,[])
    console.log(engine,width,'painted at both planted bases, cloth removes both',marks)
    await p.close()
  }
}finally{await browser.close();server.close()}
