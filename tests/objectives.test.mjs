import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createMatch,step,teamScores,outcome,flag} from '../web/match.js'
import {createSession,observe} from '../tools/play.mjs'
import {roomFixture} from './room-fixture.mjs'
import {exchange} from '../rooms/worker.mjs'

const run=(m,ticks)=>{for(let i=0;i<ticks;i++)step(m)}
const unit=(team,x,y=360)=>({team,x,y,alive:true,vx:0,vy:0,phase:0})
function trial(mode,teams=[1,2],boosts=false){
  const roster=teams.map((team,i)=>({team,role:'manual',color:i+1,level:4,temper:3}))
  const m=createMatch(1280,720,101,mode,false,4,3,roster,boosts)
  m.random=()=>.5
  m.nextSite=Infinity
  if(boosts)m.boosts.next=Infinity
  m.units=m.players.map(p=>unit(p.id,60+p.id*80,110))
  for(const p of m.players)p.count=1
  return m
}
function place(m,id,x,y=360){
  const u=unit(id,x,y)
  m.players[id].count++
  m.units.push(u)
  return u
}

test('one point pays one per second, both allies together earn two without a reset',()=>{
  const m=trial('domination',[3,1,3]),o=m.objective
  const [a,b]=o.points
  place(m,0,a.x)
  step(m)
  assert.equal(a.team,3)
  run(m,59)
  assert.equal(o.scores[3],0)
  step(m)
  assert.equal(o.scores[3],1)
  place(m,2,b.x)
  step(m)
  assert.equal(o.rates[3],2)
  run(m,600)
  assert.equal(teamScores(m).get(3),21)
  assert.deepEqual(observe(m).teamScores,{1:0,3:21})
  assert.equal(a.team,3)
  assert.equal(b.team,3)
  run(m,2370)
  assert.equal(m.winner,3)
  assert.equal(o.scores[3],100)
})

test('ownership persists without troops, capture switches income, only zero sites drain',()=>{
  const m=trial('domination'),o=m.objective,[a,b]=o.points
  const u=place(m,0,a.x)
  step(m)
  u.x=b.x
  run(m,601)
  assert.equal(o.scores[1],20)
  const rival=place(m,1,a.x)
  step(m)
  assert.deepEqual(o.rates,{1:1,2:1})
  run(m,300)
  assert.deepEqual(o.scores,{1:25,2:5})
  u.y=240
  rival.x=b.x
  step(m)
  assert.deepEqual(o.rates,{1:0,2:2})
  run(m,299)
  assert.equal(o.scores[1],25)
  step(m)
  assert.equal(o.scores[1],24)
  assert.equal(o.scores[2],15)
})

test('both teams fill their meters at exactly the same instant',()=>{
  const m=trial('domination')
  place(m,0,m.objective.points[0].x)
  place(m,1,m.objective.points[1].x)
  run(m,6000)
  assert.equal(outcome(m),null)
  step(m)
  assert.equal(m.winner,-1)
  assert.deepEqual(m.objective.scores,{1:100,2:100})
})

test('allies share a zone, hostile presence contests only that zone, leaving restores control',()=>{
  const m=trial('domination',[1,1,2]),o=m.objective,[a,b]=o.points
  assert.equal(a.team,null)
  assert.equal(a.contested,false)
  place(m,0,a.x-20)
  place(m,1,a.x,340)
  place(m,2,b.x)
  step(m)
  assert.equal(a.team,1)
  assert.equal(a.contested,false)
  assert.deepEqual(o.rates,{1:1,2:1})
  const u=place(m,2,a.x+20)
  step(m)
  assert.equal(a.team,null)
  assert.ok(a.contested)
  assert.equal(b.contested,false)
  assert.deepEqual(o.rates,{1:0,2:1})
  run(m,120)
  assert.deepEqual(o.scores,{1:0,2:2})
  u.y=450
  step(m)
  assert.equal(a.team,1)
  assert.equal(a.contested,false)
  assert.deepEqual(o.rates,{1:1,2:1})
})

test('a fractional lead drains to zero and is not restored on recapture',()=>{
  const m=trial('domination'),o=m.objective
  const unitA=place(m,0,o.points[0].x)
  run(m,119)
  unitA.y=200
  const unitB=place(m,1,o.points[0].x)
  step(m)
  assert.equal(o.gains[1],59)
  run(m,600)
  assert.equal(o.scores[1],0)
  assert.equal(o.gains[1],0)
  unitB.y=100
  unitA.y=360
  run(m,60)
  assert.equal(o.scores[1],0)
  step(m)
  assert.equal(o.scores[1],1)
})

