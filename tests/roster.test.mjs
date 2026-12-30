import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,flag,moveFlag,outcome,teamScores,INITIAL,STEP,modeSeconds} from '../web/match.js'
import {decide} from '../web/ai.js'
import {createSession} from '../tools/play.mjs'
import {applyOrder} from '../web/network.js'

const roster=teams=>teams.map((team,i)=>({team,color:i+1,level:i+1,temper:5-i,role:'ai'}))
const game=(list,mode='last',minutes)=>createMatch(1280,720,51,mode,true,3,3,list,false,minutes)
const run=(m,n)=>{for(let i=0;i<n;i++)step(m)}

test('two, three and four colonies have independent flags, life, choices and spawn areas',()=>{
  for(const teams of [[1,2],[1,2,3],[1,2,1,2],[1,2,3,4]]){
    const m=game(roster(teams))
    assert.equal(m.units.length,teams.length*INITIAL)
    assert.ok(m.chain.length>=m.units.length)
    assert.equal(m.human,-1)
    assert.equal(new Set(m.players.map(p=>p.flags)).size,teams.length)
    run(m,720)
    for(const p of m.players) {
      assert.ok(p.count>0 && p.count<=m.chain.length)
      assert.equal(p.flags.length,1)
      assert.equal(p.count,m.units.filter(u=>u.team===p.id).length)
    }
  }
})

test('one alliance, duplicate colours, duplicate devices and a fifth seat are rejected',()=>{
  const duplicate=roster([1,2])
  duplicate[1].color=1
  const devices=roster([1,2]).map(p=>({...p,role:'human',control:'pad0'}))
  for(const bad of [[],roster([1]),roster([1,1]),duplicate,devices,roster([1,2,3,4,1])])
    assert.throws(()=>game(bad),RangeError)
  devices[1].control='pad1'
  assert.equal(game(devices).players.length,2)
})

test('neighbours on the same side are harmless, real opponents get mutual credit',()=>{
  const m=game(roster([1,1,2,3]))
  m.units=m.players.map(p=>({x:p.id<2?210:710,y:310,team:p.id,alive:true,vx:0,vy:0}))
  for(const p of m.players)p.count=1
  m.random=()=>.5
  step(m)
  assert.deepEqual(m.units.map(u=>u.team),[0,1])
  assert.deepEqual(m.players.map(p=>p.count),[1,1,0,0])
  assert.deepEqual(m.players.map(p=>p.kills),[0,0,1,1])
  assert.equal(m.winner,1)
  assert.equal(m.units.length,2)
})

test('AI targets only a rival when its ally is the nearest other colony',()=>{
  const m=game(roster([2,2,1]))
  m.units=m.players.map(p=>({x:[20,24,555][p.id],y:20,team:p.id}))
  for(const p of m.players)p.count=1
  assert.equal(decide(m,82,30,0).team,2)
  assert.equal(decide(m,82,30,1).team,2)
  assert.equal(decide(m,82,30,2).team,1)
})

test('an eliminated human can win with an ally but cannot move the ally flag',()=>{
  const entries=roster([1,2,1,2])
  entries[0].role='human'
  const m=game(entries)
  m.players[0].count=0
  assert.equal(outcome(m),null)
  assert.equal(flag(m,0,{x:10,y:15}),'invalid')
  flag(m,2,{x:90,y:90})
  assert.equal(moveFlag(m,0,m.players[2].flags[0],{x:50,y:50}),false)
  m.players[1].count=m.players[3].count=0
  assert.equal(outcome(m),1)
  m.players[2].count=0
  assert.equal(outcome(m),-1)
})

test('team totals include earlier contributions and ties',()=>{
  const m=game(roster([1,2,1,2]),'time')
  m.ticks=modeSeconds.time/STEP
  m.players[0].count=0
  m.players[0].born=17
  m.players[2].kills=3
  m.players[1].born=20
  assert.equal(outcome(m),-1)
  m.players[3].kills=1
  assert.equal(teamScores(m).get(2),21)
  assert.equal(outcome(m),2)
})

test('guest replay maps sparse seat numbers to the correct colony',()=>{
  const entries=roster([1,2])
  entries[1].role='guest'
  entries[1].seat=3
  const m=game(entries)
  applyOrder(m,{seat:3,kind:'add',point:{x:12,y:150}})
  assert.equal(m.players[1].flags.length,1)
  applyOrder(m,{seat:0,kind:'add',point:{x:2,y:5}})
  assert.equal(m.players[0].flags.length,0)
})

