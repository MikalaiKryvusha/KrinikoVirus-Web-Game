import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {serve} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url),{chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch({args:['--enable-gpu','--use-angle=d3d11']})
try{
  for(const hz of [30,60,120]){
    const p=await browser.newPage({viewport:{width:853,height:533},hasTouch:true,locale:'ru-RU',acceptDownloads:true})
    await p.addInitScript(hz=>{
      localStorage.setItem('kv.fps',String(hz));localStorage.setItem('kv.musicPaused','yes')
      const raf=requestAnimationFrame
      window.requestAnimationFrame=f=>f.name==='frame'?(window.advance=f,1):raf(f)
    },hz)
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=ru')
    for(const id of ['settings','benchSettings','benchStart'])await p.tap('#'+id)
    const result=await p.evaluate(async hz=>{
      const {LOUD_MOMENTS}=await import('./paint.js')
      for(let i=0;i<LOUD_MOMENTS;i++)advance(500+i*1000/hz)
      for(let i=0;i<=18*hz+1;i++){
        advance(5000+i*1000/hz)
        if(i%60===0)await new Promise(r=>setTimeout(r,0))
      }
      return !document.getElementById('benchResult').hidden
    },hz)
    assert.ok(result)
    const [file]=await Promise.all([p.waitForEvent('download'),p.tap('#benchCSV')])
    const rows=readFileSync(await file.path(),'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(',').map(Number))
    const events=rows.filter((r,i)=>!i||rows[i-1][8]!==r[8]).map(r=>[r[1],r[7],r[8]])
    console.log(hz,rows.length,events)
    assert.equal(rows.length,hz*18)
    assert.deepEqual(events.map(r=>r[2]),[0,2,0,1,0])
    assert.equal(events[1][0],6500)
    assert.equal(events[3][0],15500)
    assert.ok(rows.find((r,i)=>r[8]===1&&rows[i-1][7]-r[7]>200))
    await p.close()
  }
}finally{await browser.close();server.close()}