// The swarm on the graphics card against the same swarm drawn piece by piece.
// Both paths run the real paint() on equal matches, the pictures must agree,
// and the first one may use only a handful of commands. A lost context and a
// browser without WebGL 2 keep the old way.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch()
const url='http://127.0.0.1:'+server.address().port+'/?lang=en',errors=[],SHOW=process.argv.includes('--capture')
async function draw(plain){
  const p=await browser.newPage({viewport:{width:1000,height:640}})
  p.on('pageerror',e=>errors.push(e.message))
  // Only the batch asks for a premultiplied layer by name.
  await p.addInitScript(plain=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,options){
      if(type==='webgl2'&&options?.premultipliedAlpha){if(plain)return null;window.layer=this}
      return get.call(this,type,options)
    }
  },plain)
  await p.goto(url);await p.waitForSelector('#play')
  await p.evaluate(()=>{
    window.scene=async(kind,{count=400,mode='last',ticks=390,camera=null}={})=>{
      const {createMatch,randomSource}=await import('./match.js'),P=await import('./paint.js')
      const canvas=window.board??=(()=>{const el=document.createElement('canvas');el.width=1600;el.height=1000;el.style.cssText='position:fixed;inset:0;width:1000px;height:625px;z-index:99';document.body.append(el);return el})()
      const c=canvas.getContext('2d',{willReadFrequently:false}),bg=window.boardBack??=(()=>{const el=document.createElement('canvas');el.width=1600;el.height=1000;const g=el.getContext('2d'),r=g.createLinearGradient(0,0,1600,1000);r.addColorStop(0,'#0b2a3c');r.addColorStop(1,'#2a1030');g.fillStyle=r;g.fillRect(0,0,1600,1000);return el})()
      const m=createMatch(1264,790,3,mode,false,3,3,[1,2,3,4].map(i=>({role:'manual',team:i,color:i,level:3,temper:3})),true),r=randomSource(9),u0=m.units[0]
      m.sites=[];m.units=Array.from({length:count},(_,i)=>({...u0,team:i%4,x:40+1180*r(),y:60+690*r(),phase:6.28*r(),vx:40*r()-20,vy:40*r()-20,alive:true,flight:kind==='flight'&&i%3?{x:9*r()-4,y:9*r()-4}:null}))
      for(const q of m.players)q.count=count/4
      // Colonies of Survival live apart. Only where their light meets do the two
      // ways differ, the card keeps the brighter one, the canvas adds a little.
      if(mode==='survival')for(const u of m.units){u.x=u.x*.42+(u.team%2)*690;u.y=u.y*.42+(u.team>1)*430}
      if(kind==='flight'||kind==='victims')m.boosts.blasts=[{kind:'none',x:600,y:400,owner:0,from:ticks-14,front:0,victims:kind==='victims'?m.units.slice(0,60).map(u=>({x:u.x,y:u.y,team:u.team,phase:u.phase})):[]}]
      else if(kind==='deaths')m.effects=Array.from({length:120},(_,i)=>({x:40+1180*r(),y:60+690*r(),age:.45*r(),team:i%4,collision:i%2===0}))
      else if(kind==='all')for(const e of m.boosts.effects)for(const k of ['rush','reserve','fertility','budding','phobia','immunity','berserk'])e[k]={kind:k,owner:0,x:0,y:0,from:-600,start:0,until:1e9}
      else if(kind!=='none')for(const [i,e] of m.boosts.effects.entries())if(i<3)e[kind]={kind,owner:i,x:0,y:0,from:-600,start:0,until:1e9}
      const seen={},proto=CanvasRenderingContext2D.prototype,was={}
      for(const k of ['drawImage','fill','stroke','fillRect']){was[k]=proto[k];proto[k]=function(...a){if(this.canvas===canvas)seen[k]=(seen[k]??0)+1;return was[k].apply(this,a)}}
      const S=await import('./swarm.js');let before=0
      const k=1600/1264;c.setTransform(k,0,0,k,0,0)
      // Survival eases its light in, so let it settle first.
      // The jolt of a bomb zooms and shifts, a screen of another shape has margins.
      const aim=()=>camera?c.setTransform(...camera):c.setTransform(k,0,0,k,0,0)
      if(camera){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1600,1000)}
      for(let i=mode==='survival'?90:0;i>=0;i--){m.ticks=ticks-i;aim();for(const q in seen)seen[q]=0;before=S.swarmBatch()?.calls??0;P.paint(c,m,bg)}
      Object.assign(proto,was)
      return {data:c.getImageData(0,0,1600,1000).data,commands:Object.values(seen).reduce((a,b)=>a+b,0),gpu:(S.swarmBatch()?.calls??0)-before}
    }
  })
  return p
}
const scenes=[['none'],['rush'],['reserve'],['fertility'],['budding'],['phobia'],['immunity'],['berserk'],['all'],['flight'],['victims'],['deaths'],['none',{mode:'survival'}],['rush',{count:2880}],['none',{camera:[1.05,0,0,1.05,140,60]}],['all',{camera:[.82,0,0,.82,-90,120]}]]
try{
  const [fast,plain]=await Promise.all([draw(false),draw(true)])
  for(const [kind,options] of scenes){
    const [a,b]=await Promise.all([fast,plain].map(p=>p.evaluate(async([kind,options])=>{const r=await window.scene(kind,options);window.shot=r.data;return {commands:r.commands,gpu:r.gpu}},[kind,options])))
    // Carry one picture over as a string of bytes and compare in the page.
    const bytes=await plain.evaluate(()=>{let s='';const d=window.shot;for(let i=0;i<d.length;i+=65536)s+=String.fromCharCode(...d.subarray(i,i+65536));return btoa(s)})
    const d=await fast.evaluate(bytes=>{
      const other=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0)),own=window.shot;let sum=0,far=0,lit=0
      for(let i=0;i<own.length;i+=4){
        const v=Math.max(Math.abs(own[i]-other[i]),Math.abs(own[i+1]-other[i+1]),Math.abs(own[i+2]-other[i+2]))
        sum+=v;if(v>24)far++;if(other[i]+other[i+1]+other[i+2]>150)lit++
      }
      return {mean:+(sum/(own.length/4)).toFixed(3),far:+(100*far/(own.length/4)).toFixed(3),lit:+(100*lit/(own.length/4)).toFixed(1)}
    },bytes)
    const name=kind+(options?.mode?' '+options.mode:'')+(options?.count?' '+options.count:'')+(options?.camera?' camera':'')
    console.log(name.padEnd(16),'canvas commands',String(b.commands).padStart(6),'->',a.commands,'+ gpu',a.gpu,'| mean difference',d.mean,'of 255, far off',d.far+'%, lit',d.lit+'%')
    if(SHOW)for(const [n,p] of [['gpu',fast],['plain',plain]])await p.locator('canvas').last().screenshot({path:'.work/swarm-'+name.replaceAll(' ','-')+'-'+n+'.png'})
    // About one step of brightness within a picture, from the way each of the
    // two scales it. A shifted, missing or wrongly mixed picture is far off.
    // With all seven boosts the light of three of them piles up. Where it exceeds
    // white, one layer keeps a trace more of it than the canvas.
    assert.ok(d.mean<.05*d.lit&&d.far<(kind==='all'?.08:.05),name+' looks the same '+JSON.stringify(d))
    assert.ok(a.gpu>0&&b.gpu===0,name+' uses the card')
    // One layer holds the swarm with all added light. Only the breath of the
    // Stimulator and the light of Survival need another one.
    assert.ok(a.gpu<=(['fertility','all'].includes(kind)||options?.mode==='survival'?2:1)&&a.commands<=4,name+' in a handful of commands, '+a.commands+' and '+a.gpu)
  }
  // The Queen stands above the crowd. Compare her with a Queen on an empty field.
  const queen=await fast.evaluate(async()=>{
    const {createMatch}=await import('./match.js'),P=await import('./paint.js'),c=window.board.getContext('2d')
    const shot=crowd=>{
      const m=createMatch(1264,790,3,'hunt',false,3,3,[1,2].map(i=>({role:'manual',team:i,color:i,level:3,temper:3})),true),u=m.units[0]
      m.sites=[];m.ticks=300;m.hunt.queen={...u,team:0,x:600,y:400,vx:0,vy:0,alive:true}
      m.units=[m.hunt.queen,...Array.from({length:crowd},(_,i)=>({...u,team:1,x:600+30*Math.cos(i),y:400+30*Math.sin(i*1.7),vx:0,vy:0}))]
      c.setTransform(1.2,0,0,1.2,0,0);P.paint(c,m,window.boardBack)
      return [...c.getImageData(714,474,12,12).data]
    }
    const alone=shot(0),among=shot(260);let far=0
    for(let i=0;i<alone.length;i++)far=Math.max(far,Math.abs(alone[i]-among[i]))
    return far
  })
  assert.ok(queen<=12,'the Queen stands above her swarm, off by '+queen)
  // The browser takes the context away. The next frames still show the swarm.
  const after=await fast.evaluate(async()=>{
    window.layer.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
    await new Promise(r=>setTimeout(r,120))
    const sum=d=>{let s=0;for(let i=0;i<d.length;i+=16)s+=d[i];return s}
    const full=sum((await window.scene('none')).data),empty=sum((await window.scene('none',{count:4})).data)
    return [full,empty]
  })
  assert.ok(after[0]>1.1*after[1],'the swarm survives a lost context '+after)
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
