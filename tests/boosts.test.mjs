import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,STEP,flag,dist2,modeSeconds,CRUISE,RADIUS,CAP} from '../web/match.js'
import {createSession,observe} from '../tools/play.mjs'

const game=(seed=1,enabled=true)=>createMatch(1333,750,seed,'time',false,3,3,null,enabled)
function run(m,ticks){for(let i=0;i<ticks;i++)step(m)}
function scene(kind,positions){
  const m=game()
  m.random=()=>.5
  m.nextSite=Infinity
  m.units=positions.map(([team,x,y=320])=>({team,x,y,vx:0,vy:0,alive:true}))
  // The multi-colony fixtures below add a third seat to the two-player game.
  if(m.units.some(u=>u.team===2))m.boosts.effects.push({})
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
    assert.ok(wait>=14/STEP&&wait<=22/STEP)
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
  m.boosts.random=()=>.5
  m.boosts.item=null
  m.boosts.next=1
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

test('rush increases directed travel by 25% for exactly twenty seconds',()=>{
  const m=scene('rush',[[0,500],[0,100],[1,100,620]])
  step(m)
  for(const u of m.units)u.vx=CRUISE
  for(const p of m.players)flag(m,p.id,{x:1150,y:320})
  const [,ours,rival]=m.units
  run(m,1199)
  assert.equal(m.boosts.active.until-m.ticks,1)
  step(m)
  assert.ok(Math.abs((ours.x-100)-1.25*(rival.x-100))<1e-8)
  assert.equal(m.boosts.active,null)
  const gap=ours.x-rival.x
  step(m)
  assert.ok(Math.abs(ours.x-rival.x-gap)<1e-8)
})

test('rush speeds up free drift without pulling a stationary pair together',()=>{
  const m=scene('rush',[[0,500],[0,200],[1,950],[1,800]])
  step(m)
  const [ours,a,enemy,b]=m.units
  ours.noiseX=enemy.noiseX=12
  b.x=240
  step(m)
  assert.ok(Math.abs((ours.x-500)-1.25*(enemy.x-950))<1e-8)
  assert.ok(ours.x>500)
  assert.deepEqual([a.x,b.x],[200,240])
})

test('reserve protects from hunger for twenty seconds, never from combat',()=>{
  const m=scene('reserve',[[0,500],[0,100],[1,900],[1,1000]])
  step(m)
  let draws=0
  // The last rival survives, so expiry is observable at the deadline.
  m.random=()=>++draws%3===0 && draws<=9 ? 0 : .5
  step(m)
  assert.deepEqual(m.players.map(p=>p.count),[2,1])
  run(m,20/STEP-2)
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

test('immunity kills only opponents, regardless of iteration order and crowd size',()=>{
  for(const owner of [0,1]){
    const enemy=1-owner
    const m=scene('immunity',[[owner,500],[enemy,760],[enemy,880],[enemy,1000]])
    step(m)
    assert.equal(m.boosts.active.owner,owner)
    m.units[1].x=494
    m.units[2].x=506
    step(m)
    assert.deepEqual(m.players.map(p=>[p.count,p.kills])[owner],[1,2])
    assert.equal(m.players[enemy].kills,0)
    assert.equal(m.players[enemy].count,1)
    assert.equal(m.units.length,2)
    run(m,20/STEP-2)
    m.units.find(u=>u.team===enemy).x=500
    step(m)
    assert.equal(m.boosts.active,null)
    assert.equal(m.players[owner].count,1)
    assert.equal(m.players[owner].kills,3)
    assert.equal(m.winner,owner+1)
  }
})

test('immunity covers offspring but never hunger or allies',()=>{
  const m=scene('immunity',[[0,500],[1,900],[2,800]])
  m.players.push({...m.players[0],id:2,team:1,count:1,flags:[]})
  step(m)
  m.sites=[{x:500,y:320,life:100}]
  run(m,120)
  assert.equal(m.players[0].born,1)
  m.sites=[]
  const child=m.units.at(-1)
  child.x=300
  let draws=0
  m.random=()=>++draws===3?0:.5
  step(m)
  assert.equal(m.players[0].count,1)
  m.random=()=>.5
  m.units.find(u=>u.team===1).x=child.x
  step(m)
  assert.equal(m.players[0].kills,1)
  assert.ok(child.alive)
  const ally=scene('immunity',[[0,500],[1,900],[2,800]])
  ally.players.push({...ally.players[0],id:2,team:1,count:1,flags:[]})
  step(ally)
  ally.units[1].x=800
  step(ally)
  assert.deepEqual(ally.players.map(p=>p.count),[1,0,0])
  const expired=scene('immunity',[[0,500],[1,900]])
  run(expired,1+20/STEP)
  assert.equal(expired.boosts.active,null)
  expired.units[1].x=500
  step(expired)
  assert.equal(expired.winner,-1)
})

test('reserve can expire while immunity stays active, exposing the colony to hunger',()=>{
  const m=scene('reserve',[[0,500],[1,950]])
  step(m)
  m.boosts.item={x:500,y:320,kind:'immunity',until:800}
  step(m)
  run(m,1198)
  let draws=0
  m.random=()=>++draws%6===3?0:.5
  step(m)
  assert.equal(m.players[0].count,1)
  assert.deepEqual(Object.keys(m.boosts.effects[0]),['immunity'])
  step(m)
  assert.equal(m.players[0].count,0)
  assert.equal(m.players[1].kills,0)
})

test('slower spawn intervals at both ends of the random range',()=>{
  for(const draw of [0,.5,.999999]){
    for(const collected of [true,false]){
      const m=scene('rush',[[0,500],[1,950]])
      m.boosts.random=()=>draw
      if(!collected)m.boosts.item.until=1
      step(m)
      const expected=collected?2+2*draw:14+8*draw
      assert.equal(m.boosts.next-m.ticks,Math.round(expected/STEP))
    }
  }
})

test('Berserk saves one in five first contacts and never rerolls on an extension',()=>{
  let saved=0
  for(let i=0;i<100;i++){
    const m=scene('berserk',[[0,500],[1,800],[1,950]])
    let attempts=0
    m.boosts.combatRandom=()=>{attempts++;return i/100}
    step(m)
    m.units[1].x=500
    step(m)
    assert.equal(m.players[0].kills,1)
    assert.equal(m.players[0].count,i<20?1:0)
    if(m.players[0].count){
      saved++
      m.boosts.item={x:500,y:320,kind:'berserk',until:100}
      step(m)
      m.units.at(-1).x=500
      step(m)
      assert.equal(m.players[0].count,0)
    }
    assert.equal(attempts,1)
  }
  assert.equal(saved,20)
})

test('Berserk gives a newborn its own roll after Immunity expires',()=>{
  const m=scene('berserk',[[0,500],[1,800],[1,850],[1,950]])
  step(m)
  m.sites=[{x:500,y:320,life:100}]
  run(m,120)
  const child=m.units.at(-1)
  assert.equal(child.team,0)
  child.x=300
  let attempts=0
  m.boosts.combatRandom=()=>{attempts++;return .1}
  m.boosts.effects[0].immunity={kind:'immunity',owner:0,start:1,from:1,until:m.ticks+1}
  for(const enemy of m.units.filter(u=>u.team===1).slice(0,2)){
    enemy.x=child.x;enemy.y=child.y
    step(m)
    assert.equal(child.alive,true)
    assert.equal(attempts,m.players[0].kills-1)
  }
  assert.equal(attempts,1)
  assert.equal(child.spentAt,1)
})

test('only the final live tick still awards a pickup',()=>{
  for(const until of [1,2]){
    const m=scene('rush',[[0,500],[1,950]])
    m.boosts.item.until=until
    step(m)
    assert.equal(m.boosts.item,null)
    assert.equal(!!m.boosts.active,until===2)
  }
})

test('a successful Berserk roll saves one contact per virus, never hunger',()=>{
  for(const owner of [0,1]){
    const enemy=1-owner
    const m=scene('berserk',[[owner,500],[owner,200],[enemy,730],[enemy,820],[enemy,910],[enemy,1000]])
    m.boosts.combatRandom=()=>0
    const [a,b,x,y,z]=m.units
    step(m)
    assert.equal(m.boosts.active.until,1201)
    x.x=494;y.x=506;z.x=200
    step(m)
    assert.equal(a.alive,false)
    assert.equal(b.alive,true)
    assert.equal(m.players[owner].kills,3)
    assert.equal(m.players[enemy].kills,1)
    run(m,1199)
    assert.equal(m.boosts.active,null)
    m.boosts.item={x:200,y:320,kind:'berserk',until:m.ticks+1080}
    step(m)
    m.units.find(u=>u.team===enemy).x=200
    step(m)
    assert.equal(b.alive,true)
    assert.equal(m.players[owner].kills,4)
  }
  const hungry=scene('berserk',[[0,500],[1,950]])
  step(hungry)
  let draws=0
  hungry.random=()=>++draws===3?0:.5
  step(hungry)
  assert.equal(hungry.players[0].count,0)
  const expired=scene('berserk',[[0,500],[1,950]])
  run(expired,1201)
  expired.units[1].x=500
  step(expired)
  assert.equal(expired.winner,-1)
})

test('biobomb credits only nearby live enemies and spares the edge and allies',()=>{
  const m=scene('biobomb',[[0,500],[1,550],[1,430],[1,590],[1,620],[2,500,395],[0,500,260],[1,500,260]])
  m.players.push({...m.players[0],id:2,team:1,count:1,flags:[]})
  const [,nearest]=m.units
  step(m)
  assert.equal(nearest.alive,false)
  assert.deepEqual(m.players.map(p=>[p.count,p.kills]),[[1,2],[3,1],[1,0]])
  assert.deepEqual(m.units.map(u=>u.x),[500,405,605,620,500])
  assert.equal(m.units.at(-1).y,395)
  assert.equal(m.boosts.active.until,61)
  step(m)
  assert.equal(m.players[0].kills,2)
})

test('a biobomb pushes immune viruses but never scores a kill against them',()=>{
  const m=scene('biobomb',[[0,500],[1,550],[1,580],[1,610]])
  m.boosts.effects[1].immunity={kind:'immunity',owner:1,from:0,start:0,until:1200}
  step(m)
  assert.deepEqual(m.players.map(p=>[p.count,p.kills]),[[1,0],[3,0]])
  assert.ok(m.units[1].x>550 && m.units[2].x>580 && m.units[3].x>610)
})

test('biobomb cannot push a survivor through the collecting team',()=>{
  for(const ally of [0,2]){
    const m=scene('biobomb',[[0,500],[1,454],[1,550],[ally,595]])
    if(ally)m.players.push({...m.players[0],id:2,team:1,count:1,flags:[]})
    const [,dead,survivor,friend]=m.units
    step(m)
    assert.equal(dead.alive,false)
    assert.equal(friend.alive,true)
    assert.equal(friend.x,595)
    assert.ok(survivor.x>550 && survivor.x<friend.x-12)
  }
})

test('fertility boosts only the collector at growth sites for 1200 steps, respecting capacity',()=>{
  const regular=1-Math.exp(-.095*STEP)
  // The draw is above ordinary odds but below the boosted ones. Place
  // the growth site only on the sampled tick to isolate random births.
  for(const [tick,distance,team,expected] of [
    [1,RADIUS,0,1],[1200,0,0,1],[1201,0,0,0],[1,RADIUS+0.01,0,0],[1,0,1,0],[1,0,2,0]
  ]){
    const m=scene('fertility',[[0,500],[1,900],[2,200]])
    m.players.push({...m.players[0],id:2,team:1,count:1,flags:[]})
    step(m)
    assert.equal(m.boosts.active.until,1201)
    run(m,tick-1)
    const u=m.units[team]
    m.sites=[{x:u.x+distance,y:u.y,life:100}]
    let draws=0
    m.random=()=>++draws===team*3+3?regular*1.249:.5
    step(m)
    assert.equal(m.players[team].born,expected)
    assert.equal(m.players[team].count,1+expected)
  }
  const full=scene('fertility',[[0,500],[1,1000]])
  step(full)
  full.sites=[{x:500,y:320,life:100}]
  while(full.players[0].count<CAP){
    full.units.push({...full.units[0]})
    full.players[0].count++
  }
  full.random=()=>.001
  step(full)
  assert.equal(full.players[0].count,CAP)
  assert.equal(full.players[0].born,0)
})

test('budding gives surviving owners one new virus per split anywhere, for 1200 steps',()=>{
  for(const [tick,inside,split,hunger,born] of [
    [1,false,true,false,1],[1200,false,true,false,1],[1201,false,true,false,0],
    [1,true,true,false,1],[1,false,false,false,0],[1,false,true,true,0]
  ]){
    const m=scene('budding',[[0,500],[1,950]])
    step(m)
    assert.equal(m.boosts.active.until,1201)
    run(m,tick-1)
    if(inside)m.sites=[{x:500,y:320,life:100}]
    let draws=0
    // Two drift draws, hunger or normal birth, then a division draw.
    m.random=()=>{draws++;return draws===3 && hunger || draws===4 && split?0:.5}
    step(m)
    assert.equal(m.players[0].born,born)
    assert.equal(m.players[0].count,hunger?0:1+born)
    assert.equal(m.players[1].born,0)
    assert.equal(m.units.length,1+m.players[0].count)
    if(born)assert.equal(m.units.at(-1).team,0)
  }
})

test('equal pickups add their full duration, different pickups and owners expire separately',()=>{
  const m=scene('rush',[[0,500],[1,950]])
  const pickup=(kind,x=500)=>{
    m.boosts.item={x,y:320,kind,until:m.ticks+1080}
    step(m)
  }
  step(m)
  assert.ok(m.boosts.next<m.boosts.active.until)
  run(m,119)
  pickup('rush')
  assert.equal(m.boosts.active.until,2401)
  assert.equal(observe(m).boosts.effects.length,1)
  assert.equal(observe(m).boosts.active.secondsLeft,38)
  pickup('immunity')
  pickup('rush',950)
  assert.deepEqual(observe(m).boosts.effects.map(e=>[e.owner,e.kind]),[[0,'rush'],[0,'immunity'],[1,'rush']])
  m.boosts.next=Infinity
  run(m,1199)
  assert.deepEqual(observe(m).boosts.effects.map(e=>e.kind),['rush','rush'])
  run(m,1)
  assert.deepEqual(observe(m).boosts.effects.map(e=>e.owner),[0])
  run(m,1078)
  assert.deepEqual(observe(m).boosts.effects,[])
  assert.equal(m.boosts.active,null)
})

test('biophobia repels across a flag with seeded jitter and leaves allies alone',()=>{
  const trial=()=>{
    const m=scene('phobia',[[0,500],[1,950],[2,500,355]])
    m.players.push({...m.players[0],id:2,team:1,count:1,flags:[]})
    step(m)
    const [ours,enemy,ally]=m.units
    enemy.x=535
    enemy.vx=-CRUISE
    flag(m,1,ours)
    step(m)
    assert.equal(ours.x,500)
    assert.ok(enemy.x>535)
    assert.notEqual(enemy.y,320)
    assert.equal(ally.y,355)
    return [enemy.x,enemy.y]
  }
  assert.deepEqual(trial(),trial())
  const m=scene('phobia',[[0,500],[1,950],[2,700]])
  m.players.push({...m.players[0],id:2,team:3,count:1,flags:[]})
  step(m)
  const [,enemy,third]=m.units
  enemy.x=540
  third.x=520
  step(m)
  assert.ok(enemy.x>540)
  const expired=scene('phobia',[[0,500],[1,950]])
  run(expired,1200)
  assert.equal(expired.boosts.active.until-expired.ticks,1)
  step(expired)
  assert.equal(expired.boosts.active,null)
  expired.units[1].x=535
  step(expired)
  assert.equal(expired.units[1].x,535)
})

test('a pulse cannot replay an unrelated protected contact in the same step',()=>{
  for(const kind of ['rush','wave','biobomb']){
    const m=scene(kind,[[0,500],[1,560],[0,900],[1,910]])
    m.boosts.combatRandom=()=>0
    for(const [owner,effects] of m.boosts.effects.entries()){
      effects.berserk={kind:'berserk',owner,from:0,start:0,until:1200}
    }
    step(m)
    assert.deepEqual(m.players.map(p=>p.kills),[0,0],kind)
    assert.deepEqual(m.players.map(p=>p.count),[2,2])
    step(m)
    assert.deepEqual(m.players.map(p=>p.kills),[1,1])
  }
})

test('a colony eliminated by knockback loses its boosts before the final snapshot',()=>{
  const m=scene('wave',[[0,500],[0,575],[1,550]])
  m.boosts.effects[1].reserve={kind:'reserve',owner:1,x:550,y:320,from:0,start:0,until:1200}
  step(m)
  assert.equal(m.winner,-1) // Harvest ends with one kill each.
  assert.deepEqual(observe(m).boosts.effects.map(e=>e.kind),['wave'])
})

// The owner's order of 29 December 2026, 17:57. The Push reaches further than
// the bomb, 180 units against 120, since pushing is all it does.
test('wave spares allies, pushes enemies once and resolves contact along the path',()=>{
  const m=scene('wave',[[0,500],[1,560],[1,650],[1,685]])
  step(m)
  assert.deepEqual(m.units.map(u=>Math.round(u.x)),[500,600,660,685])
  step(m)
  assert.deepEqual(m.units.map(u=>Math.round(u.x)),[500,600,660,685])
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
