// The BioBomb and the Push on the real field. Reads the canvas of the game:
// the picture bends, the front travels, the camera jolts and settles, a pause
// freezes the blast, reduced motion and browsers without WebGL 2 keep rings.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),url='http://127.0.0.1:'+server.address().port+'/?lang=en'
const browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch()
const errors=[]
async function play(kind,options={},plain=false){
  const p=await browser.newPage({viewport:{width:853,height:533},...options})
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(plain=>{
    localStorage.setItem('kv.musicPaused','yes');localStorage.setItem('kv.boosts','on')
    if(plain){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...rest){return /webgl/.test(type)?null:get.call(this,type,...rest)}
    }
    // Step the frames of the game by hand, sixty of them make a second.
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.frame=f,1):raf(f)
    let now=performance.now()
    window.run=n=>{for(let i=0;i<n;i++)window.frame(now+=1000/60)}
    // The backdrop is the first thing drawn in a frame and shows its scale.
    const draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(...a){
      if(this.canvas.id==='field'&&a.length===5&&a[3]>600)window.zoom=this.getTransform().a
      return draw.apply(this,a)
    }
  },plain)
  await p.route('**/match.js*',async route=>{
    const source=await (await route.fetch()).text()
    await route.fulfill({contentType:'text/javascript',body:source.replace('const m={w,h,capacity:CAP','const m=globalThis.match={w,h,capacity:CAP')})
  })
  await p.goto(url)
  await p.click('#play');await p.click('#last');await p.click('#begin');await p.click('#action')
  const seen=await p.evaluate(async kind=>{
    const m=match,field=document.querySelector('#field'),c=field.getContext('2d')
    for(const q of m.players)q.role='manual'
    m.random=()=>.5;m.nextSite=Infinity
    // The dice spare everybody, so the throw can be measured.
    m.boosts.combatRandom=()=>.99
    // Exactly the average throw, straight ahead, and no virus in the arc that is measured.
    for(const u of m.units)u.phase=0
    // One collector in the middle, three enemies at known distances.
    const [mine,...rest]=[0,1,1,1].map(team=>m.units.filter(u=>u.team===team)).map((l,i)=>l[i])
    m.units=[mine,...rest];m.players[0].count=1;m.players[1].count=3
    const at={x:m.w/2,y:m.h/2}
    Object.assign(mine,at,{vx:0,vy:0});rest.forEach((u,i)=>Object.assign(u,{x:at.x+[90,150,230][i],y:at.y,vx:0,vy:0}))
    window.run(30)
    const calm=window.zoom,data=()=>c.getImageData(0,0,field.width,field.height).data
    const still=data(),k=field.width/m.w
    m.boosts.item={kind,...at,until:m.ticks+600}
    // How far from the pickup, on the empty left half, has the light changed?
    // Moved stars brighten one spot and darken another, only the light of the
    // front adds up over an arc.
    const front=()=>{
      const d=data();let far=0
      for(let r=20;r<m.w/2-4;r+=4){
        let sum=0
        for(let a=-9;a<=9;a++){const w=Math.PI+a*.03,q=(Math.round((at.y+r*Math.sin(w))*k)*field.width+Math.round((at.x+r*Math.cos(w))*k))*4;sum+=d[q]-still[q]+d[q+1]-still[q+1]+d[q+2]-still[q+2]}
        if(sum/19>30)far=r
      }
      return far
    }
    // Gravity moves the stars in the far corner long before the front arrives.
    const corner=()=>{
      const d=data();let n=0,all=0
      for(let y=Math.round(field.height*.78);y<field.height*.97;y++)for(let x=Math.round(field.width*.8);x<field.width*.98;x++){
        const q=(y*field.width+x)*4;all++
        if(Math.abs(d[q]-still[q])+Math.abs(d[q+1]-still[q+1])+Math.abs(d[q+2]-still[q+2])>12)n++
      }
      return +(100*n/all).toFixed(2)
    }
    const places=rest.map(u=>u.x),out={fronts:[],zooms:[],space:[]}
    // A frame can end a hair before the next tick.
    for(let i=0;i<4&&!m.boosts.effects[0][kind];i++)window.run(1)
    // Picked up by now, yet the panel of carried boosts stays empty.
    out.badges=m.boosts.effects[0][kind]?document.querySelectorAll('#boostList li').length:-1
    m.boosts.next=Infinity
    out.alive=rest.map(u=>u.alive)
    for(let i=0;i<4;i++){window.run(i?8:4);out.fronts.push(front());out.zooms.push(+(window.zoom/calm).toFixed(4));out.space.push(corner())}
    window.run(160)
    out.pushed=rest.map((u,i)=>Math.round(u.x-places[i]))
    out.end=[front(),+(window.zoom/calm).toFixed(4),corner()]
    return out
  },kind)
  if(process.argv.includes('--capture')&&!plain&&!options.reducedMotion){
    await p.evaluate(kind=>{const m=match;m.boosts.item={kind,x:m.w/2,y:m.h/2,until:m.ticks+600};window.run(12)},kind)
    await p.screenshot({path:'.work/blast-'+kind+'.png'})
  }
  // The pause holds the blast still, resuming carries it on.
  const frozen=await p.evaluate(kind=>{
    const m=match,field=document.querySelector('#field'),read=()=>field.toDataURL()
    m.boosts.item={kind,x:m.w/2,y:m.h/2,until:m.ticks+600}
    window.run(8)
    document.querySelector('#pause').click()
    const a=read();window.run(20);const b=read()
    document.querySelector('#action').click();window.run(8)
    return [a===b,a!==read()]
  },kind)
  assert.deepEqual(frozen,[true,true],kind+' pause')
  await p.close()
  return seen
}
try{
  const [bomb,push,calm,plain]=await Promise.all([play('biobomb'),play('wave'),play('wave',{reducedMotion:'reduce'}),play('biobomb',{},true)])
  console.log('BioBomb',JSON.stringify(bomb));console.log('Push',JSON.stringify(push))
  console.log('Reduced motion',JSON.stringify(calm));console.log('Without WebGL',JSON.stringify(plain))
  // Both throw all three. The nearest flies furthest, the Push does it far more.
  assert.equal(bomb.alive.filter(v=>!v).length,0)
  for(const b of [bomb,push,calm,plain])assert.equal(b.badges,0,'an instant pickup shows no timer')
  for(const b of [bomb,push])assert.ok(b.pushed[0]>b.pushed[1]&&b.pushed[1]>b.pushed[2]&&b.pushed[2]>8,'thrown '+b.pushed)
  assert.ok(push.pushed.every((v,i)=>v>3*bomb.pushed[i]),'the Push '+push.pushed+' the bomb '+bomb.pushed)
  for(const [name,b] of [['bomb',bomb],['push',push]]){
    for(let i=1;i<4;i++)assert.ok(b.fronts[i]>=b.fronts[i-1],name+' front travels '+b.fronts)
    assert.ok(b.fronts[3]>b.fronts[0]+60,name+' front '+b.fronts)
    assert.deepEqual(b.end,[0,1,0],name+' leaves nothing behind')
  }
  assert.ok(bomb.zooms[0]>1.02&&bomb.zooms[1]>1.01&&bomb.zooms[3]<bomb.zooms[1],'the bomb jolts the camera hard '+bomb.zooms)
  // The Push does not shake. It bends the whole space, also far from itself,
  // and its front goes on over the field.
  assert.ok(push.zooms.every(z=>z===1),'no shaking '+push.zooms)
  assert.ok(push.space[0]>.3,'the far corner moves '+push.space)
  assert.ok(push.fronts[3]>300,'the front crosses the field '+push.fronts)
  assert.deepEqual(calm.space,[0,0,0,0],'space keeps still with reduced motion')
  for(const b of [calm,plain])assert.ok(b.fronts.some(Boolean)&&b.end[0]===0,'rings remain')
  assert.ok(calm.zooms.every(z=>z===1),'no jolt with reduced motion')
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
