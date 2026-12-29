// A running match takes the shape of a new screen. See bug 66. The rules keep
// their distances, every object keeps its relative place.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,reshapeField,step,dnaView,STEP} from '../web/match.js'

const roster=n=>Array.from({length:n},(_,i)=>({role:'ai',team:i+1,color:i+1,level:7-i,temper:3}))
const modes=['last','time','domination','ctf','growth','survival','hunt']
// Window with browser bars, fullscreen, a phone. The area is always the same.
const wide=[1371,729],tall=[1265,791],phone=[1472,679]
const places=m=>[...m.units,...m.sites,...(m.objective?.points??[]),m.objective?.flag,m.boosts?.item,dnaView(m),...m.effects,
  ...(m.boosts?.effects.flatMap(Object.values)??[])].filter(Boolean)
const inside=m=>places(m).every(p=>p.x>=0&&p.y>=0&&p.x<=m.w&&p.y<=m.h)

test('the burning victims of a bomb turn with the field',()=>{
  const m=createMatch(...wide,3,'last',false,3,3,roster(2),true)
  const u=m.units.find(u=>u.team===0),foe=m.units.find(u=>u.team===1)
  for(const v of m.units)if(v.team===1)Object.assign(v,{x:u.x+20,y:u.y+20})
  m.boosts.item={kind:'biobomb',x:u.x,y:u.y,until:600};step(m)
  const [blast]=m.boosts.blasts
  assert.ok(blast.victims.length>10&&foe)
  const share=[blast,...blast.victims].map(p=>[p.x/m.w,p.y/m.h])
  reshapeField(m,...phone)
  ;[blast,...blast.victims].forEach((p,i)=>assert.ok(Math.abs(p.x/m.w-share[i][0])<1e-9&&Math.abs(p.y/m.h-share[i][1])<1e-9))
})

test('fullscreen in the middle of any match keeps places, sizes and counts',()=>{
  for(const mode of modes){
    const m=createMatch(...wide,11,mode,true,3,3,roster(4),true)
    while(m.ticks<14/STEP&&m.winner===null)step(m)
    const before=places(m).map(p=>[p.x/m.w,p.y/m.h]),counts=m.players.map(p=>[p.count,p.kills,p.flags.length])
    const feelings=m.players.map(p=>p.plan?.feelings)
    reshapeField(m,...tall)
    assert.deepEqual([m.w,m.h],tall)
    const after=places(m)
    assert.equal(after.length,before.length,mode)
    // Units stay eight units off the wall, everything else moves exactly.
    after.forEach((p,i)=>assert.ok(Math.abs(p.x/m.w-before[i][0])<.007&&Math.abs(p.y/m.h-before[i][1])<.011,mode+' '+i))
    assert.deepEqual(m.players.map(p=>[p.count,p.kills,p.flags.length]),counts)
    assert.deepEqual(m.players.map(p=>p.plan?.feelings),feelings)
    const poles=m.players.flatMap(p=>p.flags)
    for(let i=0;i<poles.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(poles[i].x-poles[j].x,poles[i].y-poles[j].y)>=5,mode)
    if(m.objective?.carrier)assert.deepEqual([m.objective.flag.x,m.objective.flag.y],[m.objective.carrier.x,m.objective.carrier.y])
    // The match goes on, also at the far rim of the larger side.
    for(const shape of [phone,tall,wide,tall]){
      reshapeField(m,...shape)
      for(let i=0;i<200&&m.winner===null;i++)step(m)
      assert.ok(inside(m)&&places(m).every(p=>Number.isFinite(p.x+p.y)),mode+' '+shape)
    }
  }
})

test('the shape decides, not the way to it',()=>{
  const run=path=>{
    const m=createMatch(...wide,5,'domination',true,3,3,roster(2),false)
    m.units.forEach((u,i)=>Object.assign(u,{x:200+i*4,y:300+i%7*9}))
    for(const shape of path)reshapeField(m,...shape)
    return places(m).flatMap(p=>[p.x,p.y])
  }
  const direct=run([tall]),around=run([phone,wide,tall,phone,tall])
  direct.forEach((v,i)=>assert.ok(Math.abs(v-around[i])<1e-9))
  run([wide]).forEach((v,i)=>assert.ok(Math.abs(v-run([])[i])<1e-9))
})
