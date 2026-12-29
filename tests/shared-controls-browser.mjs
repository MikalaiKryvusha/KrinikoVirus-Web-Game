// One scroll rail, one information hint, one set of mode colours and round
// score plates on every screen. Plays the staged match and the real menus.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import * as scenes from '../design/stage.mjs'
import * as music from './music-fixture.mjs'

const require=createRequire(import.meta.url)
const engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(0,undefined,{...scenes,...music})
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch()
const errors=[]
async function open(width,height,options={}){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'ru-RU',...options})
  p.setDefaultTimeout(20000)
  p.on('pageerror',err=>errors.push(err.message))
  await p.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
  return p
}
// Anything that overflows must hide the bar of the browser.
const native=()=>[...document.querySelectorAll('#stage *')].filter(el=>{
  const s=getComputedStyle(el)
  return el.offsetWidth&&s.visibility==='visible'&&/auto|scroll/.test(s.overflowY)&&
    el.scrollHeight>el.clientHeight+1&&s.scrollbarWidth!=='none'
}).map(el=>el.id||el.className)
const looks=el=>{
  const s=getComputedStyle(el),names=['width','borderRadius','borderColor','backgroundColor','boxShadow','padding',
    'fontSize','lineHeight','transitionDuration','transitionProperty','transformOrigin']
  return Object.fromEntries(names.map(name=>[name,s[name]]))
}
// Open and close a hint and record its actual fade.
async function hint(p,button,tip){
  await p.locator(tip).evaluate(el=>{
    window.fade=[]
    for(const type of ['transitionrun','transitionend'])el.addEventListener(type,e=>{
      if(e.target===el&&e.propertyName==='opacity')window.fade.push(type+getComputedStyle(el).opacity)
    })
  })
  const faded=target=>p.waitForFunction(end=>{
    if(window.fade.at(-1)!=='transitionend'+end)return false
    return window.fade.splice(0).length===2
  },target)
  assert.equal(await p.isVisible(tip),false)
  await p.tap(button)
  await faded('1')
  const seen=await p.locator(tip).evaluate(looks)
  await p.tap(button);await faded('0')
  await p.tap(button);await faded('1')
  await p.keyboard.press('Escape');await faded('0')
  await p.tap(button);await faded('1')
  await p.locator('h2:visible').first().tap();await faded('0')
  assert.equal(await p.isVisible(tip),false)
  return seen
}
async function report(width,height){
  const p=await open(width,height),rotated=height>width
  await p.goto(url+'stage.html?scene=results')
  await p.waitForSelector('#stage[data-staged]',{timeout:60000})
  const tip=await hint(p,'#resultInfo','#resultTip')
  // The hint is a layer of its own. Back closes it before the report.
  await p.tap('#resultInfo');await p.goBack()
  await p.waitForSelector('#resultTip',{state:'hidden'})
  assert.equal(await p.getAttribute('#stage','data-state'),'result')
  assert.deepEqual(await p.evaluate(native),[])
  await p.tap('#tab-graphs')
  assert.deepEqual(await p.evaluate(native),[])
  await p.tap('#tab-events')
  await p.waitForSelector('#analysis + .scrollTrack')
  assert.deepEqual(await p.evaluate(native),[])
  const clear=await p.evaluate(rotated=>{
    const track=document.querySelector('#analysis + .scrollTrack').getBoundingClientRect()
    return [...document.querySelectorAll('#analysis button')].every(row=>{
      const r=row.getBoundingClientRect()
      return rotated?r.bottom<=track.top:r.right<=track.left
    })
  },rotated)
  assert.ok(clear,'the rail stands beside the events')
  const thumb=await p.locator('#analysis + .scrollTrack div').boundingBox()
  await p.mouse.move(thumb.x+thumb.width/2,thumb.y+thumb.height/2)
  await p.mouse.down()
  await p.mouse.move(rotated?0:thumb.x,rotated?thumb.y:height,{steps:5})
  await p.mouse.up()
  assert.ok(await p.locator('#analysis').evaluate(el=>el.scrollTop>0&&el.scrollHeight-el.clientHeight-el.scrollTop<2),'drag to the last event')
  await p.screenshot({path:'.work/shared-events-'+width+'.png'})
  // Every rule of every language: count the hints that need the rail.
  const long=await p.evaluate(async()=>{
    const {strings}=await import('./text.js'),{modeInfo}=await import('./objectives.js')
    document.getElementById('tab-summary').click()
    const hint=document.getElementById('resultHint'),out=[]
    for(const [lang,t] of Object.entries(strings))for(const mode of ['hunt','domination','ctf','last','time','growth','survival']){
      hint.innerHTML='<p>'+t.summaryHelp+'</p><p>'+modeInfo(t,mode)+'</p>'
      await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)
      const over=hint.scrollHeight-hint.clientHeight,rail=hint.nextElementSibling
      if(over>1&&rail.hidden||hint.scrollWidth>hint.clientWidth+1)throw Error(lang+' '+mode+' is cut off')
      if(over>1)out.push(lang+' '+mode+' '+over)
    }
    return out
  })
  console.log(width+'x'+height,'events clear of the rail, hints that scroll:',long.length,long.slice(0,6).join(', '))
  await p.close()
  return tip
}
async function menus(width,height){
  const p=await open(width,height)
  await p.goto(url)
  await p.tap('#settings');await p.tap('#musicSettings')
  const tip=await hint(p,'#musicInfo','#musicHelp')
  assert.deepEqual(await p.evaluate(native),[])
  await p.tap('#closeMusic');await p.tap('#done');await p.tap('#help')
  for(const page of ['#helpBasics','#helpModes','#helpBoosts']){
    await p.tap(page);await p.waitForTimeout(60)
    assert.deepEqual(await p.evaluate(native),[],page)
  }
  await p.close()
  return tip
}
async function modes(){
  const p=await open(853,533),colours={}
  await p.goto(url)
  const look=selector=>p.locator(selector).evaluate(el=>{const s=getComputedStyle(el);return [s.color,s.filter]})
  await p.tap('#play')
  for(const id of ['last','time','domination','ctf','growth','survival','hunt']){
    const card=await look('#'+id+' svg')
    await p.tap('#'+id)
    assert.deepEqual(await look('#modeSymbol svg'),card,id+' on the setup screen')
    await p.tap('#begin')
    assert.deepEqual(await look('#ruleIcon svg'),card,id+' in the briefing')
    colours[id]=card[0]
    // Back before kickoff returns to the roster, its arrow to the list.
    await p.goBack();await p.waitForSelector('#stage[data-state=setup]')
    await p.tap('#cancel')
  }
  assert.ok(new Set(Object.values(colours)).size>=4,JSON.stringify(colours))
  assert.ok(!Object.values(colours).includes('rgb(135, 158, 181)'))
  // Score plates share the width and the round shape of the cards above.
  await p.tap('#ctf');await p.tap('#begin');await p.tap('#action')
  const plates=await p.locator('.hudTeam').evaluateAll(cards=>cards.map(card=>{
    const meter=card.querySelector('.teamMeter'),a=card.getBoundingClientRect(),b=meter.getBoundingClientRect(),s=getComputedStyle(meter)
    return [a.left-b.left,a.right-b.right,parseFloat(s.borderRadius)*2>=b.height,s.boxShadow]
  }))
  assert.equal(plates.length,2)
  for(const plate of plates)assert.deepEqual(plate,[0,0,true,'none'])
  console.log('Mode colours',JSON.stringify(colours),'and round score plates')
  await p.close()
}
try{
  const [tablet,phone,upright,library]=await Promise.all([report(853,533),report(568,320),report(390,844),menus(853,533),menus(568,320),modes()])
  // The report and the music library show the very same element.
  assert.deepEqual(tablet,library)
  assert.equal(phone.borderRadius,upright.borderRadius)
  assert.deepEqual(errors,[])
  console.log('One hint',JSON.stringify(library))
}finally{
  await browser.close()
  server.close()
}
