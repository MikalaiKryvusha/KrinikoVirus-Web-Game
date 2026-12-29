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
  const owner=()=>p.evaluate(()=>document.querySelector('#hud .hunter .tallyPoints')?.id??null)
  const score=()=>p.locator('#hud .tallyPoints').allTextContents()
  assert.equal(await owner(),null)
  await p.click('#action')
  await advance(5)
  await shot('dna')
  assert.equal(await owner(),null)
  await p.mouse.click(480,270)
  await p.mouse.move(520,510)
  // Follow the events, not a fixed second. The path of the swarms changes
  // with every tuning of the computer player.
  const points=async()=>(await score()).map(text=>Number(text.replace(/\D/g,'')))
  for(let i=0;i<320&&!await owner();i++)await advance(1)
  assert.ok(await owner(),'a virus collected the DNA')
  await shot('before')
  let changes=0,last=await owner(),before=await points()
  for(let i=0;i<240&&changes<1;i++){
    await advance(2)
    const now=await owner(),after=await points()
    if(now!==last)changes++
    // Only the Hunter earns points, and its score carries the crown.
    else for(const k of [0,1])if('points'+k!==last)assert.equal(after[k],before[k],'only the Hunter scores')
    last=now;before=after
  }
  assert.equal(changes,1,'the Hunter role changed hands')
  assert.equal(await p.locator('#hud .tallyPoints svg').count(),1)
  assert.equal(await p.locator('#hud .hunter .tallyPoints svg').count(),1)
  await shot('after')
  for(let i=0;i<14;i++)await advance(60)
  await p.waitForSelector('#stage:is([data-state=win],[data-state=lose],[data-state=tied])')
  const kills=(await p.locator('#kills0,#kills1').allTextContents()).map(Number),earned=await points()
  const summary=await p.locator('.statTeam').evaluateAll(rows=>Object.fromEntries(rows.map(r=>[r.dataset.team,Number(r.querySelector('.statResult').textContent)])))
  assert.deepEqual([summary[1],summary[2]],earned)
  assert.ok(earned.every((n,i)=>n<=kills[i]) && Math.max(...earned)>0,JSON.stringify({earned,kills}))
  const state=await p.getAttribute('#stage','data-state')
  assert.equal(state,earned[0]>earned[1]?'win':earned[0]<earned[1]?'lose':'tied')
  console.log(label,'the role changed hands, kills',kills,'points',earned,state)
  await p.waitForTimeout(350)
  await shot('end')
  await p.click('#action')
  await p.waitForSelector('#stage[data-state=brief]')
  assert.equal(await p.locator('.hunter').count(),0)
  assert.ok((await score()).every(s=>s.endsWith('0')))
  await p.close()
}
try{
  await play(false,'ru')
  if(!live)await play(true,'en')
  assert.deepEqual(errors,[])
}finally{await browser.close();server?.close()}
