// Sounds of the pickups in the real game. Files load at the briefing, each new
// pickup plays once at its place, the Push changes its voice, silence stays
// silent and the offline file carries everything itself.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {openMatch} from '../design/stage.mjs'
import {pickupSounds} from '../web/sounds.js'
const require=createRequire(import.meta.url),{chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
for(const name of Object.values(pickupSounds).flat())assert.ok(existsSync('web/sounds/'+name+'.mp3'),name)
const server=await serve(),browser=await chromium.launch(),errors=[]
async function open(url,{sound='on',block=false}={}){
  const p=await browser.newPage({viewport:{width:1000,height:640}}),asked=[]
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/\/sounds\//.test(r.url()))asked.push(r.url())})
  await p.addInitScript(sound=>{
    localStorage.setItem('kv.musicPaused','yes');localStorage.setItem('kv.boosts','on');localStorage.setItem('kv.sound',sound)
    window.heard=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...a){window.heard.push({voice:Math.round(1e6*this.buffer.getChannelData(0).slice(4000,9000).reduce((s,v)=>s+Math.abs(v),0))});return start.apply(this,a)}
    const pan=AudioContext.prototype.createStereoPanner
    AudioContext.prototype.createStereoPanner=function(){const n=pan.call(this);(window.pans??=[]).push(n);return n}
  },sound)
  if(url.startsWith('http'))await p.route('**/match.js*',async r=>r.fulfill({contentType:'text/javascript',body:openMatch(await (await r.fetch()).text())}))
  if(block)await p.route('**/sounds/*',r=>r.abort())
  await p.goto(url)
  assert.equal(asked.length,0,'nothing loads with the menu')
  await p.click('#play');await p.click('#last');await p.click('#begin')
  return {p,asked}
}
// Give a pickup to the first virus of a colony and let the game notice it.
const take=(p,kind,x)=>p.evaluate(async([kind,x])=>{
  // The game takes two pickups within a third of a second for one that a room
  // has rewound. In a match they lie at least two seconds apart.
  for(const from=match.ticks;match.ticks<from+30;)await new Promise(requestAnimationFrame)
  const m=match,u=m.units.find(u=>u.team===0),before=window.heard.length
  Object.assign(u,{x:x*m.w,y:m.h*.9,vx:0,vy:0,flight:null})
  m.boosts.item={kind,x:u.x,y:u.y,until:m.ticks+600};m.boosts.next=Infinity
  // A busy machine draws late. Wait for the pickup, then for two more frames.
  for(const until=performance.now()+8000;m.boosts.item&&performance.now()<until;)await new Promise(requestAnimationFrame)
  for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
  return {plays:window.heard.length-before,voice:window.heard.at(-1)?.voice,pan:window.pans?.at(-1)?.pan.value}
},[kind,x])
const url='http://127.0.0.1:'+server.address().port+'/?lang=en'
try{
  await Promise.all([
    (async()=>{
      const {p,asked}=await open(url),all=Object.values(pickupSounds).flat().length
      await p.waitForFunction(n=>performance.getEntriesByType('resource').filter(r=>/\/sounds\//.test(r.name)&&r.responseEnd).length===n,all)
      assert.equal(asked.length,all)
      await p.waitForTimeout(900);await p.click('#action')
      const voices=[]
      for(let i=0;i<6;i++){const r=await take(p,'wave',i%2?.9:.1);assert.equal(r.plays,1,'one Push, one sound');assert.ok(i%2?r.pan>.3:r.pan<-.3,'at its side '+r.pan);voices.push(r.voice)}
      for(let i=1;i<6;i++)assert.notEqual(voices[i],voices[i-1],'the Push changes its voice '+voices)
      assert.equal((await take(p,'berserk',.5)).plays,1);assert.equal((await take(p,'biobomb',.5)).plays,1)
      assert.equal((await take(p,'rush',.5)).plays,Number(!!pickupSounds.rush),'kinds without a file stay quiet')
      console.log('Six Pushes,',new Set(voices).size,'different voices')
      await p.close()
    })(),
    (async()=>{
      const {p}=await open(url,{sound:'off'});await p.waitForTimeout(1200);await p.click('#action')
      assert.equal((await take(p,'wave',.5)).plays,0);await p.close()
    })(),
    (async()=>{
      // Without the files the match goes on.
      const {p}=await open(url,{block:true});await p.waitForTimeout(500);await p.click('#action')
      const ticks=await p.evaluate(()=>match.ticks);assert.equal((await take(p,'wave',.5)).plays,0)
      assert.ok(await p.evaluate(()=>match.ticks)>ticks);await p.close()
    })()])
  // The offline file needs neither a server nor a request.
  const offline=readFileSync('dist/Krinik-O-Virus.html','utf8')
  for(const name of Object.values(pickupSounds).flat())assert.ok(offline.includes('"'+name+'":"data:audio/mpeg;base64,'),name+' is packed')
  const {p,asked}=await open(pathToFileURL(resolve('dist/Krinik-O-Virus.html')).href+'?lang=en')
  await p.waitForTimeout(1500)
  assert.equal(asked.length,0)
  await p.click('#action')
  // Computer players take the first pickup on their own sooner or later. Here
  // it is enough that every packed file decodes.
  const decoded=await p.evaluate(async names=>{
    const text=document.documentElement.outerHTML,out=[]
    for(const name of names){
      const url=new RegExp('"'+name+'":"(data:audio/mpeg;base64,[^"]+)"').exec(text)[1]
      out.push((await new OfflineAudioContext(2,1,48000).decodeAudioData(await (await fetch(url)).arrayBuffer())).duration>1)
    }
    return out
  },Object.values(pickupSounds).flat())
  assert.ok(decoded.every(Boolean));await p.close()
  assert.deepEqual(errors,[])
  console.log('Loading, place, choice, silence, missing files and the offline build passed')
}finally{await browser.close();server.close()}
