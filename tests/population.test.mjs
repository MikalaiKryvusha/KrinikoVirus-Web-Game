import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,flag,INITIAL,STEP} from '../web/match.js'
import {MatchHistory} from '../web/history.js'

function setup(boosts=true){
  const m=createMatch(1280,720,19,'time',false,3,3,null,boosts)
  m.nextSite=Infinity
  if(boosts)m.boosts.next=Infinity
  m.history=new MatchHistory(m)
  return m
}

test('ordinary growth on an occupied site continues past 720 without boosts',()=>{
  const m=setup(false),site={x:m.w*.21,y:m.h*.79,life:240}
  m.sites=[site]
  flag(m,0,site)
  while(m.ticks<160/STEP&&m.players[0].count<800)step(m)
  const p=m.players[0]
  console.log('Ordinary growth',p.count,p.born,'at tick',m.ticks)
  assert.ok(p.count>=800)
  assert.equal(p.count,m.units.filter(u=>u.team===0).length)
  assert.ok(m.history.totalBorn(p)>=p.count)
})

test('Budding can grow through several spatial allocations with Biophobia active',()=>{
  const m=setup()
  for(const [id,effects] of m.boosts.effects.entries()){
    for(const kind of id?['reserve','phobia']:['reserve','budding']){
      effects[kind]={kind,owner:id,start:0,from:0,until:1200}
    }
  }
  m.random=()=>.00001
  const p=m.players[0],sizes=new Set([m.chain.length])
  for(let i=1;i<=5;i++){
    step(m)
    sizes.add(m.chain.length)
    assert.equal(p.count,INITIAL*2**i)
    assert.equal(p.born,p.count-INITIAL)
    assert.ok(m.chain.length>=m.units.length&&m.fear.distance2.length>=m.units.length)
    assert.ok(m.units.every(u=>Number.isFinite(u.x+u.y)))
    assert.equal(m.history.peaks[0].count[0],p.count)
  }
  console.log('Budding',p.count,'buffers',[...sizes])
  assert.ok(sizes.size>=3)
  delete m.boosts.effects[0].budding
  m.random=()=>.5
  const late=m.units.at(-1),other=m.units.find(u=>u.team===1)
  Object.assign(late,{x:680,y:350,vx:0,vy:0,noiseX:0,noiseY:0})
  Object.assign(other,{x:700,y:350,vx:0,vy:0,noiseX:0,noiseY:0})
  step(m)
  assert.ok(late.x<680,'a newborn beyond the original buffer reacts to Biophobia')
  Object.assign(late,{x:other.x,y:other.y})
  step(m)
  assert.ok(!late.alive&&!other.alive)
  assert.deepEqual(m.players.map(q=>q.kills),[1,1])
  assert.equal(m.history.totalBorn(p),3520)
  assert.equal(p.count,3519)
})

test('the history and team totals retain large figures after a wipeout',()=>{
  const m=setup()
  m.players[0].born=12345678
  m.players[0].count=0
  m.players[0].kills=23456789
  m.ticks=120
  m.history.record(m)
  const sample=m.history.samples.get(120)
  assert.equal(m.history.totalBorn(m.players[0]),12345678+INITIAL)
  assert.equal(sample.lost[0],12345678+INITIAL)
  assert.equal(sample.score[0],12345678+23456789)
})
