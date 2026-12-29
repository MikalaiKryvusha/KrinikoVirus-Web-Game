import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createMatch,step,teamScores,outcome,flag} from '../web/match.js'
import {createSession,observe} from '../tools/play.mjs'
import {roomFixture} from './room-fixture.mjs'
import {exchange} from '../rooms/worker.mjs'
import {CLAIM_TICKS} from '../web/objectives.js'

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

// A neutral zone needs five seconds alone, a rival's zone twice as long.
const claim=m=>run(m,CLAIM_TICKS)

test('one point pays one per second, both allies together earn two without a reset',()=>{
  const m=trial('domination',[3,1,3]),o=m.objective
  const [a,b]=o.points
  place(m,0,a.x)
  run(m,CLAIM_TICKS-1)
  assert.equal(a.team,null)
  step(m)
  assert.equal(a.team,3)
  run(m,59)
  assert.equal(o.scores[3],0)
  step(m)
  assert.equal(o.scores[3],1)
  place(m,2,b.x)
  claim(m)
  assert.equal(o.rates[3],2)
  run(m,600)
  // One point, five during the second capture, then two per second.
  assert.equal(teamScores(m).get(3),26)
  assert.deepEqual(observe(m).teamScores,{1:0,3:26})
  run(m,2219)
  assert.equal(m.winner,null)
  step(m)
  assert.equal(m.winner,3)
  assert.equal(o.scores[3],100)
})

test('a zone stays with its team after the swarm leaves and keeps paying',()=>{
  const m=trial('domination'),o=m.objective,[a]=o.points
  const u=place(m,0,a.x)
  claim(m)
  assert.equal(a.team,1)
  u.y=200
  run(m,1800)
  assert.equal(a.team,1)
  assert.deepEqual(o.rates,{1:1,2:0})
  assert.equal(o.scores[1],30)
})

test('a rival needs five seconds to clear a zone and five more to own it',()=>{
  assert.equal(CLAIM_TICKS,300)
  const m=trial('domination'),o=m.objective,[a,b]=o.points
  const u=place(m,0,a.x)
  claim(m)
  u.x=b.x
  claim(m)
  assert.deepEqual(o.rates,{1:2,2:0})
  const rival=place(m,1,a.x)
  run(m,CLAIM_TICKS-1)
  assert.equal(a.team,1)
  assert.equal(o.rates[1],2)
  step(m)
  assert.equal(a.team,null)
  assert.deepEqual(o.rates,{1:1,2:0})
  run(m,CLAIM_TICKS-1)
  assert.equal(a.team,null)
  step(m)
  assert.equal(a.team,2)
  assert.deepEqual(o.rates,{1:1,2:1})
  // The last zone of a team is lost. Its score drains one point in five seconds.
  u.y=240
  rival.x=b.x
  claim(m)
  assert.deepEqual(o.rates,{1:0,2:1})
  const {[1]:left}=o.scores
  run(m,299)
  assert.equal(o.scores[1],left)
  step(m)
  assert.equal(o.scores[1],left-1)
})

test('progress runs back without its team, another team starts from zero, a fight holds it',()=>{
  const m=trial('domination',[1,2,3]),[a]=m.objective.points
  const u=place(m,0,a.x)
  run(m,200)
  assert.deepEqual([a.claimant,a.claim],[1,200])
  u.y=200
  run(m,50)
  assert.deepEqual([a.claimant,a.claim],[1,150])
  // Back in time, then a rival walks in without touching anybody.
  u.y=360;u.x=a.x-20
  run(m,30)
  const rival=place(m,1,a.x+20)
  run(m,120)
  assert.deepEqual([a.claimant,a.claim,a.contested],[1,180,true])
  // The next team takes the zone alone. It needs its own five seconds.
  u.y=200
  step(m)
  assert.deepEqual([a.claimant,a.claim],[2,1])
  run(m,CLAIM_TICKS-2)
  assert.equal(a.team,null)
  step(m)
  assert.equal(a.team,2)
  assert.deepEqual([a.claimant,a.claim],[null,0])
  // Its owner drives a half finished capture back the same way.
  rival.y=200
  u.y=360
  run(m,100)
  u.y=200
  rival.y=360
  run(m,100)
  assert.deepEqual([a.team,a.claimant,a.claim],[2,null,0])
})

