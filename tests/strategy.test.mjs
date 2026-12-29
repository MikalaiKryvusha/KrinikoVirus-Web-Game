import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,flag,dist2,STEP,RADIUS,CRUISE} from '../web/match.js'
import {decide} from '../web/ai.js'
import {arts} from '../web/skills.js'
import {readiness} from '../web/strategy.js'
import {createSession} from '../tools/play.mjs'

function trial(level=7,size=240){
  const m=createMatch(1280,720,3,'growth',true,level,3,null,true,2)
  m.units=m.units.filter(u=>u.team===0).slice(0,40)
  m.players[0].count=40
  m.players[1].count=size
  for(let i=0;i<size;i++)m.units.push({team:1,x:800+i%15,y:355+i%10,vx:0,vy:0,alive:true})
  m.sites=[{x:800,y:360,life:60},{x:510,y:360,life:60},{x:420,y:140,life:60}]
  m.boosts.item={x:650,y:345,kind:'budding',until:1080}
  m.nextSite=Infinity
  return m
}
function plan(m){
  const out={}
  decide(m,RADIUS,CRUISE,1,STEP,out)
  return out
}

// Copy a colony in place until it has the wanted size.
function grow(m,id,size){
  const own=m.units.filter(u=>u.team===id)
  for(let i=m.players[id].count;i<size;i++)m.units.push({...own[i%own.length]})
  m.players[id].count=size
  return m
}
// Techniques come and go with the moment, so average over many of them.
function habit(build,read,moments=60){
  return arts.ticks.map((_,i)=>{
    const m=build(i+1)
    let sum=0
    for(let k=0;k<moments;k++){
      m.ticks=480*k;m.players[1].plan=undefined;m.players[1].turns=k
      if(m.boosts.item)m.boosts.item.until=m.ticks+1080
      sum+=read(plan(m))
    }
    return sum/moments
  })
}
test('seven levels plan deeper step by step and send only the surplus to further poles',()=>{
  const still=level=>Object.assign(trial(level),{limitSeconds:1e9})
  const depth=habit(still,p=>p.path.length)
  console.log('legs of a route',depth.map(v=>v.toFixed(2)).join(' '))
  for(let i=1;i<7;i++)assert.ok(depth[i]>=depth[i-1]-.1,'depth '+depth)
  assert.ok(depth[0]>1 && depth[0]<1.3 && depth[6]===3)
  // A strong rival nearby leaves no easy prey. One site feeds about 170
  // viruses, so a good player keeps the swarm there and sends a thin stream
  // for the pickup. A weak one leaves the site as a whole.
  // The pickup is a Stimulant, which works only at home. Since 29 December 2026
  // Budding breeds anywhere, so a whole swarm may leave the site for it.
  const lean=arts.ticks.map((_,i)=>{const m=grow(trial(i+1,190),0,400);m.boosts.item.kind='fertility';return plan(m)})
  for(const p of lean.slice(0,3))assert.equal(p.path[0].type,'item')
  for(const p of lean.slice(4)){
    const goals=[p.path[0],...p.extra].map(({x,y})=>x+','+y)
    assert.ok(goals.includes('800,360')&&goals.includes('650,345'),'home and pickup '+goals)
  }
  // Forty viruses are easy prey for a crowd. Strong players see it, go for
  // the kill and close the flanks with further poles.
  const crowded=arts.ticks.map((_,i)=>plan(grow(trial(i+1),1,600)))
  const poles=habit(level=>grow(still(level),1,600),p=>1+p.extra.length)
  console.log('poles of a crowd',poles.map(v=>v.toFixed(2)).join(' '))
  for(let i=1;i<7;i++)assert.ok(poles[i]>=poles[i-1]-.1,'poles '+poles)
  assert.ok(poles[0]>1 && poles[0]<1.4 && poles[6]>=3)
  assert.equal(crowded.at(-1).path[0].type,'attack')
  const [centre]=[{x:320,y:542}],flanks=crowded.at(-1).extra
  assert.ok(flanks.length>=2,'poles '+flanks.length)
  assert.ok(flanks.filter(f=>Math.hypot(f.x-centre.x,f.y-centre.y)<2*RADIUS).length===2)
  // The simulation plants exactly the planned poles and releases old ones.
  const m=grow(trial(),1,600)
  m.players[1].nextBot=1
  step(m)
  const bot=m.players[1]
  assert.equal(bot.flags.length,1+bot.plan.extra.length)
  assert.ok(bot.flags.some(f=>f.x===650&&f.y===345))
  for(const goal of bot.plan.extra)assert.ok(bot.flags.some(f=>Math.hypot(f.x-goal.x,f.y-goal.y)<1e-2))
  // Browsers differ in the last bit of a cosine, so goals are rounded.
  for(const f of bot.flags)for(const v of [f.x,f.y])assert.ok(Math.abs(v*1000-Math.round(v*1000))<1e-6,'goal '+v)
  m.sites=[]
  m.boosts.item=null
  bot.nextBot=2
  step(m)
  assert.equal(bot.flags.length,1+bot.plan.extra.length)
  assert.ok(bot.plan.extra.length<=2)
})

test('only observed intervals inform readiness, the novice waits and remembers next to nothing',()=>{
  const m=grow(trial(),0,400)
  m.sites=[]
  m.boosts.item=null
  m.ticks=1200
  m.sightings.sites=[120,480,840]
  m.sightings.items=[180,540,900]
  const seen=plan(m)
  assert.equal(seen.growthDue,1)
  assert.ok(seen.itemDue>.8)
  m.sightings={sites:[],items:[]}
  const unseen=plan(m)
  assert.equal(unseen.growthDue,0)
  assert.notDeepEqual(seen.path[0],unseen.path[0])
  const due=arts.ticks.map((_,i)=>readiness([120,480,840],1200,i+1))
  for(let i=1;i<7;i++)assert.ok(due[i]>due[i-1])
  assert.ok(due[0]>0 && due[0]<.05)
  const game=createMatch(1280,720,4,'time',true,1,3,null,true)
  for(let i=0;i<719;i++)step(game)
  assert.equal(game.players[1].flags.length,0)
  assert.equal(game.sightings.sites[0],180)
  assert.equal(game.sightings.items.length,1)
  step(game)
  // It sees where a rival is and hardly where it is going.
  const [rival]=game.players[1].plan.rivals
  assert.ok(Math.hypot(rival.aim.x-rival.x,rival.aim.y-rival.y)<5)
})

test('changing only a visible enemy flag changes the predicted interception',()=>{
  const m=trial()
  m.sites=[]
  m.boosts.item=null
  m.players[1].temper=5
  flag(m,0,{x:540,y:360})
  const master=plan(m)
  m.players[1].level=1
  const novice=plan(m)
  flag(m,0,{x:540,y:360})
  flag(m,0,{x:100,y:660})
  // A novice hardly notices, its goal moves by a hair.
  const [now]=plan(m).path,[then]=novice.path
  assert.ok(now.type===then.type && Math.hypot(now.x-then.x,now.y-then.y)<3)
  m.players[1].level=7
  assert.notDeepEqual(plan(m).path[0],master.path[0])
  assert.ok(dist2(plan(m).rivals[0].aim,master.rivals[0].aim)>100**2)
})

test('level seven works in command sessions, endpoints are validated independently',()=>{
  const api=createSession()
  assert.equal(api('start').rival.level,4)
  assert.equal(api('start',{level:7}).rival.level,7)
  for(const bad of [{level:8},{level:0},{level:6.5},{temper:6}])assert.throws(()=>api('start',bad))
})
