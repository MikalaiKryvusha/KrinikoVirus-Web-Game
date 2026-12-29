// Spacing of flags and the clear area under the score. See bug 50 and issue 23.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,flag,moveFlag,STEP} from '../web/match.js'
import {applyOrder} from '../web/network.js'

const roster=(role,n=4)=>Array.from({length:n},(_,i)=>({role,team:i+1,color:i+1,level:7-i,temper:3}))
const match=(role,seed=3,mode='last',boosts=false)=>createMatch(1280,720,seed,mode,false,3,3,roster(role),boosts)
// The white flag holds its place only while no virus carries it.
const white=m=>m.objective?.flag&&!m.objective.carrier?[m.objective.flag]:[]
const all=m=>[...m.players.flatMap(p=>p.flags),...white(m)]
function closest(m){
  let best=Infinity
  const flags=all(m)
  for(let i=0;i<flags.length;i++)for(let j=0;j<i;j++)best=Math.min(best,Math.hypot(flags[i].x-flags[j].x,flags[i].y-flags[j].y))
  return best
}

test('four flags at one place stand beside each other, also in a corner of the field',()=>{
  for(const [x,y] of [[640,360],[0,0],[1280,720],[1280,0]]){
    const m=match('manual')
    for(let id=0;id<4;id++)assert.equal(flag(m,id,{x,y},0),'add')
    assert.deepEqual(m.players[0].flags,[{x,y}])
    assert.ok(closest(m)>=5,'gap '+closest(m))
    for(const f of all(m)){
      assert.ok(Math.hypot(f.x-x,f.y-y)<=22 && f.x>=0 && f.y>=0 && f.x<=1280 && f.y<=720)
    }
  }
})

test('a dragged flag passes over others without landing on them',()=>{
  const m=match('manual')
  flag(m,0,{x:640,y:360});flag(m,1,{x:500,y:360})
  const [held]=m.players[1].flags
  for(let x=501;x<=780;x++){
    assert.ok(moveFlag(m,1,held,{x,y:360}))
    assert.ok(closest(m)>=5)
  }
  assert.deepEqual(m.players[1].flags,[{x:780,y:360}])
})

test('room orders keep hold of a flag that was set beside the requested place',()=>{
  const m=match('manual')
  m.players.forEach((p,i)=>{p.seat=i;p.role='human'})
  applyOrder(m,{seat:0,kind:'add',point:{x:640,y:360}})
  applyOrder(m,{seat:1,kind:'add',point:{x:300,y:300}})
  applyOrder(m,{seat:1,kind:'move',point:{x:300,y:300},end:{x:640,y:360}})
  assert.notDeepEqual(m.players[1].flags,[{x:640,y:360}])
  // The client still names the point under the finger.
  applyOrder(m,{seat:1,kind:'move',point:{x:640,y:360},end:{x:900,y:500}})
  assert.deepEqual(m.players[1].flags,[{x:900,y:500}])
  assert.deepEqual(m.players[0].flags,[{x:640,y:360}])
  // A stale order for a distant place moves nothing.
  applyOrder(m,{seat:1,kind:'move',point:{x:100,y:100},end:{x:200,y:200}})
  assert.deepEqual(m.players[1].flags,[{x:900,y:500}])
})

test('computer players never stack poles and replay identically',()=>{
  const run=seed=>{
    const m=match('ai',seed,'time',true)
    let gap=Infinity,shared=0
    while(m.ticks<50/STEP&&m.winner===null){
      step(m)
      const near=closest(m)
      gap=Math.min(gap,near)
      if(near<15)shared++
    }
    return {gap,shared,flags:all(m),count:m.players.map(p=>p.count)}
  }
  let shared=0
  for(let seed=1;seed<=6;seed++){
    const r=run(seed)
    assert.ok(r.gap>=5,'seed '+seed+' gap '+r.gap)
    shared+=r.shared
    if(seed===1)assert.deepEqual(run(seed),r)
  }
  assert.ok(shared>0,'the trial must contain flags at a common place')
})

test('no pole shares the place of a white flag that stands free',()=>{
  const m=match('manual',3,'ctf'),{x,y}=m.objective.flag
  for(let id=0;id<4;id++)assert.equal(flag(m,id,{x,y},0),'add')
  assert.deepEqual([m.objective.flag.x,m.objective.flag.y],[x,y])
  assert.ok(closest(m)>=5,'gap '+closest(m))
  // Drag one pole straight across the white one.
  const [held]=m.players[0].flags
  m.players.slice(1).forEach(p=>{p.flags.length=0})
  for(let at=x-60;at<=x+60;at++){
    assert.ok(moveFlag(m,0,held,{x:at,y}))
    assert.ok(closest(m)>=5)
  }
})

