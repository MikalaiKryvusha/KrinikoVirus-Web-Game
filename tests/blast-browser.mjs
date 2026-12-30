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
    await route.fulfill({contentType:'text/javascript',body:source.replace('const m={w,h,mode,limitSeconds','const m=globalThis.match={w,h,mode,limitSeconds')})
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
    // @guard BioBomb cloud
    // THREAT: The front travels but the cloud fades to black or never burns.
    // PROVED-AGAINST: 3.0.0 (321) and a truncated noise sample.
    // GAP: The desktop browsers do not measure a particular tablet GPU.
    // ON-REAL-PATH: Last Colony in Chromium and WebKit, testcases/reports/2026-12-30_biobomb.md
    // Sample the empty half of the core. Compare channel gains with the same
    // field before pickup, so stars, background colour and sparks cannot pass.
    const cloud=()=>{
      const d=data()
      let total=0,fire=0,mist=0
      for(let x=-120;x<-20;x+=2)for(let y=-80;y<=80;y+=2){
        const q=(Math.round((at.y+y)*k)*field.width+Math.round((at.x+x)*k))*4
        const r=d[q]-still[q],g=d[q+1]-still[q+1],b=d[q+2]-still[q+2]
        if(r>80&&r>b+40)fire++
        if(g>12&&g>Math.max(r,b)+12)mist++
        total++
      }
      return {fire:Math.round(100*fire/total),mist:Math.round(100*mist/total)}
    }
    const places=rest.map(u=>u.x),out={fronts:[],zooms:[],space:[]}
    // A frame can end a hair before the next tick.
    for(let i=0;i<4&&!m.boosts.effects[0][kind];i++)window.run(1)
    // Picked up by now, yet the panel of carried boosts stays empty.
    out.badges=m.boosts.effects[0][kind]?document.querySelectorAll('#boostList li').length:-1
    m.boosts.next=Infinity
    out.alive=rest.map(u=>u.alive)
    for(let i=0;i<4;i++){
      window.run(i?8:4);out.fronts.push(front());out.zooms.push(+(window.zoom/calm).toFixed(4));out.space.push(corner())
      if(i===1)out.hot=cloud()
    }
    window.run(12);out.cool=cloud()
    window.run(148)
    out.pushed=rest.map((u,i)=>Math.round(u.x-places[i]))
    out.end=[front(),+(window.zoom/calm).toFixed(4),corner()]
    out.clear=cloud()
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
// Everything a boost needs is made behind the briefing. A pickup in a fight may
// neither build a picture nor send one to the graphics card.
async function firstUse(){
  const p=await browser.newPage({viewport:{width:853,height:533}})
  p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    localStorage.setItem('kv.musicPaused','yes');localStorage.setItem('kv.boosts','on')
    window.made=[]
    // Desktop drivers can silently give a mediump integer 32 bits. Inspect
    // the code sent to the driver as well as the fire it draws (bug 73).
    window.noisePrecision=[]
    const source=WebGL2RenderingContext.prototype.shaderSource
    WebGL2RenderingContext.prototype.shaderSource=function(shader,code){
      if(code.includes('1597334677u'))noisePrecision.push(/precision\s+highp\s+int\s*;/.test(code))
      return source.call(this,shader,code)
    }
    const create=document.createElement;document.createElement=function(name,...a){const el=create.call(this,name,...a);if(name==='canvas')made.push(el);return el}
    const send=WebGL2RenderingContext.prototype.texSubImage2D;WebGL2RenderingContext.prototype.texSubImage2D=function(...a){made.push('upload');return send.apply(this,a)}
    const build=WebGL2RenderingContext.prototype.linkProgram;WebGL2RenderingContext.prototype.linkProgram=function(...a){made.push('shader');return build.apply(this,a)}
  })
  await p.route('**/match.js*',async r=>r.fulfill({contentType:'text/javascript',body:(await (await r.fetch()).text()).replace('const m={w,h,mode,limitSeconds','const m=globalThis.match={w,h,mode,limitSeconds')}))
  await p.goto(url);await p.waitForSelector('#play');await p.waitForTimeout(1500)
  await p.click('#play');await p.click('#last');await p.click('#begin');await p.waitForTimeout(400)
  const seen=await p.evaluate(async()=>{
    const frames=async n=>{for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)},m=match,before=made.length
    document.getElementById('action').click();await frames(20)
    const start=made.length,out={briefing:before,noisePrecision}
    for(const [i,e] of m.boosts.effects.entries())for(const kind of ['rush','reserve','fertility','budding','phobia','immunity','berserk'])
      e[kind]={kind,owner:i,x:0,y:0,start:m.ticks,from:m.ticks,until:m.ticks+1200}
    await frames(40)
    // The badges of the panel are canvases of the page, not of the field.
    out.carried=made.slice(start).filter(v=>typeof v==='string'||!v.isConnected).length
    for(const kind of ['biobomb','wave']){const u=m.units.find(u=>u.team===0);m.boosts.item={kind,x:u.x,y:u.y,until:m.ticks+600};m.boosts.next=Infinity;for(let i=0;i<60&&m.boosts.item;i++)await frames(1);await frames(12);out.blasts=(out.blasts??0)+m.boosts.blasts.some(b=>b.kind===kind);await frames(20)}
    out.all=made.slice(start).filter(v=>typeof v==='string'||!v.isConnected).length
    return out
  })
  await p.close()
  console.log('First use',JSON.stringify(seen))
  assert.ok(seen.briefing>0&&seen.blasts===2,'the check sees something')
  assert.ok(seen.noisePrecision.length>=2&&seen.noisePrecision.every(Boolean),'32-bit noise in the field and the blast')
  assert.deepEqual([seen.carried,seen.all],[0,0],'nothing is made or uploaded at a first pickup')
}
// A game without boosts only needs one preparation pass per colony.
async function withoutBoosts(){
  const p=await browser.newPage({viewport:{width:853,height:533}})
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    localStorage.setItem('kv.musicPaused','yes')
    localStorage.setItem('kv.boosts','off')
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.advance=f,1):raf(f)
  })
  await p.route('**/paint.js*',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('function loudMoment(m,n){','function loudMoment(m,n){ window.warm.push(n)\n')
    await route.fulfill({response,body})
  })
  await p.goto(url)
  for(const name of ['play','last','begin'])await p.click('#'+name)
    await p.waitForFunction(()=>!document.querySelector('#overlay .panel').getAnimations().length)
  const steps=await p.evaluate(()=>{
    window.warm=[]
    for(let i=0;i<15;i++)advance(performance.now()+i*17)
    return warm
  })
  await p.close()
  console.log('Prepared without boosts',steps)
  assert.deepEqual(steps,[0,1])
}
try{
  await withoutBoosts()
  await firstUse()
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
  assert.ok(bomb.hot.fire>=10,'fire at 0.2 s '+JSON.stringify(bomb.hot))
  assert.ok(bomb.cool.mist>=10,'green cloud at 0.67 s '+JSON.stringify(bomb.cool))
  for(const b of [push,calm,plain])assert.ok(b.cool.mist<10,'only the bomb leaves a green cloud')
  for(const b of [bomb,push,calm,plain])assert.deepEqual(b.clear,{fire:0,mist:0},'the cloud clears')
  assert.ok(calm.zooms.every(z=>z===1),'no jolt with reduced motion')
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
