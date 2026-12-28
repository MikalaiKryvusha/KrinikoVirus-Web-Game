import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,flag,step,dist2} from '../web/match.js'

// The offset controls whether the path crosses the contact radius. No
// defender moves to intercept. A distant reserve keeps the round going.
function breakthrough(count,offset){
  const m=createMatch(1280,720,34,'last',false)
  const unit=(team,x,y)=>({team,x,y,vx:0,vy:0,alive:true})
  const column=Array.from({length:count},(_,i)=>({...unit(0,420-18*i,360),vx:30}))
  m.units=[...column,unit(1,500,360-offset),unit(1,516,360+offset),unit(1,800,550)]
  m.players[0].count=count
  m.players[1].count=3
  m.nextSite=Infinity
  m.random=()=>.5
  flag(m,0,{x:900,y:360})
  for(let i=0;i<600&&m.winner===null;i++)step(m)
  return {crossed:m.units.some(u=>u.team===0&&u.x>550),counts:m.players.map(p=>p.count),kills:m.players.map(p=>p.kills)}
}

test('a scout passes the original 14-unit gap without drawing either defender',()=>{
  assert.deepEqual(breakthrough(1,14),{crossed:true,counts:[1,3],kills:[0,0]})
})

test('actual contact costs a scout or the leading pair of a column',()=>{
  assert.deepEqual(breakthrough(1,6),{crossed:false,counts:[0,2],kills:[1,1]})
  assert.deepEqual(breakthrough(5,6),{crossed:true,counts:[3,1],kills:[2,2]})
})

function pair(distance,kind){
  const m=createMatch(1280,720,1,'last',false,3,3,null,!!kind)
  m.units=[m.units[0],m.units.at(-1)]
  for(const p of m.players)p.count=1
  for(const u of m.units)Object.assign(u,{x:500+distance*u.team,y:360})
  if(kind)m.boosts.effects[0][kind]={kind,owner:0,start:0,from:0,until:1200}
  return m
}

test('even just outside contact a nearby opponent causes no movement',()=>{
  for(const kind of [null,'berserk','rush','immunity'])for(const d of [12.01,20,40,44,60]){
    const m=pair(d,kind)
    m.random=()=>.5
    for(let i=0;i<60;i++)step(m)
    assert.deepEqual(m.units.map(u=>[u.x,u.y]),[[500,360],[500+d,360]])
  }
})

test('the same noise and flags trace exactly the same path beside a rival or in open water',()=>{
  for(const kind of [null,'berserk','rush','immunity'])for(const marked of [false,true]){
    const close=pair(32,kind),far=pair(500,kind)
    if(marked)for(const m of [close,far])flag(m,0,{x:200,y:410})
    for(let i=0;i<60;i++){
      step(close);step(far)
      assert.equal(close.units.length,2)
      assert.deepEqual(close.units[0],far.units[0])
    }
  }
})

test('opposing flag paths allow gaps but never surviving contacts',()=>{
  for(const seed of [4,10,34]){
    const m=createMatch(1280,720,seed,'last',false)
    flag(m,0,{x:1011,y:151})
    flag(m,1,{x:269,y:569})
    for(let i=0;i<1200&&m.winner===null;i++){
      step(m)
      if(m.ticks<450||m.ticks%6)continue
      const rivals=m.units.filter(u=>u.team===1)
      for(const u of m.units)if(u.team===0)
        assert.ok(rivals.every(v=>dist2(u,v)>12**2),'surviving contact at '+m.ticks)
    }
    assert.ok(m.players[0].kills>0)
    assert.equal(m.players[0].kills,m.players[1].kills)
  }
})