test('a zone of a team that has died out turns neutral and cannot win for it',()=>{
  const m=trial('domination',[1,2,3]),[a]=m.objective.points
  const u=place(m,0,a.x)
  claim(m)
  assert.equal(a.team,1)
  m.units=m.units.filter(v=>v.team!==0)
  m.players[0].count=0
  assert.ok(u)
  step(m)
  assert.equal(a.team,null)
  assert.deepEqual(m.objective.rates,{1:0,2:0,3:0})
})

test('clearing the zone of a dying team never shortens the capture itself',()=>{
  const m=trial('domination',[1,2,3]),[a]=m.objective.points
  const u=place(m,0,a.x)
  claim(m)
  u.y=200
  place(m,1,a.x)
  run(m,250)
  assert.deepEqual([a.team,a.claimant,a.claim],[1,2,250])
  m.units=m.units.filter(v=>v.team!==0)
  m.players[0].count=0
  step(m)
  assert.equal(a.team,null)
  run(m,CLAIM_TICKS-1)
  assert.equal(a.team,null)
  step(m)
  assert.equal(a.team,2)
})

test('both teams fill their meters at exactly the same instant',()=>{
  const m=trial('domination')
  place(m,0,m.objective.points[0].x)
  place(m,1,m.objective.points[1].x)
  claim(m)
  run(m,5999)
  assert.equal(outcome(m),null)
  step(m)
  assert.equal(m.winner,-1)
  assert.deepEqual(m.objective.scores,{1:100,2:100})
})

test('allies share a zone, a rival contests only that zone, leaving restores control',()=>{
  const m=trial('domination',[1,1,2]),o=m.objective,[a,b]=o.points
  assert.equal(a.team,null)
  assert.equal(a.contested,false)
  place(m,0,a.x-20)
  place(m,1,a.x,340)
  place(m,2,b.x)
  claim(m)
  assert.equal(a.team,1)
  assert.equal(a.contested,false)
  assert.deepEqual(o.rates,{1:1,2:1})
  o.scores[1]=40
  // During a fight the zone pays nobody. It still belongs to its team.
  const u=place(m,2,a.x+20)
  claim(m)
  assert.equal(a.team,1)
  assert.ok(a.contested)
  assert.equal(b.contested,false)
  assert.deepEqual(o.rates,{1:0,2:1})
  const {[1]:kept}=o.scores
  // The fight stops the income, not more. The team still owns the zone.
  run(m,900)
  assert.ok(kept>=40)
  assert.equal(o.scores[1],kept)
  u.y=450
  run(m,60)
  assert.equal(a.team,1)
  assert.equal(a.contested,false)
  assert.deepEqual(o.rates,{1:1,2:1})
})

test('brief contacts at the rim never make the colour of a zone flicker',()=>{
  const m=trial('domination'),o=m.objective,[a]=o.points
  place(m,0,a.x-20)
  claim(m)
  const rival=place(m,1,a.x+20)
  let changes=0,last=[a.team,a.contested].join()
  for(let i=0;i<600;i++){
    // In and out every tenth of a second, the way a crowded edge jitters.
    rival.y=i%12<6?360:480
    step(m)
    const now=[a.team,a.contested].join()
    if(now!==last)changes++
    last=now
  }
  assert.equal(changes,0)
  assert.equal(a.team,1)
  // A lone passer-by cannot turn an owned zone either.
  m.units.find(u=>u.team===0&&u.y===360).y=200
  rival.y=360
  run(m,60)
  assert.equal(a.team,1)
})

test('the planner sees who is taking a zone and how far, and nothing internal',()=>{
  const m=trial('domination'),[a]=m.objective.points
  const u=place(m,0,a.x)
  claim(m)
  u.y=200
  place(m,1,a.x)
  run(m,150)
  assert.deepEqual(observe(m).objective.points[0],{name:'A',x:a.x,y:a.y,team:1,contested:false,claimant:2,progress:.5})
})

test('a fractional lead drains to zero and is not restored on recapture',()=>{
  const m=trial('domination'),o=m.objective
  const unitA=place(m,0,o.points[0].x)
  run(m,CLAIM_TICKS+20)
  unitA.y=200
  const unitB=place(m,1,o.points[0].x)
  claim(m)
  // 320 paid ticks make five points and a third.
  assert.deepEqual([o.scores[1],o.gains[1]],[5,20])
  run(m,1800)
  assert.equal(o.scores[1],0)
  assert.equal(o.gains[1],0)
  unitB.y=100
  unitA.y=360
  run(m,2*CLAIM_TICKS)
  assert.equal(o.points[0].team,1)
  run(m,59)
  assert.equal(o.scores[1],0)
  step(m)
  assert.equal(o.scores[1],1)
})

