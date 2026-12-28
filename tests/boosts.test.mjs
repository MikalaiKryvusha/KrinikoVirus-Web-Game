import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,STEP,flag,dist2,modeSeconds,CRUISE} from '../web/match.js'
import {createSession} from '../tools/play.mjs'

const game=(seed=1,enabled=true)=>createMatch(1333,750,seed,'time',false,3,3,null,enabled)
function run(m,ticks){for(let i=0;i<ticks;i++)step(m)}
function scene(kind,positions){
  const m=game()
  m.random=()=>.5
  m.nextSite=Infinity
  m.units=positions.map(([team,x,y=320])=>({team,x,y,vx:0,vy:0,alive:true}))
  for(const p of m.players)p.count=m.units.filter(u=>u.team===p.id).length
  m.boosts.item={x:500,y:320,kind,until:1081}
  return m
}

test('off by default, independent pickup stream, expiry, retry and all modes',()=>{
  assert.equal(createMatch(1280,720).boosts,null)
  for(const mode of Object.keys(modeSeconds)){
    const m=createMatch(1280,720,33,mode,false,3,3,null,true)
    const plain=createMatch(1280,720,33,mode,false)
    assert.ok(m.boosts.next>=6/STEP&&m.boosts.next<=10/STEP)
    run(m,m.boosts.next-1)
    assert.equal(m.boosts.item,null)
    step(m)
    const item=m.boosts.item
    assert.ok(item)
    assert.ok(m.units.every(u=>dist2(u,item)>24**2))
    assert.equal(item.until-m.ticks,18/STEP)
    run(m,18/STEP-1)
    assert.equal(m.boosts.item,item)
    step(m)
    assert.equal(m.boosts.item,null)
    assert.equal(m.boosts.active,null)
    const wait=m.boosts.next-m.ticks
    assert.ok(wait>=12/STEP&&wait<=20/STEP)
    run(m,wait)
    assert.ok(m.boosts.item)
    run(plain,m.ticks)
    assert.deepEqual(m.sites,plain.sites)
    assert.deepEqual(m.units,plain.units)
  }
  const blocked=game()
  blocked.boosts.random=()=>.5
  blocked.sites=[{x:blocked.w/2,y:blocked.h*.55,life:100}]
  blocked.nextSite=Infinity
  run(blocked,blocked.boosts.next)
  assert.equal(blocked.boosts.item,null)
  blocked.sites=[]
  run(blocked,1/STEP)
  assert.ok(blocked.boosts.item)
})

test('a pair lost to contact cannot make the spawn point reachable',()=>{
  const m=scene('rush',[[0,500,412.5],[1,1000,412.5],[2,1000,412.5],[2,50,412.5]])
  m.players.push({...m.players[0],id:2,team:3,count:2,flags:[]})
  m.boosts={random:()=>.5,active:null,item:null,next:1}
  step(m)
  assert.deepEqual(m.players.map(p=>p.count),[1,0,1])
  assert.equal(m.boosts.item,null)
})

test('collision before pickup, ties, nearest colony and exact pickup radius',()=>{
  const m=scene('rush',[[0,500],[1,500],[0,200],[1,900]])
  step(m)
  assert.deepEqual(m.players.map(p=>p.kills),[1,1])
  assert.ok(m.boosts.item)
  m.units[0].x=476
  m.units[1].x=524
  step(m)
  assert.ok(m.boosts.item)
  m.units[0].x=475.99
  step(m)
  assert.equal(m.boosts.active.owner,1)
  assert.equal(m.boosts.item,null)
  const other=scene('wave',[[0,482],[1,510]])
  step(other)
  assert.equal(other.boosts.active.owner,1)
})

test('rush increases directed travel of the entire colony for exactly six seconds',()=>{
  const m=scene('rush',[[0,500],[0,100],[1,100,620]])
  step(m)
  for(const u of m.units)u.vx=CRUISE
  for(const p of m.players)flag(m,p.id,{x:1150,y:320})
  const [,ours,rival]=m.units
  run(m,6/STEP)
  assert.ok(Math.abs((ours.x-100)-1.5*(rival.x-100))<1e-8)
  assert.equal(m.boosts.active,null)
  const gap=ours.x-rival.x
  step(m)
  assert.ok(Math.abs(ours.x-rival.x-gap)<1e-8)
})

test('reserve protects from hunger for ten seconds, never from combat',()=>{
  const m=scene('reserve',[[0,500],[0,100],[1,900],[1,1000]])
  step(m)
  let draws=0
  // The last rival survives, so expiry is observable after ten seconds.
  m.random=()=>++draws%3===0 && draws<=9 ? 0 : .5
  step(m)
  assert.deepEqual(m.players.map(p=>p.count),[2,1])
  run(m,10/STEP-2)
  assert.ok(m.boosts.active)
  m.random=()=>++draws%9===3 ? 0 : .5
  draws=0
  step(m)
  assert.equal(m.players[0].count,2)
  assert.equal(m.boosts.active,null)
  step(m)
  assert.equal(m.players[0].count,1)
  const combat=scene('reserve',[[0,500],[1,900]])
  step(combat)
  combat.units[1].x=500
  step(combat)
  assert.equal(combat.winner,-1)
})

test('wave spares allies, pushes enemies once and resolves contact along the path',()=>{
  const m=scene('wave',[[0,500],[1,560],[1,650]])
  step(m)
  assert.deepEqual(m.units.map(u=>u.x),[500,590,650])
  step(m)
  assert.deepEqual(m.units.map(u=>u.x),[500,590,650])
  assert.deepEqual(m.players.map(p=>p.kills),[0,0])
  const crossing=scene('wave',[[0,500],[0,575],[1,550]])
  step(crossing)
  assert.deepEqual(crossing.players.map(p=>p.kills),[1,1])
  const ally=scene('wave',[[0,500],[1,550],[2,580]])
  ally.players.push({...ally.players[0],id:2,count:1,flags:[]})
  step(ally)
  assert.deepEqual(ally.players.map(p=>p.kills),[0,1,1])
  assert.equal(ally.units.length,1)
})

test('bot uses its own flag and the command interface reports the live effect',()=>{
  const m=game()
  m.players[1].role='ai'
  m.players[1].nextBot=1
  m.boosts.item={x:930,y:180,kind:'rush',until:1080}
  step(m)
  assert.deepEqual(m.players[1].flags,[{x:930,y:180}])
  const play=createSession()
  assert.throws(()=>play('start',{boosts:'yes'}),/Invalid boosts/)
  assert.equal(play('start').boosts,null)
  play('start',{seed:1,boosts:true,level:1,temper:1})
  const view=play('advance',{seconds:10})
  assert.ok(view.boosts.item)
  const {x,y}=view.boosts.item
  play('place',{x,y})
  let active
  for(let i=0;i<18&&!active;i++)active=play('advance',{seconds:1}).boosts.active
  assert.equal(active.kind,view.boosts.item.kind)
  assert.ok(active.secondsLeft>0)
})
