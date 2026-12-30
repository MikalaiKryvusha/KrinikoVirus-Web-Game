// Compare the numeric inputs to the VFX shader against the released
// calculation, including a change from four simultaneous effects to one.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url),engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch()
try{
  const p=await browser.newPage()
  await p.goto('http://127.0.0.1:'+server.address().port+'/')
  await p.waitForSelector('#play')
  const proof=await p.evaluate(async()=>{
    const {blastsOf,paintBlasts,blastContext}=await import('./blast.js')
    const {palette}=await import('./match.js')
    const f=document.createElement('canvas');f.width=320;f.height=180
    const c=f.getContext('2d',{alpha:false})
    c.setTransform(.75,0,0,.75,12,16)
    const events=palette.map((color,i)=>({kind:i%2?'wave':'biobomb',owner:i,x:80+i*20,y:90+i*.25,from:90+i}))
    const m={ticks:106,players:palette.map((_,i)=>({color:i+1})),boosts:{blasts:events}}
    const buffers=new Set(),values=[],mismatches=[]
    const gl=blastsOf(m).length&&blastContext()
    for(const name of ['uniform1fv','uniform4fv']){
      const actual=gl[name]
      gl[name]=function(location,data,first=0,len=data.length){
        buffers.add(data);values.push(Array.from(new Float32Array(data).slice(first,first+len)))
        return actual.apply(this,arguments)
      }
    }
    for(const i of [1,2,3,4,5,6,7,8,1]){
      m.boosts.blasts=events.slice(0,i)
      const list=blastsOf(m,.5),view=c.getTransform()
      const expected=[list.map(b=>b.pull),
        list.flatMap(b=>[b.x*view.a+view.e,b.y*view.d+view.f,b.age,Number(b.kind==='biobomb')]),
        list.flatMap(b=>[...[1,3,5].map(j=>parseInt(palette[b.owner].slice(j,j+2),16)/255),b.from%97])]
      paintBlasts(c,m,list)
      if(JSON.stringify(values.splice(0))!==JSON.stringify(expected.map(v=>Array.from(new Float32Array(v)))))mismatches.push(i)
    }
    return {buffers:buffers.size,mismatches,error:gl.getError()}
  })
  console.log('Nine frames of overlapping blasts',proof)
  assert.deepEqual(proof,{buffers:3,mismatches:[],error:0})
}finally{await browser.close();server.close()}
