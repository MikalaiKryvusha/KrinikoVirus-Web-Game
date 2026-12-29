import test from 'node:test'
import assert from 'node:assert/strict'
import { updateSites, SITE_MIN_LIFE, SITE_MAX_LIFE, INITIAL, CRUISE, createMatch, step, drift, flag, moveFlag, randomSource, CAP, RADIUS, HALF_LIFE, STEP, duration } from '../web/match.js'
import { decide } from '../web/ai.js'
import { arts } from '../web/skills.js'
import { language } from '../web/text.js'

const run = (m,n) => { for(let i=0;i<n;i++) step(m) }
const game = () => createMatch(1160,760,1,'last',false)

test('each colony has ten removable flags, rejected commands preserve state',()=>{
  const m=game()
  for(let i=0;i<10;i++) assert.equal(flag(m,0,{x:i*80,y:0}),'add')
  assert.equal(flag(m,0,{x:-1,y:0}),'invalid')
  assert.equal(flag(m,0,{x:840,y:0}),'limit')
  assert.equal(flag(m,1,{x:0,y:0}),'add')
  assert.equal(flag(m,0,{x:0,y:0}),'remove')
  assert.equal(flag(m,0,{x:840,y:0}),'add')
  assert.equal(m.players[1].flags.length,1)
  for(const p of [...m.players[0].flags]) assert.equal(flag(m,0,p),'remove')
  assert.equal(m.players[0].flags.length,0)
})

test('move at capacity is atomic, failed moves keep the old flag',()=>{
  const m=game()
  for(let i=0;i<10;i++) flag(m,0,{x:55*i,y:150})
  const flags=m.players[0].flags
  const p=flags[0]
  assert.equal(moveFlag(m,0,p,flags[1]),false)
  assert.equal(moveFlag(m,1,p,{x:50,y:95}),false)
  assert.equal(moveFlag(m,0,p,{x:NaN,y:0}),false)
  assert.deepEqual(p,{x:0,y:150})
  assert.equal(moveFlag(m,0,p,{x:1000,y:550}),true)
  assert.equal(flags.length,10)
  assert.ok(flags.includes(p))
  assert.deepEqual(p,{x:1000,y:550})
})

test('the nearer field biases stochastic direction, all poles stay finite',()=>{
  const rng=randomSource(33)
  let right=0, left=0, north=0
  for(let n=0;n<10000;n++) {
    const u={x:0,y:0,vx:0,vy:0}
    drift(u,[{x:-360,y:0},{x:200,y:0},{x:0,y:-240}],rng)
    if(u.vx>0)right++
    if(u.vx<0)left++
    if(u.vy<0)north++
  }
  assert.ok(right>left*2 && left>10 && north>left)
  const u={x:0,y:0,vx:0,vy:0}
  drift(u,[{x:0,y:0}],()=>0)
  assert.ok(Number.isFinite(u.x+u.y))
})

test('Brownian motion breaks a symmetric tie to either side',()=>{
  let left=0,right=0
  for(let i=1;i<=200;i++){
    const u={x:0,y:0,vx:0,vy:0}, rand=randomSource(i*3119)
    for(let n=0;n<720;n++) drift(u,[{x:250,y:0},{x:-250,y:0}],rand)
    if(u.x<-100)left++
    if(u.x>100)right++
  }
  console.log({left,right})
  assert.ok(left>60 && right>60 && left+right>190)
})

test('slow drift and lateral motion coexist, sites remain reachable',()=>{
  let x=0,y=0,arrivals=0
  for(let i=0;i<400;i++) {
    const u={x:0,y:0,vx:0,vy:0}, rand=randomSource(i*3119+1)
    for(let n=0;n<16/STEP;n++) {
      drift(u,[{x:380,y:0}],rand)
      if(n===119) { x+=u.x; y+=u.y**2 }
    }
    if(Math.hypot(u.x-380,u.y)<RADIUS) arrivals++
  }
  console.log({mean:x/400,lateral:Math.sqrt(y/400),arrivals})
  assert.ok(x/400>51 && x/400<63 && Math.sqrt(y/400)>10 && Math.sqrt(y/400)<20 && arrivals>350)
})

test('crowds grow without hiding inside a flag, close flags stay finite',()=>{
  for (const n of [1,2]) {
    const m=game(), p={x:m.w*.21,y:m.h*.79,life:18}
    m.sites=[p]; m.nextSite=2000
    flag(m,0,p)
    if (n===2) flag(m,0,{x:p.x+64,y:p.y})
    run(m,600)
    const swarm=m.units.filter(u=>u.team===0)
    assert.ok(swarm.length>60 && swarm.length<=CAP)
    assert.ok(swarm.filter(u=>Math.hypot(u.x-p.x,u.y-p.y)<22).length < swarm.length*.24)
    assert.ok(swarm.every(u=>Number.isFinite(u.x+u.y)))
  }
})

