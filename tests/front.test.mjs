import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,flag,step} from '../web/match.js'

// Keep two staggered defenders and a distant reserve. Only the attacking
// column has a flag. Neutral noise isolates engagement from hunger and luck.
function breakthrough(count){
  const m=createMatch(1280,720,34,'last',false)
  const unit=(team,x,y)=>({team,x,y,vx:0,vy:0,alive:true})
  const column=Array.from({length:count},(_,i)=>({...unit(0,420-18*i,360),vx:30}))
  const defenders=[unit(1,500,346),unit(1,516,374),unit(1,800,550)]
  m.units=[...column,...defenders]
  m.players[0].count=count
  m.players[1].count=3
  m.nextSite=Infinity
  m.random=()=>.5
  flag(m,0,{x:900,y:360})
  let crossed=false
  for(let i=0;i<600&&m.winner===null;i++){
    step(m)
    if(m.units.some(u=>u.team===0&&u.x>550)){
      assert.deepEqual(m.players.map(p=>p.kills),[2,2])
      crossed=true
      break
    }
  }
  return {crossed,counts:m.players.map(p=>p.count),kills:m.players.map(p=>p.kills)}
}

test('a single scout cannot pass two defenders for free',()=>{
  assert.deepEqual(breakthrough(1),{crossed:false,counts:[0,2],kills:[1,1]})
})

test('a narrow column breaks through after losing its leading pair',()=>{
  assert.deepEqual(breakthrough(5),{crossed:true,counts:[3,1],kills:[2,2]})
})

test('nearby enemies close the gap without a flag, allies and distant units do not',()=>{
  for(const [distance,ally] of [[40,false],[40,true],[60,false]]){
    const m=createMatch(1280,720,1,'last',false)
    m.units=[m.units[0],m.units.at(-1)]
    for(const p of m.players)p.count=1
    if(ally)m.players[1].team=m.players[0].team
    for(const u of m.units)Object.assign(u,{x:500+distance*u.team,y:360})
    m.random=()=>.5
    step(m)
    if(ally||distance>44){
      assert.deepEqual(m.units.map(u=>u.x),[500,500+distance])
      continue
    }
    assert.ok(m.units[0].x>500 && m.units[1].x<540)
    for(let i=0;i<20;i++)step(m)
    assert.deepEqual(m.players.map(p=>p.kills),[1,1])
  }
})

test('mutually attacking swarms cannot surround a surviving invader in the dense core',()=>{
  for(const seed of [4,10,34]){
    const m=createMatch(1280,720,seed,'last',false)
    flag(m,0,{x:1011,y:151})
    flag(m,1,{x:269,y:569})
    for(let i=0;i<1200&&m.winner===null;i++){
      step(m)
      if(m.ticks<450||m.ticks%6)continue
      for(const u of m.units){
        let sides=0
        for(const v of m.units)if(v.team!==u.team){
          const dx=v.x-u.x,dy=v.y-u.y
          if(dx*dx+dy*dy<=32**2)sides|=1<<((dx>0?1:0)+(dy>0?2:0))
        }
        assert.notEqual(sides,15,'surrounded on seed '+seed+', tick '+m.ticks)
      }
    }
    assert.ok(m.players[0].kills>0)
    assert.equal(m.players[0].kills,m.players[1].kills)
  }
})
