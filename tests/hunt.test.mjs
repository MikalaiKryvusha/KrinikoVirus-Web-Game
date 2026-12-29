import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createMatch,step,teamScores,outcome,queenView,dnaView,flag} from '../web/match.js'
import {createSession} from '../tools/play.mjs'
import {exchange} from '../rooms/worker.mjs'
import {roomFixture} from './room-fixture.mjs'

const roster=teams=>teams.map((team,i)=>({role:'manual',color:i+1,team,level:4,temper:3}))
function scene(teams=[1,2],boosts=false){
  const m=createMatch(1280,720,101,'hunt',false,4,3,roster(teams),boosts,1)
  m.random=()=>.5
  m.nextSite=Infinity
  if(boosts)m.boosts.next=Infinity
  m.units=m.players.flatMap(p=>{
    p.count=4
    return Array.from({length:4},(_,i)=>({x:100+p.id*300,y:100+i*100,vx:0,vy:0,team:p.id,alive:true}))
  })
  m.hunt.queen=m.units[0]
  return m
}
const at=(u,v)=>Object.assign(u,{x:v.x,y:v.y})
const counts=m=>m.players.map(p=>[p.kills,p.huntScore])

test('both contact orders give the same Hunter credit and pass the crown on a mutual kill',()=>{
  for(const reversed of [false,true]){
    const m=scene()
    const [queen,a,b,,attacker,c,d]=m.units
    if(reversed)m.units.reverse()
    at(c,a)
    step(m)
    assert.deepEqual(counts(m),[[1,1],[1,0]])
    assert.equal(m.hunt.queen,queen)
    at(attacker,queen)
    step(m)
    assert.ok(!attacker.alive&&!queen.alive)
    assert.equal(queenView(m).player,1)
    assert.ok(m.hunt.queen.alive&&m.units.includes(m.hunt.queen))
    assert.deepEqual(counts(m),[[2,2],[2,0]])
    at(d,b)
    step(m)
    assert.deepEqual(counts(m),[[3,2],[3,1]])
  }
})

test('allies cannot steal the role and their kills count only while they are Hunter',()=>{
  const m=scene([3,3,1,2])
  at(m.units[4],m.hunt.queen)
  at(m.units[8],m.units[5])
  step(m)
  assert.equal(queenView(m).player,0)
  assert.deepEqual(counts(m),[[0,0],[1,0],[1,0],[0,0]])
  m.players[0].huntScore=2
  m.players[1].huntScore=4
  m.players[2].huntScore=5
  assert.equal(teamScores(m).get(3),6)
  m.ticks=3600
  assert.equal(outcome(m),3)
  m.players[3].huntScore=6
  assert.equal(outcome(m),-1)
})

test('the Queen starves only as the last of her colony and drops the DNA',()=>{
  const m=scene([1,1,2])
  m.units=[m.units[0],m.units[1],m.units[5],m.units[8]]
  m.players[0].count=2
  m.players[1].count=m.players[2].count=1
  // With no poles, the first two draws supply motion noise. Only the
  // Queen's subsequent hunger draw is forced below the death threshold.
  const starve=()=>{let calls=0;m.random=()=>++calls===3?0:.5}
  const queen=m.units[0]
  starve()
  step(m)
  assert.equal(queen.alive,true,'one ordinary virus is enough')
  assert.equal(m.hunt.queen,queen)
  // The other virus of her colony is gone. An ally does not feed her.
  m.units=m.units.filter(u=>u===queen||u.team!==0)
  m.players[0].count=1
  starve()
  step(m)
  assert.equal(queen.alive,false)
  assert.equal(m.players[0].count,0)
  assert.equal(queenView(m),null)
  assert.deepEqual(dnaView(m),{x:queen.x,y:queen.y})
  assert.deepEqual(counts(m),[[0,0],[0,0],[0,0]])
  // The DNA waits there for the first virus that touches it.
  m.random=()=>.5
  step(m)
  assert.equal(queenView(m),null)
  const heir=m.units.find(u=>u.team===2)
  at(heir,queen)
  step(m)
  assert.equal(m.hunt.queen,heir)
  assert.equal(dnaView(m),null)
})

test('a killed Queen passes to a surviving rival when the killers die out',()=>{
  const k=scene([1,2,3])
  k.units=k.units.filter((u,i)=>u.team!==1||i===4)
  k.players[1].count=1
  at(k.units[4],k.hunt.queen)
  step(k)
  assert.equal(queenView(k).player,2)
})