test('away from all sites half survive on average, no births or kills',()=>{
  let count=0
  for(let seed=1;seed<=20;seed++) {
    const m=createMatch(4000,2000,seed,'last',false)
    m.nextSite=5000
    run(m,HALF_LIFE/STEP)
    for(const p of m.players) {count+=p.count;assert.equal(p.born+p.kills,0)}
  }
  console.log({survival:count/(40*INITIAL)})
  assert.ok(Math.abs(count/(40*INITIAL)-.5)<.055)
})

// @guard enemy-contact
// THREAT: enemies survive a touch or one virus kills several neighbours.
// PROVED-AGAINST: 2fe0740, with neutral jitter and a nonlethal decay draw.
// GAP: sampled positions at the end of each simulation step.
// ON-REAL-PATH: Chromium Hunt match, testcases/reports/2026-12-28_contact.md
test('first touch across grid cells kills both opponents and freezes the draw',()=>{
  const m=game()
  m.units=[m.units[0],m.units.at(-1)]
  // Neutral noise leaves both at rest, just beyond the contact threshold.
  for(const u of m.units) Object.assign(u,{x:510+u.team*12.01,y:330})
  for(const p of m.players) {
    p.count=1
    flag(m,p.id,{x:510,y:330})
  }
  m.random=()=>.5
  step(m)
  assert.deepEqual(m.players.map(p=>p.kills),[0,0])
  assert.equal(m.units.length,2)
  assert.ok(Math.abs(m.units[1].x-m.units[0].x-12.01)<1e-8)
  m.units[1].x=m.units[0].x+12
  step(m)
  assert.equal(m.units.length,0)
  assert.deepEqual(m.effects.map(e=>e.collision),[true,true])
  assert.deepEqual(m.players.map(p=>[p.count,p.flags.length]),[[0,0],[0,0]])
  assert.equal(m.winner,-1)
  step(m)
  assert.equal(m.ticks,2)
  assert.deepEqual(m.players.map(p=>p.kills),[1,1])
  assert.equal(flag(m,0,{x:0,y:0}),'invalid')
})

test('a crowded collision trades one for one, even when a victim is still in the grid',()=>{
  for(const teams of [[1,0,1],[0,1,1],[0,0,1,1,0,1]]){
    const m=game()
    m.units=teams.map(team=>({x:500,y:300,team,vx:0,vy:0,alive:true}))
    for(const p of m.players)p.count=teams.filter(t=>t===p.id).length
    m.random=()=>.5
    step(m)
    const pairs=Math.floor(teams.length/2)
    assert.deepEqual(m.players.map(p=>p.kills),[pairs,pairs])
    assert.deepEqual(m.units.map(u=>u.team),teams.length===3?[1]:[])
    assert.deepEqual(m.players.map(p=>p.count),[0,m.units.length])
    assert.equal(m.effects.length,2*pairs)
  }
})

test('two swarms moving towards one flag leave no touching opponents alive',()=>{
  const m=game()
  for(const p of m.players)flag(m,p.id,{x:m.w/2,y:m.h/2})
  for(let i=0;i<20/STEP && m.winner===null;i++){
    step(m)
    const rivals=m.units.filter(u=>u.team===1)
    for(const u of m.units)if(u.team===0){
      for(const v of rivals){
        if((u.x-v.x)**2+(u.y-v.y)**2<=12**2)assert.fail('surviving pair at tick '+m.ticks)
      }
    }
  }
  assert.ok(m.players[0].kills>0)
  assert.equal(m.players[0].kills,m.players[1].kills)
})

test('timed score stays open past 90 seconds and resolves at five minutes',()=>{
  const m=createMatch(1280,720,94,'time',false)
  m.ticks=90/STEP-1
  step(m)
  assert.equal(m.winner,null)
  assert.equal(duration,300)
  m.ticks=300/STEP-2
  m.players[0].born=20
  m.players[1].kills=24
  const p={x:150,y:350,life:.001};m.sites=[p]
  step(m)
  assert.notEqual(m.sites[0],p)
  assert.equal(m.winner,null)
  step(m)
  assert.equal(m.winner,2)
  assert.equal(m.ticks*STEP,300)
})

