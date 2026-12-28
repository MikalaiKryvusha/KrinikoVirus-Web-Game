import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const browser=await chromium.launch()
try{
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,locale:'ru-RU'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:'+server.address().port+'/')
  await p.waitForSelector('#play')
  // Sample both colony positions without depending on the music overlay.
  const sample=()=>p.locator('#field').evaluate(canvas=>{
    const c=canvas.getContext('2d')
    return [[.08,.64],[.92,.36]].map(([x,y])=>{
      const {data}=c.getImageData(x*canvas.width-16,y*canvas.height-16,32,32)
      return data.reduce((s,n,i)=>s+n*(i+1),0)
    })
  })
  const check=async moving=>{
    await p.waitForTimeout(500)
    const before=await sample()
    const box=await p.locator('#play').boundingBox()
    await p.waitForTimeout(850)
    const after=await sample()
    assert.deepEqual(await p.locator('#play').boundingBox(),box)
    assert.deepEqual(before.map((n,i)=>n!==after[i]),[moving,moving])
  }
  await check(true)
  if(process.argv.includes('--capture'))await p.screenshot({path:'.work/moving-menu.png'})
  await p.emulateMedia({reducedMotion:'reduce'})
  await check(false)
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.setViewportSize({width:390,height:844})
  await check(true)
  await p.tap('#settings')
  await check(false)
  await p.tap('#done')
  await p.tap('#play')
  await p.tap('#time')
  await p.tap('#begin')
  await p.tap('#action')
  await p.tap('#pause')
  await check(false)
  await p.tap('#back')
  await check(true)
  assert.deepEqual(errors,[])
  console.log('Both menu edges move, controls stay fixed. Reduced motion, rotation, settings, pause and return passed.')
}finally{await browser.close();server.close()}
