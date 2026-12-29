// Walls and corners. See bug 46 and epic 12. The chase follows the swarm like a person would.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,flag,moveFlag,STEP,RADIUS,CRUISE} from '../web/match.js'
import {decide} from '../web/ai.js'

function pressed(x,y,dx,dy,level=7,seed=12){
  const m=createMatch(1280,720,seed,'last',true,level,3)
  m.nextSite=Infinity
  m.sites=[]
  m.players[1].count=26
  m.players[1].nextBot=1
  m.units=m.units.filter(u=>!u.team).concat(m.units.filter(u=>u.team===1).slice(0,26))
  for(const u of m.units)Object.assign(u,{x:u.team?x:x+dx,y:u.team?y:y+dy,vx:0,vy:0})
  return m
}
const choose=m=>decide(m,RADIUS,CRUISE,1,STEP)
const between=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

test('every level leaves all four walls and all four corners instead of pushing into them',()=>{
  const walls=[[640,704,0,-64],[640,16,0,64],[16,360,64,0],[1264,360,-64,0]]
  const corners=[16,1264].flatMap(x=>[16,704].map(y=>[x,y,x===16?48:-48,y===16?48:-48]))
  for(const [x,y,dx,dy] of [...walls,...corners])for(let level=1;level<=7;level++){
    const m=pressed(x,y,dx,dy,level),label='level '+level+' at '+[x,y]
    step(m)
    const p=m.players[1],origin={x,y},threat={x:x+dx,y:y+dy}
    assert.equal(p.plan.path[0].type,'retreat',label)
    const goal=p.plan.path[0]
    assert.ok(goal.x>0&&goal.x<m.w&&goal.y>0&&goal.y<m.h,label)
    assert.ok(between(goal,origin)>=RADIUS,label+' moves the flag out from under the swarm')
    // Weak players may brush past the threat. That is their mistake to make.
    if(level>=4)assert.ok(between(goal,threat)>between(origin,threat),label+' gains distance')
    // Never from one corner straight into the next.
    assert.ok(Math.min(goal.x,m.w-goal.x)>RADIUS*1.5||Math.min(goal.y,m.h-goal.y)>RADIUS*1.5,label)
  }
})

test('a pinned Grandmaster flattens the swarm against the rim, a novice cannot',()=>{
  const slide=choose(pressed(16,704,48,-48,7))
  assert.ok(Math.min(slide.x,720-slide.y)<RADIUS*.25,'flag '+[slide.x,slide.y])
  const novice=choose(pressed(16,704,48,-48,1))
  assert.ok(Math.min(novice.x,720-novice.y)>RADIUS*.6)
})

test('an opponent in the middle of a lane turns the escape to the other side',()=>{
  for(const sign of [-1,1])for(const level of [3,5,7]){
    const m=pressed(640,704,0,-64,level)
    Object.assign(m.units[0],{x:640+sign*74,y:704})
    assert.ok((choose(m).x-640)*sign<0,'level '+level)
  }
})

test('a Grandmaster steers away from an incoming visible enemy flag',()=>{
  for(const sign of [-1,1]){
    const m=pressed(640,704,0,-64)
    flag(m,0,{x:640+sign*100,y:704})
    assert.ok((choose(m).x-640)*sign<0)
  }
})

test('a clear retreat through open water stays straight',()=>{
  for(let level=1;level<=7;level++)
    assert.deepEqual(choose(pressed(640,300,0,-64,level)),{x:640,y:300+RADIUS},'level '+level)
})

// 110 viruses hunt 55. The flag follows the centre of the prey twice a second.
function chase(level,x,y,ex,ey,seed,limit){
  const m=createMatch(1280,720,seed,'last',true,level,3)
  m.nextSite=Infinity
  const prey=m.units.filter(u=>u.team===1).slice(0,55)
  m.units=m.units.filter(u=>!u.team).concat(prey)
  m.players[1].count=prey.length
  m.players[1].nextBot=1
  const home=[{x:.21*1280,y:.79*720},{x:.79*1280,y:.21*720}]
  for(const u of m.units){
    u.x=Math.max(8,Math.min(1272,u.x+(u.team?x:ex)-home[u.team].x))
    u.y=Math.max(8,Math.min(712,u.y+(u.team?y:ey)-home[u.team].y))
  }
  const hunter=m.players[0]
  flag(m,0,{x,y})
  while(m.winner===null&&m.ticks<limit/STEP){
    if(m.ticks%30===0&&hunter.flags[0]){
      const own=m.units.filter(u=>u.team===1)
      moveFlag(m,0,hunter.flags[0],{x:own.reduce((s,u)=>s+u.x,0)/own.length,y:own.reduce((s,u)=>s+u.y,0)/own.length})
    }
    step(m)
  }
  return {seconds:m.ticks*STEP,left:m.players[1].count,flags:m.players[1].flags,units:m.units.map(u=>[u.x,u.y])}
}
// Release 1.6.1 lived 13.9 s at the bottom wall and 11.3 s in the corner.
test('the better the player, the longer it survives a chase at a wall and in a corner',()=>{
  const seeds=[31,32,33,34,35,36,37,38]
  const mean=(level,...from)=>seeds.reduce((s,seed)=>s+chase(level,...from,seed,36).seconds,0)/seeds.length
  const levels=[1,2,3,4,5,6,7]
  const wall=levels.map(l=>mean(l,640,650,640,500)),corner=levels.map(l=>mean(l,90,640,220,500))
  console.log('Seconds alive in a chase by level, wall',wall.map(v=>v.toFixed(0)).join(' '),'corner',corner.map(v=>v.toFixed(0)).join(' '))
  for(const list of [wall,corner]){
    for(let i=1;i<7;i++)assert.ok(list[i]>=list[i-1]-.8,'level '+(i+1)+' '+list)
    assert.ok(list[6]>=35.9 && list[5]>=34 && list[0]<14,String(list))
  }
  // An average player holds out longer than the Grandmaster of 1.6.1 did.
  assert.ok(wall[3]>=25 && corner[3]>=20,wall[3]+' '+corner[3])
})

test('a chase through a corner replays exactly',()=>{
  assert.deepEqual(chase(7,90,640,220,500,5,12),chase(7,90,640,220,500,5,12))
})

test('strong players wait away from the walls and leave a site before outgrowing Survival',()=>{
  const wait=level=>{
    const m=pressed(30,690,900,-500,level)
    m.mode='survival'
    m.players[1].count=12
    m.units=m.units.filter(u=>!u.team).concat(m.units.filter(u=>u.team).slice(0,12))
    return choose(m)
  }
  assert.ok(Math.min(wait(7).x,720-wait(7).y)>RADIUS)
  const novice=wait(1)
  assert.ok(!novice || Math.min(novice.x,720-novice.y)<=30)
  const longest=level=>[1,2,3,4].map(seed=>{
    const m=createMatch(1280,760,seed,'survival',true,3,3,[1,2].map(i=>({role:'ai',team:i,color:i,level,temper:3})),false,2)
    while(m.winner===null)step(m)
    return m.players[1].longest*STEP
  }).reduce((a,b)=>a+b)/4
  const [weak,strong]=[longest(1),longest(7)]
  console.log('Best run in two minutes of Survival, levels 1 and 7',weak,strong)
  assert.ok(strong>=95 && strong>weak*1.25)
})
