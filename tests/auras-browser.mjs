// What a colony shows of its boosts. Paints controlled matches with the real
// module: every carried boost changes the picture, swells in and melts away,
// keeps still with reduced motion and stays cheap on a full field.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch()
const url='http://127.0.0.1:'+server.address().port+'/?lang=en',errors=[]
async function look(options={}){
  const p=await browser.newPage({viewport:{width:1000,height:600},...options})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url);await p.waitForSelector('#play')
  const seen=await p.evaluate(async()=>{
    const {createMatch}=await import('./match.js'),P=await import('./paint.js')
    const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=600
    canvas.style.cssText='position:fixed;inset:0;width:1000px;height:600px;z-index:99';document.body.append(canvas)
    const c=canvas.getContext('2d',{willReadFrequently:true}),bg=document.createElement('canvas');bg.width=1000;bg.height=600
    const g=bg.getContext('2d');g.fillStyle='#061727';g.fillRect(0,0,1000,600)
    const roster=n=>Array.from({length:n},(_,i)=>({role:'manual',team:i+1,color:i+1,level:3,temper:3}))
    const make=(kind,speed=40)=>{
      const m=createMatch(1000,600,3,'last',false,3,3,roster(2),true),[u]=m.units
      m.units=Array.from({length:9},(_,i)=>({...u,x:300+i%3*150,y:150+Math.floor(i/3)*130,phase:i*.7,vx:speed,vy:0}))
      m.players[0].count=9;m.players[1].count=0
      if(kind)m.boosts.effects[0][kind]={kind,owner:0,x:0,y:0,from:-600,start:0,until:1200}
      return m
    }
    const frame=(m,ticks)=>{m.ticks=ticks;P.paint(c,m,bg);return c.getImageData(0,0,1000,600).data}
    // Mean change against the same moment without the boost.
    const differ=(a,b)=>{let s=0;for(let i=0;i<a.length;i+=4)s+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);return +(s/2.4e6*1000).toFixed(1)}
    const kinds=['rush','reserve','fertility','budding','phobia','immunity','berserk'],out={}
    for(const kind of kinds){
      const on=make(kind),off=make(null)
      const at=t=>differ(frame(on,t),frame(off,t).slice())
      const plain=t=>{const a=frame(off,t).slice();return differ(frame(on,t),a)}
      let middle=0;for(const t of [300,345,390,435,480,525])middle+=plain(t)/6
      const a=frame(on,300).slice(),b=frame(on,330)
      out[kind]={first:plain(1),middle:+middle.toFixed(1),last:plain(1199),after:(()=>{delete on.boosts.effects[0][kind];return plain(1201)})(),moves:differ(b,a)}
    }
    // A resting virus throws no sparks.
    const rest=make('rush',0),still=make(null,0)
    out.resting=(()=>{const a=frame(still,300).slice();return differ(frame(rest,300),a)})()
    // At phases 0 and 1/2 the chosen sparks have radii 6.48 and 3.96.
    // Check the actual canvas arguments independently of the size formula.
    const {paintSparks}=await import('./auras.js')
    const moving=make('rush'),unit=moving.units[0],sparks=[]
    const draw=c.drawImage
    c.drawImage=function(image,x,y,w,h){
      sparks.push([w,h,unit.x-x-w/2,this.globalAlpha].map(n=>Number(n.toFixed(3))))
      draw.call(this,image,x,y,w,h)
    }
    paintSparks(c,[unit],moving.boosts.effects,0,300)
    out.sparks=sparks
    return out
  })
  await p.close()
  return seen
}
try{
  const [seen,calm]=await Promise.all([look(),look({reducedMotion:'reduce'})])
  for(const [kind,v] of Object.entries(seen))console.log(kind,JSON.stringify(v))
  for(const kind of ['rush','reserve','fertility','budding','phobia']){
    const v=seen[kind]
    assert.ok(v.middle>2,kind+' shows, '+v.middle)
    assert.ok(v.first<.5*v.middle&&v.last<.5*v.middle,kind+' swells and melts '+JSON.stringify(v))
    assert.equal(v.after,0,kind+' is gone')
  }
  assert.equal(seen.resting,0)
  assert.deepEqual(seen.sparks,[[12.96,12.96,7,.95],[7.92,7.92,17,.475]])
  assert.deepEqual(calm.sparks,seen.sparks)
  // The swarm itself still pulsates with reduced motion, the effects do not add to it.
  for(const kind of ['reserve','fertility','budding','phobia'])assert.ok(calm[kind].middle>2&&calm[kind].moves<seen[kind].moves,kind+' keeps still')
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