test('the last team in Domination still needs the target, total extinction draws',()=>{
  const m=trial('domination')
  m.players[1].count=0
  m.objective.scores[1]=99
  assert.equal(outcome(m),null)
  m.players[0].count=0
  assert.equal(outcome(m),-1)
  // The target reached on the tick of the last death still wins.
  m.objective.scores[2]=100
  assert.equal(outcome(m),2)
  m.objective.scores[2]=0
})

test('the last team on the field wins Capture the Flag on the tick its last rival dies',()=>{
  const m=trial('ctf',[2,1,2,3]),o=m.objective
  // Three teams remain, then two. Neither the lead nor the flag matters.
  o.scores[1]=99
  m.units=m.units.filter(u=>u.team!==3)
  m.players[3].count=0
  step(m)
  assert.equal(m.winner,null)
  const [rival]=m.units.filter(u=>u.team===1)
  place(m,0,rival.x,rival.y)
  step(m)
  assert.equal(m.players[1].count,0)
  assert.equal(m.winner,2)
  assert.equal(teamScores(m).get(2),0)
  // The match is over. Nothing moves the score any further.
  const {ticks}=m
  step(m)
  assert.equal(m.ticks,ticks)
})

test('a match that loses every virus on the same tick stays a draw in Capture the Flag',()=>{
  const m=trial('ctf')
  m.units[1].x=m.units[0].x
  step(m)
  assert.deepEqual(m.players.map(p=>p.count),[0,0])
  assert.equal(m.winner,-1)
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
  // The dice let the blast kill everybody within its edge.
  place(m,0,610)
  place(m,1,685)
  m.boosts.item={x:685,y:360,kind:'biobomb',until:120}
  m.boosts.combatRandom=()=>0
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
  // The white flag stands there, so the reply names the place beside it.
  const [own]=api('place',{x:640,y:360}).you.flags
  assert.deepEqual(own,{x:645,y:360})
  const {x,y,team}=api('advance',{seconds:10}).objective.flag
  const [moved]=api('move',{x:own.x,y:own.y,toX:x,toY:y}).you.flags
  const gap=Math.hypot(moved.x-x,moved.y-y)
  // A carried flag keeps no place, a free one does.
  assert.ok(team===null?gap>=5&&gap<=8:gap===0,'gap '+gap+' team '+team)
})

test('income changes immediately even while the zone light is easing',()=>{
  const m=trial('domination'),a=m.objective.points[0]
  place(m,0,a.x-20)
  claim(m)
  const rival=place(m,1,a.x+20)
  step(m)
  assert.equal(a.contested,false)
  assert.equal(m.objective.rates[1],0)
  run(m,40)
  assert.equal(a.contested,true)
  rival.y=480
  step(m)
  assert.equal(a.contested,true)
  assert.equal(m.objective.rates[1],1)
})

test('all six targets govern the race, observation, command sessions and rooms',async()=>{
  for(const mode of ['domination','ctf']){
    const api=createSession()
    for(const target of [50,100,150,200,250,300]){
      const m=createMatch(1280,720,101,mode,false,4,3,null,false,undefined,target)
      assert.equal(observe(m).objective.target,target)
      assert.equal(api('start',{mode,target}).objective.target,target)
      m.objective.scores[1]=target-1
      assert.equal(outcome(m),null)
      m.objective.scores[1]++
      assert.equal(outcome(m),1)
      m.objective.scores[2]=target
      assert.equal(outcome(m),-1)
      const {db,sql}=roomFixture(),auth=randomUUID()
      const {room,supportsTargets}=await exchange(db,{op:'create',auth})
      assert.equal(supportsTargets,true)
      const players=[0,1].map(seat=>({seat,team:seat+1,role:'ai',level:4,temper:3,color:seat+1}))
      const start={room,auth,players,w:1280,h:720,mode,op:'start',target,confirm:true}
      for(const value of [0,49,51,75,301,350,null,'100']){
        assert.throws(()=>api('start',{mode,target:value}))
        await assert.rejects(exchange(db,{...start,target:value}),e=>e===400)
      }
      await assert.rejects(exchange(db,{...start,mode:'hunt'}),e=>e===400)
      assert.equal((await exchange(db,start)).match.target,target)
      assert.equal((await exchange(db,{room,auth,op:'poll'})).match.target,target)
      sql.close()
    }
    assert.throws(()=>api('start',{mode:'time',target:100}))
  }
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
    assert.equal(res.match.target,100)
    assert.equal(res.match.minutes,undefined)
  }
})
