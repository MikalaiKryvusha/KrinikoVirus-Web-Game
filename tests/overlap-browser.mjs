// The game stays visible under the score, the active boosts and stacked flags.
// See bug 50 and issue 23. Drives the real page and measures drawn opacity.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch()
const origin='http://127.0.0.1:'+server.address().port+'/?lang=en'
const errors=[]
const opacity=(p,sel)=>p.locator(sel).evaluateAll(nodes=>nodes.map(n=>+getComputedStyle(n).opacity))
// Growth sites and pickups keep clear of the score as it is really drawn, for
// every roster on the smallest phones. Take the room of a marker into account.
async function freeArea(){
  const p=await browser.newPage({viewport:{width:568,height:320}})
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
  await p.route('**/match.js*',async route=>{
    const source=await (await route.fetch()).text()
    await route.fulfill({contentType:'text/javascript',body:source.replace('const m={w,h,capacity:CAP','const m=globalThis.match={w,h,capacity:CAP')})
  })
  await p.goto(origin)
  const covered=[]
  for(const [width,height] of [[568,320],[667,375],[844,390]])for(const mode of ['domination','survival'])for(const teams of [[1,2],[1,1,2,2],[1,1,1,2],[1,2,3],[1,2,3,4]]){
    await p.setViewportSize({width,height})
    await p.evaluate(teams=>localStorage.setItem('kv.roster7',JSON.stringify([0,1,2,3].map(i=>({seat:i,role:i>=teams.length?'empty':i?'ai':'human',color:i+1,team:teams[i]??i+1,level:4,temper:3,control:'mouse'})))),teams)
    await p.reload()
    await p.waitForFunction(()=>!document.querySelector('#boot'))
    const hit=await p.evaluate(async mode=>{
      for(const id of ['play',mode,'begin','action'])document.getElementById(id).click()
      await new Promise(done=>setTimeout(done,60))
      const {underScore}=await import('./match.js'),{fitField}=await import('./paint.js'),f=document.querySelector('#field'),v=fitField(match,f.clientWidth,f.clientHeight)
      const boxes=[...document.querySelectorAll('.hudTeam,.teamMeter,#clock')].map(e=>{const b=e.getBoundingClientRect();return {l:(b.left-v.x)/v.scale,r:(b.right-v.x)/v.scale,t:(b.top-v.y)/v.scale,b:(b.bottom-v.y)/v.scale}})
      let hit=0
      for(let x=95;x<match.w-95;x+=5)for(let y=95;y<match.h-95;y+=5)if(!underScore(match,{x,y})&&boxes.some(z=>x+12>z.l&&x-12<z.r&&y+12>z.t&&y-12<z.b))hit++
      return {hit,teams:match.players.length,boxes:boxes.length}
    },mode)
    assert.equal(hit.teams,teams.length)
    if(hit.hit)covered.push([width,mode,teams.join(''),hit.hit].join(' '))
  }
  assert.deepEqual(covered,[],'places under the drawn score')
  await p.close()
}
try{
  await freeArea()
  for(const [width,height] of [[1280,800],[390,844]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
    p.setDefaultTimeout(6000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{localStorage.setItem('kv.musicPaused','yes');localStorage.setItem('kv.boosts','on')})
    // Expose the running match, so the test can place viruses under a block.
    await p.route('**/match.js*',async route=>{
      const source=(await (await route.fetch()).text()),seam='const m={w,h,capacity:CAP'
      assert.ok(source.includes(seam))
      await route.fulfill({contentType:'text/javascript',body:source.replace(seam,'const m=globalThis.match={w,h,capacity:CAP')})
    })
    await p.goto(origin)
    await p.click('#play');await p.click('#last')
    for(const i of [2,3])await p.selectOption('#slot'+i,'ai')
    await p.click('#begin');await p.click('#action')
    const place=(sel,team,n=6)=>p.evaluate(([sel,team,n])=>{
      const r=document.querySelector(sel).getBoundingClientRect(),f=document.querySelector('#field').getBoundingClientRect()
      const px=(r.left+r.right)/2,py=(r.top+r.bottom)/2,port=innerHeight>innerWidth
      const [u,v]=port?[(py-f.top)/f.height,1-(px-f.left)/f.width]:[(px-f.left)/f.width,(py-f.top)/f.height]
      match.units.filter(q=>q.team===team).slice(0,n).forEach((q,i)=>{q.x=u*match.w+i*3;q.y=Math.max(9,v*match.h);q.vx=q.vy=0})
    },[sel,team,n])
    const clear=()=>p.evaluate(()=>{for(const q of match.units){q.x=match.w*(q.team%2?.8:.2)+q.x%40;q.y=match.h*(q.team>1?.75:.5)+q.y%40;q.vx=q.vy=0}
      for(const pl of match.players)pl.flags.length=0})
    await clear()
    await p.waitForFunction(()=>!document.querySelector('.veiled'))
    await p.waitForTimeout(420)
    assert.deepEqual(await opacity(p,'.hudTeam,#clock'),[1,1,1,1,1],'an uncovered score is opaque')
    // Only the block above the swarm fades, all of it and gradually.
    await place('.hudTeam[data-team="3"]',0)
    await p.waitForSelector('.hudTeam[data-team="3"].veiled')
    const early=await p.evaluate(()=>+getComputedStyle(document.querySelector('.hudTeam[data-team="3"]')).opacity)
    assert.ok(early>.5,'the change is animated, first seen at '+early)
    await p.waitForFunction(()=>+getComputedStyle(document.querySelector('.hudTeam[data-team="3"]')).opacity<.6)
    assert.equal(await p.evaluate(()=>document.querySelector('.hudTeam[data-team="1"]').classList.contains('veiled')),false)
    await clear()
    await p.waitForFunction(()=>+getComputedStyle(document.querySelector('.hudTeam[data-team="3"]')).opacity===1)
    // A flag under the block has the same effect.
    // At the very top its cloth is drawn lower than the pole stands.
    for(const y of [20,1]){
      await p.evaluate(y=>{match.players[0].flags.push({x:match.w*.5,y})},y)
      await p.waitForSelector('#clock.veiled')
      await clear()
      await p.waitForFunction(()=>!document.querySelector('.veiled'))
    }
    // The cloth reaches the clock from the left only while it looks right.
    const reach=await p.evaluate(()=>{
      const c=document.querySelector('#clock').getBoundingClientRect(),f=document.querySelector('#field').getBoundingClientRect()
      return innerHeight>innerWidth?(c.top-f.top)/f.height:(c.left-f.left)/f.width
    })
    await p.evaluate(reach=>{match.players[0].flags.push({x:match.w*reach-20,y:30})},reach)
    await p.waitForSelector('#clock.veiled')
    await clear()
    await p.waitForFunction(()=>!document.querySelector('.veiled'))
    // Active boosts at the bottom left behave alike, one row per colony.
    await p.evaluate(()=>{const e=(kind,owner)=>({kind,owner,x:640,y:400,start:0,from:match.ticks,until:match.ticks+1200})
      match.boosts.effects[0].reserve=e('reserve',0);match.boosts.effects[0].rush=e('rush',0);match.boosts.effects[1].reserve=e('reserve',1)})
    await p.waitForSelector('#boostList li')
    await place('#boostList ul:first-child li',1)
    await p.waitForSelector('#boostList ul:first-child.veiled')
    await p.waitForFunction(()=>+getComputedStyle(document.querySelector('#boostList ul')).opacity<.6)
    if(process.argv.includes('--capture'))await p.screenshot({path:'.work/overlap-'+width+'.png'})
    await clear()
    await p.waitForFunction(()=>+getComputedStyle(document.querySelector('#boostList ul')).opacity===1)
    console.log(width+'×'+height,'score, clock and boost rows fade as whole blocks and return')
    await p.close()
  }
  // Survival past the limit and the carrier of the white flag, in the score.
  for(const mode of ['survival','ctf']){
    const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
    p.setDefaultTimeout(6000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
    await p.route('**/match.js*',async route=>{
      const source=await (await route.fetch()).text()
      await route.fulfill({contentType:'text/javascript',body:source.replace('const m={w,h,capacity:CAP','const m=globalThis.match={w,h,capacity:CAP')})
    })
    await p.goto(origin)
    await p.click('#play');await p.click('#'+mode);await p.click('#begin');await p.click('#action')
    const look=()=>p.evaluate(()=>[...document.querySelectorAll('#hud .count')].map(el=>{
      const r=el.getBoundingClientRect(),css=(n,k)=>n?getComputedStyle(n)[k]:null
      return {box:[r.left,r.top,r.width,r.height].map(Math.round).join(),marked:el.classList.contains('tooMany'),
        sign:css(el.querySelector('.overgrown'),'opacity'),glow:css(el.querySelector('b span'),'animationName'),
        plate:css(el.closest('.hudTeam'),'backgroundColor')}
    }))
    const calm=await look()
    if(mode==='survival'){
      const resize=n=>p.evaluate(n=>{
        const own=match.units.filter(u=>u.team===0)
        match.units=match.units.filter(u=>u.team).concat(Array.from({length:n},(_,i)=>({...own[i%own.length]})))
        match.players[0].count=n
      },n)
      assert.ok(calm.every(c=>!c.marked && c.sign==='0' && c.glow==='none'))
      await resize(20)
      await p.waitForTimeout(150)
      assert.equal((await look())[0].marked,false,'twenty viruses still count')
      await resize(45)
      await p.waitForFunction(()=>getComputedStyle(document.querySelector('.overgrown')).opacity>.9)
      await p.waitForTimeout(500)
      const [over,other]=await look()
      assert.equal(over.glow,'tooMany')
      assert.equal(over.plate,'rgba(4, 20, 32, 0)','the dark plate melts away')
      assert.deepEqual([over.box,other],[calm[0].box,calm[1]],'the score does not move and the rival is unmarked')
      await resize(12)
      await p.waitForFunction(()=>getComputedStyle(document.querySelector('.overgrown')).opacity==0)
      assert.equal((await look())[0].marked,false)
    }else{
      const rates=()=>p.locator('.teamMeter small').evaluateAll(n=>n.map(e=>[e.dataset.shown,e.querySelectorAll('svg').length,e.textContent]))
      await p.evaluate(()=>{const u=match.units.find(u=>u.team===1),f=match.objective.flag;u.x=f.x;u.y=f.y})
      await p.waitForSelector('.teamMeter small[data-shown=flag]')
      assert.deepEqual((await rates())[1],['flag',1,''],'the carrier shows the flag and no +1')
      assert.equal(await p.locator('.teamMeter strong').first().evaluate(e=>getComputedStyle(e).color),'rgb(255, 221, 143)')
    }
    console.log(mode,'signals in the score passed')
    await p.close()
  }
  // Stacked flags. Read the drawn alpha of each composed flag over time.
  const p=await browser.newPage({viewport:{width:900,height:400}})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(origin)
  await p.waitForSelector('#play')
  const result=await p.evaluate(async()=>{
    const {createMatch,flag,moveFlag}=await import('./match.js'),{paint,backdrop,flagSide}=await import('./paint.js')
    const canvas=document.createElement('canvas');canvas.width=900;canvas.height=400
    canvas.style.cssText='position:fixed;inset:0;width:900px;height:400px;z-index:99'
    document.body.append(canvas)
    const c=canvas.getContext('2d'),bg=backdrop(900,400,false)
    const m=createMatch(900,400,3,'last',false,3,3,[1,2,3,4].map(i=>({role:'manual',team:i,color:i,level:3,temper:3})))
    m.units=[]
    let alphas=[]
    const draw=c.drawImage.bind(c)
    // Translucent flags are composed on a sheet first. Read its size on the field.
    c.drawImage=(...a)=>{if(a.length===9&&a[7]>80&&a[7]<100)alphas.push(c.globalAlpha);draw(...a)}
    const frames=async n=>{const seen=[];for(let i=0;i<n;i++){alphas=[];m.ticks++;paint(c,m,bg);seen.push(alphas);await new Promise(requestAnimationFrame)}return seen}
    flag(m,0,{x:300,y:200},0);flag(m,1,{x:600,y:200},0)
    const alone=(await frames(30)).flat()
    for(const id of [1,2,3]){m.players[id].flags.length=0;flag(m,id,{x:300,y:200},0)}
    const joining=await frames(45),stacked=joining.at(-1)
    const facing=()=>m.players.map(p=>flagSide(p.flags[0]))
    const sides=facing()
    // The first flag leaves. Nobody else turns.
    moveFlag(m,0,m.players[0].flags[0],{x:120,y:120})
    await frames(30)
    const kept=facing()
    // Beside a rim the cloth looks inward, whatever stands there.
    flag(m,0,{x:898,y:300},0);flag(m,0,{x:3,y:300},0)
    await frames(3)
    const rims=m.players[0].flags.filter(f=>f.y===300).map(f=>flagSide(f))
    m.players[0].flags.length=0;flag(m,0,{x:300,y:200},0)
    await frames(30)
    for(const id of [1,2,3])m.players[id].flags.length=0
    flag(m,3,{x:600,y:200},0)
    const leaving=await frames(45)
    // Clouds of cloth: record the free edge to compare the cadence.
    return {alone,sides,kept,rims,first:joining[1],steps:joining.map(a=>a.at(-1)),stacked,after:leaving.at(-1)}
  })
  assert.deepEqual(result.alone,[],'a flag with nothing beneath it is opaque')
  // Each newcomer looks to the less crowded side, so two flags share a side.
  assert.deepEqual(result.sides,[1,-1,1,-1])
  assert.deepEqual(result.kept.slice(1),[-1,1,-1],'standing flags keep their direction')
  assert.deepEqual(result.rims,[1,-1])
  assert.equal(result.stacked.length,2,'only a flag above another cloth is translucent')
  assert.ok(result.stacked.every(a=>a>=.65&&a<=.75),'layers '+result.stacked)
  const drops=result.steps.filter(Boolean)
  assert.ok(drops[0]>.85 && drops.every((a,i)=>!i||a<=drops[i-1]+1e-9),'fades in smoothly from '+drops[0])
  assert.deepEqual(result.after,[],'opaque again once alone')
  assert.deepEqual(errors,[])
  console.log('Directions',result.sides.join(' '),'after the first one left',result.kept.join(' '))
  console.log('Stacked flags',result.stacked.map(a=>a.toFixed(2)).join(' '),'over an opaque one')
}finally{
  await browser.close()
  server.close()
}
