// The table of a pause on low screens and the sliders under a controller.
// Build 313 squeezed the table beside the button on every phone up to 365 pixels
// high and cut its headings. A controller needed eighty presses to switch the
// sounds off, silently, and ran the wrong way in Arabic.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url),engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const WEBKIT=process.argv.includes('--webkit'),server=await serve(),browser=await engines[WEBKIT?'webkit':'chromium'].launch()
const url='http://127.0.0.1:'+server.address().port+'/?lang=',errors=[]
async function open(lang,width,height,teams){
  const p=await browser.newPage({viewport:{width,height},locale:'en-US'})
  p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(lang+' '+e.message))
  await p.addInitScript(teams=>{
    localStorage.setItem('kv.musicPaused','yes')
    if(teams)localStorage.setItem('kv.roster7',JSON.stringify([0,1,2,3].map(i=>({seat:i,role:teams[i]?i?'ai':'human':'empty',color:i+1,team:teams[i]??i+1,level:4,temper:3,control:'mouse'}))))
    const buttons=Array.from({length:17},()=>({pressed:false,value:0}))
    window.pad=null;Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.pad?[window.pad]:[]})
    window.plug=()=>{window.pad={index:0,id:'pad',connected:true,mapping:'standard',axes:[0,0,0,0],buttons}}
    window.tones=0
    if(window.OscillatorNode){const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.tones++;return start.apply(this,a)}}
  },teams)
  await p.goto(url+lang);await p.waitForSelector('#play')
  return p
}
async function pause(lang,width,height,teams){
  const p=await open(lang,width,height,teams)
  await p.click('#play');await p.click('#survival');await p.click('#begin');await p.click('#action');await p.waitForTimeout(250)
  await p.click('#pause');await p.waitForSelector('#stage[data-state=pause]');await p.waitForTimeout(300)
  const seen=await p.evaluate(()=>{
    // An upright phone shows the stage turned, so measure inside of it.
    const $=id=>document.getElementById(id),panel=document.querySelector('#overlay .panel'),stats=$('stats')
    const top=el=>{let y=0;for(let e=el;e;e=e.offsetParent)y+=e.offsetTop;return y}
    const at=el=>({y:top(el)-top(panel),w:el.offsetWidth,h:el.offsetHeight})
    return {inner:panel.clientWidth,tall:panel.clientHeight,stats:at(stats),action:at($('action')),back:at($('back')),
      cut:[...stats.querySelectorAll('*')].filter(e=>!e.children.length&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)}
  })
  const name=[lang,width,height,teams.join('')].join(' ')
  assert.deepEqual(seen.cut,[],name+' cuts nothing')
  assert.ok(seen.stats.w>.8*seen.inner,name+' the table takes the width of the panel '+JSON.stringify(seen))
  assert.ok(seen.stats.y+seen.stats.h<=seen.action.y+1&&seen.stats.y+seen.stats.h<=seen.back.y+1,name+' both buttons stand below the table '+JSON.stringify(seen))
  assert.ok(seen.back.y+seen.back.h<=seen.tall+1,name+' all of it fits')
  if(process.argv.includes('--capture'))await p.screenshot({path:'.work/pause-'+name.replaceAll(' ','-')+'.png'})
  await p.close()
}
async function slider(lang,turned){
  const p=await open(lang,844,390)
  await p.click('#settings');await p.click('#musicSettings');await p.evaluate(()=>window.plug());await p.focus('#soundVolume')
  const hold=(button,frames)=>p.evaluate(async([button,frames])=>{
    const next=async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)}
    window.pad.buttons[button].pressed=true;await next(frames);window.pad.buttons[button].pressed=false;await next(3)
    return {value:Number(document.getElementById('soundVolume').value),text:document.getElementById('soundPercent').textContent,tones:window.AudioContext?window.tones:null}
  },[button,frames])
  const LEFT=turned?15:14,RIGHT=turned?14:15
  const one=await hold(LEFT,3)
  assert.equal(one.value,75,lang+' one press is one step of twenty')
  // WebKit on Windows has no audio of its own.
  if(one.tones!==null)assert.equal(one.tones,1,lang+' lets the player hear the chosen level')
  const back=await hold(RIGHT,3);assert.equal(back.value,80,lang+' and back')
  // Two seconds are enough to switch the sounds off.
  const off=await hold(LEFT,150)
  assert.equal(off.value,0,lang+' runs on while held '+JSON.stringify(off))
  assert.doesNotMatch(off.text,/%/);if(off.tones!==null)assert.equal(off.tones,2,lang+' a level of zero is silent')
  // Whoever arrives on a slider with a held button only wanted to get there.
  const arrive=await p.evaluate(async([left])=>{
    const next=async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)},b=window.pad.buttons,$=id=>document.getElementById(id)
    const read=()=>$('soundVolume').value+' '+$('musicVolume').value
    $('soundVolume').value=80;$('soundVolume').oninput();b[left].pressed=true;await next(50);b[left].pressed=false;await next(3)
    $('closeMusic').focus();const before=read()
    b[14].pressed=true;await next(60);b[14].pressed=false;await next(3)
    return {before,after:read(),focus:document.activeElement.id}
  },[LEFT])
  assert.match(arrive.focus,/Volume$/,lang+' the focus moved to a slider');assert.equal(arrive.after,arrive.before,lang+' and changed nothing '+JSON.stringify(arrive))
  // An idle second controller does not end the turn of the first one.
  const two=await p.evaluate(async([left])=>{
    const next=async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)},first=window.pad
    const idle={...first,index:1,buttons:first.buttons.map(()=>({pressed:false,value:0}))}
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[first,idle]})
    const el=document.getElementById('soundVolume');el.value=80;el.oninput();el.focus();window.tones=0
    first.buttons[left].pressed=true;await next(45);first.buttons[left].pressed=false;await next(3)
    return {value:Number(el.value),tones:window.AudioContext?window.tones:null}
  },[LEFT])
  assert.ok(two.value<75&&two.value>0,lang+' two controllers '+JSON.stringify(two))
  if(two.tones!==null)assert.equal(two.tones,1,lang+' one tone at the end, '+two.tones)
  await p.click('#closeMusic');await p.close()
}
try{
  const work=[]
  for(const [width,height] of [[568,320],[640,360],[740,360],[360,800],[667,375]])for(const lang of ['ru','de','ar'])work.push(()=>pause(lang,width,height,[1,1,2,2]))
  for(const lang of ['ru','en','ja'])work.push(()=>pause(lang,568,320,[1,2]))
  work.push(()=>slider('en',false),()=>slider('ar',true))
  await Promise.all(Array.from({length:4},async()=>{while(work.length)await work.shift()()}))
  assert.deepEqual(errors,[])
  console.log((WEBKIT?'WebKit: ':'')+'the pause on low screens and the sliders under a controller passed')
}finally{await browser.close();server.close()}