test('a command client can inspect a four AI match without controlling it',()=>{
  const api=createSession()
  const view=api('start',{roster:roster([1,1,2,2]),seed:72})
  assert.equal(view.colonies.length,4)
  assert.equal(view.you,null)
  assert.throws(()=>api('place',{x:3,y:5}))
  assert.equal(api('advance',{seconds:1}).seconds,1)
})

test('a lone survivor and a pair reproduce by two seconds, even after a dry spell',()=>{
  for(const n of [1,2,6]){
    const m=game(roster([1,2]))
    m.nextSite=Infinity
    m.units=[...m.units.slice(0,n),m.units.at(-1)]
    m.players[0].count=n
    m.players[1].count=1
    m.random=()=>.5
    m.sites=[{x:285,y:575,life:100}]
    for(const u of m.units)if(!u.team){u.x=285;u.y=575}
    run(m,119)
    assert.equal(m.players[0].born,0)
    step(m)
    assert.equal(m.players[0].born,1)
    run(m,100)
    m.sites[0].x+=280
    step(m)
    m.sites[0].x-=280
    run(m,119)
    assert.equal(m.players[0].born,1)
    step(m)
    assert.equal(m.players[0].born,2)
  }
})

test('Domination ranks teams once and ignores kill and population advantages',()=>{
  const m=game(roster([1,1,2,3]),'domination')
  m.players[0].kills=7
  m.players[1].kills=5
  m.players[2].kills=14
  m.players[3].kills=10
  m.objective.scores[1]=1
  m.objective.scores[2]=99
  m.ticks=7199
  assert.equal(outcome(m),null)
  m.objective.scores[2]=100
  assert.equal(outcome(m),2)
  m.objective.scores[1]=100
  assert.equal(outcome(m),-1)
  m.players[2].count=220
  assert.equal(outcome(m),-1)
  const bloom=game(roster([1,1,2,3]),'growth',2)
  bloom.ticks=7200
  bloom.players[3].count=221
  assert.equal(outcome(bloom),3)
})

test('survival keeps the best uninterrupted stretch at both thresholds',()=>{
  const m=createMatch(1280,720,94,'survival',false)
  m.random=()=>.5
  m.nextSite=Infinity
  assert.equal(m.players[0].count,12)
  run(m,120)
  m.players[0].count=21
  step(m)
  assert.equal(m.players[0].streak,0)
  assert.equal(m.players[0].longest,120)
  m.players[0].count=20
  run(m,60)
  assert.equal(m.players[0].longest,120)
  m.players[0].count=1
  run(m,65)
  assert.equal(m.players[0].longest,125)
  m.ticks=300/STEP
  assert.equal(outcome(m),2)
})

test('all timed modes start at five minutes and accept 1 through 10 whole minutes',()=>{
  const api=createSession()
  for(const mode of ['time','growth','survival','hunt']){
    assert.equal(api('start',{mode}).limitSeconds,300)
    for(let minutes=1;minutes<=10;minutes++){
      const m=game(roster([1,2]),mode,minutes)
      m.ticks=minutes*60/STEP-1
      assert.equal(outcome(m),null)
      m.ticks++
      assert.notEqual(outcome(m),null)
      assert.equal(api('start',{mode,minutes}).limitSeconds,minutes*60)
    }
    for(const minutes of [0,11,1.5,'5',null]){
      assert.throws(()=>game(roster([1,2]),mode,minutes),RangeError)
      assert.throws(()=>api('start',{mode,minutes}))
    }
  }
  assert.equal(api('start',{mode:'last'}).limitSeconds,0)
  assert.throws(()=>api('start',{mode:'last',minutes:1}))
})

test('each mode runs from a fresh API session against three bots and resolves',()=>{
  for(const mode of Object.keys(modeSeconds)){
    const api=createSession()
    const seats=roster([1,2,1,2])
    let view=api('start',{roster:seats,seed:320,mode})
    assert.equal(view.colonies.length,4)
    for(let i=0;i<10&&view.result==='playing';i++)view=api('advance',{seconds:90})
    assert.notEqual(view.result,'playing',mode)
    assert.ok(view.seconds>0)
    if(modeSeconds[mode])assert.ok(view.seconds<=modeSeconds[mode])
    console.log(mode,view.seconds,view.winnerTeam)
  }
})
