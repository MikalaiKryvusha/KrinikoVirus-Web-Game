import test from 'node:test'
import assert from 'node:assert/strict'
import {zoneRally} from '../web/ai.js'
import {createMatch,step,RADIUS} from '../web/match.js'
import {ZONE_RADIUS} from '../web/objectives.js'

const point={x:320,y:240}
const unit=(team,x,y=0)=>({team,x:point.x+x,y:point.y+y})
const aim=(...units)=>zoneRally({units,players:[{team:1},{team:2},{team:1}]},point,1,RADIUS).goal

test('A and B use the centre when clear, including symmetric opposing pressure',()=>{
  assert.equal(aim(),point)
  assert.equal(aim(unit(0,10),unit(1,90)),point)
  assert.equal(aim(unit(1,20),unit(1,-20)),point)
})

test('the rally responds to the local front, counts allies and stays inside the point',()=>{
  for(const [dx,dy] of [[48,0],[-48,0],[0,48],[0,-48],[24,32]]){
    const threat=unit(1,dx,dy)
    const advance=aim(unit(2,0),threat),hold=aim(threat)
    for(const [goal,sign] of [[advance,1],[hold,-1]]){
      const x=goal.x-point.x,y=goal.y-point.y
      assert.ok(Math.abs(Math.hypot(x,y)-ZONE_RADIUS/2)<1e-8)
      assert.ok(sign*(dx*x+dy*y)>0)
    }
  }
})

test('a live Domination match supplies growth during capture and uses tactical offsets',()=>{
  const roster=[1,2].map(team=>({team,color:team,role:'ai',level:7,temper:3}))
  const m=createMatch(1280,760,1,'domination',true,3,3,roster,true)
  const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  let supply=false,shift=false
  for(let i=0;i<5400&&m.winner===null&&!(supply&&shift);i++){
    step(m)
    for(const p of m.players)if(p.plan?.tick===m.ticks){
      const zone=p.flags.some(f=>m.objective.points.some(pt=>near(pt,f)<ZONE_RADIUS))
      supply||=zone&&p.flags.some(f=>m.sites.some(s=>near(f,s)<.01))
      const goal=p.plan.path[0]
      shift||=goal?.type==='point'&&m.objective.points.some(pt=>Math.abs(near(goal,pt)-ZONE_RADIUS/2)<.01)
      assert.ok(p.flags.length<=4)
    }
  }
  assert.ok(supply,'simultaneous supply and capture')
  assert.ok(shift,'a tactical primary pole')
})