test('a white flag dropped at a pole lands beside it',()=>{
  const m=match('manual',3,'ctf'),o=m.objective
  const place={x:300,y:300}
  flag(m,1,place,0)
  const bearer=m.units.find(u=>u.team===0)
  Object.assign(bearer,place)
  o.carrier=bearer
  Object.assign(o.flag,place,{player:0,team:1})
  // The bearer dies in this step, nobody else stands near the flag.
  m.units=[bearer,...m.units.filter(u=>u!==bearer&&Math.hypot(u.x-300,u.y-300)>80)]
  bearer.alive=false
  m.players[0].count--
  step(m)
  assert.equal(o.carrier,null)
  assert.deepEqual(m.players[1].flags,[place])
  const gap=Math.hypot(o.flag.x-place.x,o.flag.y-place.y)
  assert.ok(gap>=5&&gap<=8,'gap '+gap)
})

test('computer players keep off the white pole and replay identically',()=>{
  const run=seed=>{
    const m=match('ai',seed,'ctf',true)
    let gap=Infinity,free=0,near=0
    while(m.ticks<40/STEP&&m.winner===null){
      step(m)
      gap=Math.min(gap,closest(m))
      const [w]=white(m)
      if(w){
        free++
        if(m.players.some(p=>p.flags.some(f=>Math.hypot(f.x-w.x,f.y-w.y)<9)))near++
      }
    }
    return {gap,free,near,flags:all(m),scores:m.objective.scores}
  }
  let near=0
  for(let seed=1;seed<=5;seed++){
    const r=run(seed)
    assert.ok(r.gap>=5,'seed '+seed+' gap '+r.gap)
    near+=r.near
    if(seed===1)assert.deepEqual(run(seed),r)
  }
  assert.ok(near>0,'the trial must contain poles beside the white flag')
})

test('no growth site or pickup ever appears under the score',()=>{
  let sites=0,items=0,high=0
  // Two colonies, three allies below each other, four teams side by side.
  const rosters=[[[1,2],140,.32],[[1,1,1,2],215,.32],[[1,2,3,4],140,.37]]
  for(const [w,h] of [[1472,679],[1265,791],[1155,866],[1700,590]])for(let seed=1;seed<=60;seed++){
    const [teams,depth,half]=rosters[seed%3]
    const m=createMatch(w,h,seed,'time',false,3,3,teams.map((team,i)=>({role:'manual',team,color:i+1,level:3,temper:3})),true)
    m.units.forEach(u=>{u.x=u.team?w*.6:w*.4;u.y=300})
    let last=null,count=0
    for(let i=0;i<3600;i++){
      // Placement needs a few survivors on both sides, never a full crowd.
      if(i%120===0){
        m.units=teams.flatMap((_,id)=>m.units.filter(u=>u.team===id).slice(0,14))
        for(const p of m.players)p.count=m.units.filter(u=>u.team===p.id).length
      }
      step(m)
      // The numbers stand here on purpose, the game must not grade itself.
      const free=p=>p.y>=depth || Math.abs(p.x/w-.5)>=half
      if(m.spawned>count){count=m.spawned;sites++;assert.ok(free(m.sites.at(-1)),[w,h,seed].join())}
      if(m.boosts.item&&m.boosts.item!==last){last=m.boosts.item;items++;if(last.y<170)high++;assert.ok(free(last),[w,h,seed].join())}
      if(m.winner!==null)break
    }
  }
  console.log('Checked',sites,'growth sites and',items,'pickups')
  assert.ok(sites>300 && items>100)
  // Pickups do come near the score on low fields.
  assert.ok(high>5,'high pickups '+high)
})

test('a late order of the other side never strands a flag or doubles it',()=>{
  const pair=[1,2].map(i=>({role:'human',team:i,color:i,level:4,temper:3}))
  const fresh=()=>createMatch(1333,750,1,'last',false,3,3,pair)
  const point={x:640,y:360},first={seat:0,kind:'add',point},second={seat:1,kind:'add',point}
  // Seat 1 sees its pole beside the first one and taps it.
  const seen=fresh()
  for(const o of [first,second])applyOrder(seen,o)
  const [pole]=seen.players[1].flags
  assert.notDeepEqual({...pole},point)
  const tap={seat:1,kind:'remove',point:{...pole}}
  // An earlier removal by seat 0 arrives late and frees the exact place.
  const replay=fresh()
  for(const o of [first,{seat:0,kind:'remove',point},second,tap])applyOrder(replay,o)
  assert.deepEqual(replay.players.map(p=>p.flags.length),[0,0])
  const twice=fresh()
  for(const o of [first,second,second])applyOrder(twice,o)
  assert.deepEqual(twice.players.map(p=>p.flags.length),[1,1])
})

test('a very low field still gets growth sites with a place',()=>{
  for(let seed=1;seed<=60;seed++){
    const m=createMatch(4000,224,seed,'last',false)
    m.ticks=179
    step(m)
    assert.equal(m.sites.length,1)
    assert.ok(Number.isFinite(m.sites[0].x)&&Number.isFinite(m.sites[0].y),'seed '+seed)
  }
})

test('four computer players share the thinking between ticks',()=>{
  const m=createMatch(1280,760,4,'last',true,7,3,[1,2,3,4].map(i=>({role:'ai',team:i,color:i,level:7,temper:3})))
  let most=0
  for(let i=0;i<600;i++){
    step(m)
    most=Math.max(most,m.players.filter(p=>p.plan?.tick===m.ticks).length)
  }
  assert.equal(most,1)
  assert.ok(m.players.every(p=>p.turns>=8))
})