test('35 combinations, personality shifts target at constant skill',()=>{
  for(let level=1;level<=7;level++){
    const choices=[]
    for(let temper=1;temper<=5;temper++){
      const m=createMatch(1160,760,4,'last',true,level,temper)
      const [a,b]=m.players
      for(const u of m.units) Object.assign(u,{x:u.team?650:340,y:500})
      m.sites=[{x:665,y:495,life:10}]
      m.capacity=INITIAL*1.35
      choices.push(decide(m,RADIUS,CRUISE).x)
      assert.equal(a.count,b.count)
      assert.equal(m.players[1].nextBot,arts.ticks[level-1])
      m.ticks=m.players[1].nextBot-1
      step(m)
      // One goal, now and then a second one.
      assert.ok(b.flags.length>=1 && b.flags.length<=2)
    }
    // A rival without food starves while the colony grows. Strong players
    // foresee the win whatever their temperament.
    if(level<5)assert.equal(choices[0],665)
    assert.equal(choices.at(-1),340)
    for(let i=1;i<5;i++)assert.ok(choices[i]<=choices[i-1],'level '+level+' '+choices)
  }
  assert.throws(()=>createMatch(1160,760,4,'last',true,0),RangeError)
  assert.throws(()=>createMatch(1160,760,4,'last',true,3,6),RangeError)
})

test('a master can choose a vanishing site and redirects only after it disappears',()=>{
  const m=createMatch(1160,760,1,'last',true,7)
  const bot=m.players[1]
  m.sites=[{x:910,y:160,life:STEP},{x:700,y:160,life:20}]
  assert.equal(decide(m,RADIUS,CRUISE).x,910)
  bot.nextBot=1
  step(m)
  assert.deepEqual(bot.flags,[{x:700,y:160}])
})

test('language uses explicit preference, list and fallback',()=>{
  assert.equal(language('en',['ru-RU']),'en')
  assert.equal(language(null,['de','ru-BY']),'de')
  assert.equal(language(null,['zz','ru-BY']),'ru')
  assert.equal(language('bad',['zz']),'en')
  assert.equal(language('ar-EG',['en']),'ar')
  assert.equal(language('ZH_Hans_CN',[]),'zh')
})

test('growth sites last longer and coexist, with rare empty intervals',()=>{
  const counts=[0,0,0,0,0]
  const starts=[]
  for(let seed=1;seed<=64;seed++){
    const m=createMatch(1280,720,seed)
    for(m.ticks=1;m.ticks<=900/STEP;m.ticks++){
      const before=m.spawned
      updateSites(m)
      if(m.ticks<180) assert.equal(m.sites.length,0)
      if(m.ticks===180) assert.equal(m.sites.length,1)
      if(before!==m.spawned){
        const q=m.sites.at(-1)
        assert.ok(q.life>=SITE_MIN_LIFE && q.life<=SITE_MAX_LIFE)
        assert.ok(q.x>=95 && q.x<=m.w-95 && q.y>=95 && q.y<=m.h-95)
        starts.push(q.life)
      }
      assert.ok(m.sites.length<=4)
      if(m.ticks>180)counts[m.sites.length]++
    }
  }
  const total=counts.reduce((a,b)=>a+b)
  const percentages=counts.map(n=>Math.round(n*1000/total)/10)
  console.log({percentages,sites:starts.length})
  assert.ok(percentages[0]>0 && percentages[0]<8)
  assert.ok(percentages[1]>20 && percentages[2]>20 && percentages[3]>2)
  assert.ok(Math.max(...starts)-Math.min(...starts)>30)
})

test('placement order, including a moved flag, cannot affect a seeded match',()=>{
  const a=game(), b=game(), c=game()
  const near={x:390,y:600},far={x:1100,y:600}
  flag(a,0,near);flag(a,0,far)
  flag(b,0,far);flag(b,0,near)
  flag(c,0,far);flag(c,0,{x:1150,y:200})
  moveFlag(c,0,c.players[0].flags[1],near)
  for(const m of [a,b,c]) run(m,240)
  assert.deepEqual(a.units,b.units)
  assert.deepEqual(a.units,c.units)
  assert.deepEqual(a.sites,b.sites)
})

test('an approaching swarm can turn towards a closer flag behind it',()=>{
  const r=randomSource(5791)
  let turned=0,away=0
  for(let i=0;i<1000;i++){
    const u={x:0,y:0,vx:-CRUISE,vy:0}
    const flags=[{x:-360,y:0},{x:120,y:0}]
    for(let n=0;n<180;n++)drift(u,flags,r)
    if(u.x>12)turned++
    if(u.x< -12)away++
  }
  console.log({turned,away})
  assert.ok(turned>650 && turned>3*away)
})

test('a stream emerges with a nearby flag and can be absent far away',()=>{
  const runs=gap=>Array.from({length:8},(_,seed)=>{
    const random=randomSource((seed+1)*3119)
    const flags=[{x:0,y:0},{x:gap,y:0}]
    let passed=0
    for(let i=0;i<110;i++){
      const u={x:random()*80-40,y:random()*80-40,vx:0,vy:0}
      for(let j=0;j<720;j++)drift(u,flags,random)
      if(u.x>135)passed++
    }
    return passed
  })
  const near=runs(260), far=runs(980)
  console.log({near,far})
  assert.ok(near.every(n=>n>1 && n<55))
  assert.ok(far.includes(0) && Math.max(...far)<Math.min(...near))
})
