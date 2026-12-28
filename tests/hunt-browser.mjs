// A real one-minute Hunt, driven by one click and the standard frame loop.
// Use --public after deployment. No simulation state is injected.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {serve} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const live=process.argv.includes('--public')
const server=live?null:await serve()
const url=live?'https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/':'http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
async function play(offline,lang){
  const p=await browser.newPage({viewport:{width:960,height:540},locale:lang,offline})
  p.setDefaultTimeout(18000)
  p.on('pageerror',err=>errors.push(err.message))
  await p.addInitScript(()=>{
    localStorage.setItem('kv.musicPaused','yes')
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=fn=>fn.name==='frame'?(window.nextFrame=fn,1):raf(fn)
    let t
    window.runFrames=n=>{
      t??=performance.now()+200
      for(let i=0;i<n&&document.querySelector('#stage').dataset.state==='play';i++){
        window.nextFrame(t)
        t+=100
      }
    }
  })
  const label=(live?'live':offline?'offline':'local')+'-'+lang
  await p.goto(offline?pathToFileURL(resolve('dist/Krinik-O-Virus.html')).href:url+'?lang='+lang)
  await p.click('#play')
  assert.equal(await p.locator('#modes button').count(),7)
  const shot=async n=>p.screenshot({path:'.work/hunt-'+label+'-'+n+'.png'})
  await p.waitForTimeout(320)
  await shot('menu')
  await p.click('#hunt')
  await p.selectOption('#minutes','1')
  await p.evaluate(()=>{window.realNow=Date.now;Date.now=()=>101})
  await p.click('#begin')
  await p.evaluate(()=>Date.now=window.realNow)
  assert.ok((await p.innerText('#winRule')).includes(lang==='ru'?'Королев':'Queen'))
  const advance=n=>p.evaluate(n=>window.runFrames(n),n)
  const owner=()=>p.getAttribute('#hud .hunter .tallyPoints','id')
  const score=()=>p.locator('#hud .tallyPoints').allTextContents()
  assert.equal(await owner(),'points1')
  await p.click('#action')
  await advance(5)
  await p.mouse.click(480,270)
  await p.mouse.move(520,510)
  await advance(130)
  await shot('before')
  await advance(78)
  await shot('after')
  assert.equal(await owner(),'points0')
  const first=await score()
  await advance(58)
  const later=await score()
  assert.equal(first[1],later[1])
  assert.notEqual(first[0],later[0])
  for(let i=0;i<8;i++)await advance(60)
  await p.waitForSelector('#stage[data-state=win]')
  const kills=await p.locator('#kills0,#kills1').allTextContents()
  const summary=await p.innerText('#stats small')
  assert.deepEqual(kills,['62','62'])
  assert.ok(summary.includes('1 · 47')&&summary.includes('2 · 15'),summary)
  console.log(label,'2 → 1',first,later,'kills',kills,summary)
  await p.waitForTimeout(350)
  await shot('end')
  await p.click('#action')
  await p.waitForSelector('#stage[data-state=brief]')
  assert.equal(await p.locator('.hunter').count(),1)
  assert.ok((await score()).every(s=>s.endsWith('0')))
  await p.close()
}
try{
  await play(false,'ru')
  if(!live)await play(true,'en')
  assert.deepEqual(errors,[])
}finally{await browser.close();server?.close()}