test('Immunity protects the Queen and a BioBomb can pass the role to its owner',()=>{
  const m=scene([1,2],true)
  const [queen,a,,,attacker,bomber]=m.units
  m.boosts.effects[0].immunity={until:100}
  at(attacker,queen)
  step(m)
  assert.equal(queen,m.hunt.queen)
  assert.equal(m.players[0].huntScore,1)
  delete m.boosts.effects[0].immunity
  Object.assign(bomber,{x:145,y:100})
  Object.assign(a,{x:70,y:100})
  m.boosts.item={x:145,y:100,kind:'biobomb',until:120}
  // Even odds take the Queen in the centre, her companion near the edge lives.
  m.boosts.combatRandom=()=>.5
  step(m)
  assert.equal(queen.alive,false)
  assert.equal(queenView(m).player,1)
  assert.equal(m.players[1].huntScore,0)
  assert.equal(m.players[1].kills,1)
})

test('DNA is the opening target, without advancing any simulation stream',()=>{
  for(let seed=1;seed<=32;seed++){
    const m=createMatch(1280,720,seed,'hunt',false)
    const control=createMatch(1280,720,seed,'growth',false)
    assert.equal(m.hunt.queen,null)
    assert.deepEqual(dnaView(m),{x:640,y:360})
    assert.deepEqual(m.units,control.units)
    assert.equal(m.random(),control.random())
  }
  const play=createSession()
  const view=play('start',{seed:104,mode:'hunt',minutes:1})
  assert.equal(view.metricUnit,'points')
  assert.equal(view.queen,null)
  const {x,y}=view.dna
  assert.deepEqual(play('place',{x,y}).you.flags,[{x,y}])
  assert.notEqual(play('advance',{seconds:60}).result,'playing')
})

test('only the first living collector mutates, with or without boosts',()=>{
  for(const boosts of [true,false]){
    const m=scene([1,2],boosts)
    m.hunt.queen=null
    const dna=dnaView(m),[first,other]=m.units
    first.x=dna.x+25;first.y=dna.y
    at(m.units[4],m.units[2])
    step(m)
    assert.equal(queenView(m),null)
    assert.deepEqual(counts(m),[[1,0],[1,0]])
    first.x=dna.x+24
    step(m)
    assert.equal(m.hunt.queen,first)
    assert.equal(dnaView(m),null)
    at(other,dna)
    step(m)
    assert.equal(m.hunt.queen,first)
  }
})
test('a simultaneous pickup is seeded and neither side always wins',()=>{
  const owners=new Set()
  for(let seed=1;seed<=24;seed++){
    const play=()=>{
      const m=createMatch(1280,720,seed,'hunt',false)
      m.random=()=>.5
      const [a,b]=[m.units[0],m.units.at(-1)]
      at(a,{x:620,y:360});at(b,{x:660,y:360})
      step(m)
      return m.hunt.queen.team
    }
    const owner=play()
    assert.equal(owner,play())
    owners.add(owner)
  }
  assert.equal(owners.size,2)
})
test('queen passes within the killing alliance near the victim, or to the nearest survivor',()=>{
  const picked=new Set()
  for(const roll of [0,.99]){
    const m=scene([4,1,1,2])
    m.hunt.random=()=>roll
    const [queen,,,,attacker,near,far,,ally]=m.units
    at(attacker,queen)
    at(near,{x:145,y:100});at(ally,{x:160,y:100})
    step(m)
    assert.ok([near,ally].includes(m.hunt.queen))
    assert.notEqual(m.hunt.queen,far)
    picked.add(m.hunt.queen.team)
  }
  assert.deepEqual([...picked],[1,2])
  const m=scene([4,1,1,2])
  const [queen,,,,attacker,,,,ally]=m.units
  at(attacker,queen);at(ally,{x:205,y:100})
  step(m)
  assert.equal(m.hunt.queen,ally)
})

test('the AI pursues the neutral DNA through normal flags',()=>{
  const m=createMatch(1280,720,4,'hunt',true,7,3)
  while(m.ticks<1800&&!m.hunt.queen&&m.winner===null)step(m)
  assert.equal(queenView(m)?.player,1)
  assert.equal(dnaView(m),null)
})

test('ordinary flags produce the same transfers and team totals on replay',()=>{
  function play(){
    const m=createMatch(1280,720,101,'hunt',false,4,3,null,true,1)
    const trace=[]
    for(const i of [0,1])flag(m,i,{x:640,y:360})
    while(m.winner===null){
      const q=m.hunt.queen
      step(m)
      if(q!==m.hunt.queen)trace.push([m.ticks,queenView(m)?.player])
    }
    return {trace,totals:[...teamScores(m)],w:m.winner}
  }
  const game=play()
  assert.ok(game.trace.length)
  assert.deepEqual(game,play())
})

test('the room exposes Queen Hunt with a selectable timer',async()=>{
  const {db}=roomFixture(),auth=randomUUID()
  const {room,supportsHunt}=await exchange(db,{op:'create',auth})
  assert.equal(supportsHunt,true)
  const players=roster([1,2]).map((p,seat)=>({...p,role:'ai',seat}))
  const res=await exchange(db,{op:'start',mode:'hunt',room,auth,players,w:1280,h:720,minutes:3,confirm:true})
  assert.equal(res.match.mode,'hunt')
  assert.equal(res.match.minutes,3)
})