test('a remaining team still needs the target, total extinction draws',()=>{
  for(const mode of ['ctf','domination']){
    const m=trial(mode)
    m.players[1].count=0
    m.objective.scores[1]=99
    assert.equal(outcome(m),null)
    m.players[0].count=0
    assert.equal(outcome(m),-1)
  }
})

test('contact pickup after combat, live carrier follows movement and drops before transfer',()=>{
  const m=trial('ctf'),o=m.objective
  const u=place(m,0,640)
  place(m,1,640)
  step(m)
  assert.ok(!u.alive)
  assert.equal(o.carrier,null)
  const carrier=place(m,0,640)
  step(m)
  carrier.x=690
  run(m,59)
  assert.equal(o.scores[1],0)
  step(m)
  assert.equal(o.scores[1],1)
  assert.equal(o.flag.x,690)
  place(m,1,690)
  const heir=place(m,1,705)
  step(m)
  assert.equal(o.carrier,null)
  assert.deepEqual(o.flag,{x:690,y:360,team:null,player:null})
  step(m)
  assert.equal(o.carrier,heir)
  run(m,298)
  assert.equal(o.scores[1],1)
  step(m)
  assert.equal(o.scores[1],0)
  assert.equal(o.scores[2],4)
  run(m,601)
  assert.equal(o.scores[1],0)
})

test('flag follows a surviving immune carrier, then drops on a blast and on starvation',()=>{
  const m=trial('ctf',[1,2],true),o=m.objective
  const u=place(m,0,640)
  step(m)
  m.boosts.effects[0].immunity={until:100}
  place(m,1,640)
  step(m)
  assert.equal(o.carrier,u)
  delete m.boosts.effects[0].immunity
  // The blast kills the nearest third, rounded. One target alone is pushed.
  place(m,0,610)
  place(m,1,685)
  m.boosts.item={x:685,y:360,kind:'biobomb',until:120}
  step(m)
  assert.equal(o.carrier,null)
  assert.equal(u.alive,false)
  const fresh=place(m,0,o.flag.x,o.flag.y)
  step(m)
  assert.equal(o.carrier,fresh)
  m.random=()=>0
  step(m)
  assert.equal(o.carrier,null)
  assert.equal(o.flag.x,fresh.x)
})

test('only one living carrier, even with allies, race to exactly 100',()=>{
  const m=trial('ctf',[2,2,1])
  place(m,0,630)
  const enemy=place(m,2,650)
  step(m)
  assert.equal(m.objective.carrier,null)
  enemy.x=760
  place(m,1,640,374)
  step(m)
  assert.equal(m.objective.flag.team,2)
  run(m,5999)
  assert.equal(m.winner,null)
  assert.equal(teamScores(m).get(2),99)
  step(m)
  assert.equal(m.winner,2)
  assert.equal(teamScores(m).get(2),100)
  assert.equal(observe(m).objective.target,100)
})

test('a pole alone cannot claim the flag, command snapshots hide carrier internals',()=>{
  const m=trial('ctf')
  flag(m,0,{x:640,y:360})
  step(m)
  assert.equal(m.objective.carrier,null)
  assert.deepEqual(observe(m).objective.flag,{x:640,y:360,team:null,player:null})
  const api=createSession()
  assert.throws(()=>api('start',{mode:'kills'}))
  assert.throws(()=>api('start',{mode:'ctf',minutes:1}))
  assert.equal(api('start',{mode:'ctf'}).limitSeconds,0)
  assert.throws(()=>api('start',{mode:'domination',minutes:3}))
  api('start',{mode:'ctf',seed:1})
  api('place',{x:640,y:360})
  const {x,y}=api('advance',{seconds:10}).objective.flag
  assert.deepEqual(api('move',{x:640,y:360,toX:x,toY:y}).you.flags,[{x,y}])
})

test('the room validates both modes and their time settings',async()=>{
  for(const mode of ['domination','ctf']){
    const {db}=roomFixture(),auth=randomUUID()
    const {room,supportsObjectives}=await exchange(db,{op:'create',auth})
    assert.equal(supportsObjectives,true)
    const players=[0,1].map(seat=>({seat,team:seat+1,role:'ai',level:4,temper:3,color:seat+1}))
    const start={room,auth,players,w:1280,h:720,mode,op:'start',confirm:true}
    await assert.rejects(exchange(db,{...start,mode:'kills'}),e=>e===400)
    await assert.rejects(exchange(db,{...start,minutes:1}),e=>e===400)
    const res=await exchange(db,start)
    assert.equal(res.match.mode,mode)
    assert.equal(res.match.minutes,undefined)
  }
})
