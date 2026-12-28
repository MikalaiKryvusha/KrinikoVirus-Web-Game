import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
try{
  for(const [width,height,n] of [[568,320,4],[320,568,3],[844,390,2]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'ru-RU'})
    p.on('pageerror',e=>errors.push(e.message))
    // Give each team a deterministic effect fixture at kickoff. Keep this
    // hook in the test server, outside the shipped game.
    await p.route('**/match.js*',async route=>{
      const response=await route.fetch()
      const source=(await response.text()).replace('export function createMatch(', 'function originalMatch(')
      await route.fulfill({response,body:source+`
        export function createMatch(...args){
          const m=originalMatch(...args)
          if(m.boosts)for(const p of m.players){
            for(const kind of ['immunity','reserve','fertility']){
              m.boosts.effects[p.id][kind]={kind,owner:p.id,start:-100,from:-100,x:0,y:0,until:1200}
            }
          }
          return m
        }`})
    })
    await p.goto(url)
    await p.tap('#play')
    await p.tap('#time')
    await p.tap('#boosts')
    for(let i=2;i<n;i++)await p.selectOption('#slot'+i,'ai')
    if(n>=3)await p.selectOption('#team2','1')
    await p.tap('#begin')
    await p.tap('#action')
    await p.waitForTimeout(300)
    const rows=await p.locator('#boostList ul').evaluateAll(nodes=>nodes.map(el=>({
      color:getComputedStyle(el).color,
      count:el.children.length,top:el.offsetTop,
      inView:Array.from(el.children).every(child=>{
        const r=child.getBoundingClientRect()
        return r.left>=0 && r.top>=0 && r.bottom<=innerHeight && r.right<=innerWidth
      })
    })))
    assert.equal(new Set(rows.map(r=>r.color)).size,n)
    assert.equal(new Set(rows.map(r=>r.top)).size,n)
    assert.ok(rows.every(r=>r.count===3&&r.inView))
    await p.screenshot({path:'.work/rows-'+n+'.png'})
    await p.tap('#pause')
    const clock=await p.textContent('#boostList')
    await p.waitForTimeout(1150)
    assert.equal(await p.textContent('#boostList'),clock)
    console.log(width,height,rows)
    await p.close()
  }
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  await p.goto(url)
  await p.waitForSelector('#play')
  // Measure the actual death ink on a transparent field. Repeated hits
  // may overlap, but must never increase the radius of a single ring.
  const deaths=await p.evaluate(async()=>{
    const {paint}=await import('./paint.js')
    const canvas=document.createElement('canvas'),bg=canvas.cloneNode()
    const c=canvas.getContext('2d')
    function sample(age,collision,count){
      c.clearRect(0,0,100,100)
      const effect={x:50,y:50,team:0,age,collision}
      paint(c,{ticks:0,w:100,h:100,players:[{color:1,flags:[]}],units:[],sites:[],effects:Array(count).fill(effect)},bg)
      const data=c.getImageData(0,0,100,100).data
      let peak=0,radius=0
      for(let i=0;i<10000;i++){
        const a=data[4*i+3]
        peak=Math.max(peak,a)
        if(a)radius=Math.max(radius,Math.hypot(i%100-49.5,Math.floor(i/100)-49.5))
      }
      return {peak,radius}
    }
    return [sample(0,true,1),sample(.12,true,1),sample(.2,false,1),sample(.21,true,72),sample(.25,true,1)]
  })
  console.log('Death ink',deaths)
  assert.ok(deaths[0].peak<=140&&deaths[0].peak>deaths[1].peak&&deaths[1].peak>deaths[2].peak)
  assert.ok(deaths[2].peak>0&&deaths[3].radius<=11&&deaths[4].peak===0)
  await p.click('#settings')
  // Render the same frame at five adjacent deadlines. Detect actual
  // drawing changes, including the steady reduced-motion outline.
  const samples=channel=>p.evaluate(async channel=>{
    const {drawBoost}=await import('./boostart.js')
    const c=document.createElement('canvas').getContext('2d')
    return [Infinity,301,300,299,270,240].map(ticks=>{
      c.clearRect(0,0,100,100)
      drawBoost(c,'rush',50,50,80,.3,true,ticks/60)
      return c.getImageData(0,0,100,100).data.reduce((s,n,i)=>s+(i%4===channel?n:0),0)
    })
  },channel)
  const a=await samples(3)
  assert.ok(a[0]===a[1]&&a[1]===a[2]&&a[2]>a[3]&&a[3]>a[4]&&a[5]===a[0])
  // Hold the frame constant. Only the first site's time to expiry varies.
  const siteSamples=()=>p.evaluate(async()=>{
    const {paint}=await import('./paint.js')
    const canvas=document.createElement('canvas'),bg=canvas.cloneNode()
    document.body.append(canvas)
    const c=canvas.getContext('2d')
    const m={w:300,h:150,ticks:18,units:[],effects:[],players:[{color:1,flags:[{x:240,y:75}]}]}
    const sum=x=>c.getImageData(x,30,80,90).data.reduce((s,n,i)=>s+(i%4===3?n:0),0)
    const rows=[Infinity,301,300,299,270,240,30,1].map(ticks=>{
      c.clearRect(0,0,300,150)
      m.sites=[{x:50,y:75,life:ticks/60},{x:150,y:75,life:20}]
      paint(c,m,bg)
      return [sum(10),sum(110),sum(210)]
    })
    canvas.remove()
    return rows
  })
  const normal=await siteSamples()
  const alpha=normal.map(r=>r[0])
  assert.ok(alpha[0]===alpha[1]&&alpha[1]===alpha[2]&&alpha[2]>alpha[3]&&alpha[3]>alpha[4])
  assert.ok(alpha[4]>0&&alpha[5]===alpha[0]&&alpha[6]===alpha[4]&&alpha[7]===alpha[3])
  await p.emulateMedia({reducedMotion:'reduce'})
  const b=await samples(0)
  console.log('warning sums (alpha, reduced-motion red)',a,b)
  assert.ok(b[0]===b[1]&&b[1]!==b[2]&&b.slice(2).every(v=>v===b[2]))
  const reduced=await siteSamples()
  const steady=reduced.map(r=>r[0])
  assert.ok(steady[0]===steady[1]&&steady[1]<steady[2]&&steady.slice(2).every(v=>v===steady[2]))
  for(const [,other,pole] of [...normal,...reduced]){
    assert.equal(other,alpha[0])
    assert.equal(pole,normal[0][2])
  }
  console.log('Site warning alpha, normal and reduced',alpha,steady)
  console.log('Paint timings in ms, 2880 units',await p.evaluate(async()=>{
    const {paint}=await import('./paint.js')
    const {createMatch}=await import('./match.js')
    const roster=[1,2,3,4].map((team,id)=>({role:'ai',team,color:id+1,level:3,temper:3}))
    const m=createMatch(1280,720,1,'last',true,3,3,roster,true)
    m.units=Array.from({length:2880},(_,i)=>({x:10+i%72*17,y:10+Math.floor(i/72)*17,team:i%4,phase:i}))
    const c=document.querySelector('#field').getContext('2d')
    const bg=document.createElement('canvas')
    bg.width=1280;bg.height=720
    const medians=[]
    for(const shield of [false,true]){
      if(shield)for(const e of m.boosts.effects)e.immunity={from:-100,until:1000}
      const times=[]
      for(let i=0;i<32;i++){
        const start=await new Promise(requestAnimationFrame)
        paint(c,m,bg)
        times.push((await new Promise(requestAnimationFrame))-start)
        m.ticks++
      }
      medians.push(times.sort((a,b)=>a-b)[16])
    }
    return medians
  }))
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
