import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,flag,dist2,STEP,RADIUS,CRUISE} from '../web/match.js'
import {decide,skill} from '../web/ai.js'
import {readiness} from '../web/strategy.js'
import {createSession} from '../tools/play.mjs'

function trial(level=7){
  const m=createMatch(1280,720,3,'growth',true,level,3,null,true,2)
  m.units=m.units.filter(u=>u.team===0).slice(0,40)
  m.players[0].count=40
  m.players[1].count=240
  for(let i=0;i<240;i++)m.units.push({team:1,x:800+i%15,y:355+i%10,vx:0,vy:0,alive:true})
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

test('seven levels increase route depth and allow a second real pole',()=>{
  const results=skill.map((_,i)=>plan(trial(i+1)))
  assert.deepEqual(results.map(p=>p.path.length),[1,1,1,2,2,3,3])
  assert.deepEqual(results.map(p=>!!p.secondary),[false,false,false,false,false,true,true])
  assert.deepEqual(results.at(-1).path.map(p=>p.type),['item','site','attack'])
  const m=trial()
  m.players[1].nextBot=1
  step(m)
  assert.deepEqual(m.players[1].flags,[{x:650,y:345},{x:800,y:360}])
  m.sites=[]
  m.boosts.item=null
  m.players[1].nextBot=2
  step(m)
  assert.equal(m.players[1].flags.length,1)
})

test('only observed intervals inform readiness, the novice waits and remembers nothing',()=>{
  const m=trial()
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
  assert.equal(readiness([120,480,840],1200,1),0)
  const game=createMatch(1280,720,4,'time',true,1,3,null,true)
  for(let i=0;i<719;i++)step(game)
  assert.equal(game.players[1].flags.length,0)
  assert.equal(game.sightings.sites[0],180)
  assert.equal(game.sightings.items.length,1)
  step(game)
  assert.equal(game.players[1].plan.rivals.length,0)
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
  assert.deepEqual(plan(m).path,novice.path)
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
