// The imagination of strong players against the real simulation, and the
// feelings of all players. The forward model gets no rule about any boost
// except the physics, so agreement with measured play is the proof.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,flag,RADIUS,CRUISE,STEP} from '../web/match.js'
import {groupsOf,imagine} from '../web/mind.js'
import {decide} from '../web/ai.js'

const near={x:700,y:360},far={x:330,y:560},home={x:480,y:300}
const disc=(list,c)=>list.forEach((u,i)=>Object.assign(u,{x:c.x+5.5*Math.sqrt(i)*Math.cos(i*2.4),y:c.y+5.5*Math.sqrt(i)*Math.sin(i*2.4)}))
function scene(mine,theirs,own=[],rival=[],seed=1){
  const m=createMatch(1280,720,seed,'last',false,7,3,null,true),size=[theirs,mine]
  m.units=[near,home].flatMap((c,team)=>{const list=m.units.filter(u=>u.team===team).slice(0,size[team]);disc(list,c);return list})
  m.players.forEach((p,i)=>{p.count=size[i]})
  flag(m,0,near)
  for(const [owner,list] of [[1,own],[0,rival]])for(const [kind,seconds=20] of list)
    m.boosts.effects[owner][kind]={kind,owner,start:0,from:0,until:seconds/STEP}
  m.sites=[{...near,life:60},{...far,life:60}]
  m.nextSite=m.boosts.next=Infinity
  return m
}
const left=m=>(player,kind)=>Math.max(0,((m.boosts?.effects[player]?.[kind]?.until??0)-m.ticks)*STEP)
const ratio=(own,foe)=>Math.log((own+6)/(foe+6))

test('imagined ends name the better move in every boost duel measured in real play',()=>{
  const phobia=['phobia'],shield=['immunity']
  const cases=[[90,90],[60,110],[110,60],[90,90,[phobia]],[60,110,[['phobia',14]]],[90,90,[['phobia',8]]],[90,90,[phobia],[phobia]],
    [90,90,[shield]],[90,90,[shield],[phobia]],[90,90,[shield],[shield]],[90,90,[['berserk']]],[90,90,[],[shield]],[60,110,[phobia],[shield]]]
  for(const [mine,theirs,own,rival] of cases){
    const real=[],seen=[]
    for(const goal of [near,far]){
      let a=0,b=0
      for(const seed of [1,2]){
        const m=scene(mine,theirs,own,rival,seed)
        flag(m,1,goal)
        while(m.ticks<27/STEP&&m.winner===null)step(m)
        a+=m.players[1].count;b+=m.players[0].count
      }
      real.push(ratio(a/2,b/2))
      const m=scene(mine,theirs,own,rival)
      const {count}=imagine({m,id:1,seconds:20,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0},[{...goal,stay:0}],false)
      seen.push(ratio(count[1],count[0]))
    }
    assert.equal(seen[0]>seen[1],real[0]>real[1],JSON.stringify({mine,theirs,own,rival,real,seen}))
  }
})

test('twenty seconds ahead the sizes are right within a factor and the leader is named',()=>{
  const error=[],still=[]
  let named=0,clear=0
  for(let seed=1;seed<=8;seed++){
    const m=createMatch(1280,760,seed,'last',true,5,3,[1,2].map(i=>({role:'ai',team:i,color:i,level:5,temper:3})),false)
    while(m.ticks<20/STEP&&m.winner===null)step(m)
    if(m.winner!==null)continue
    const before=m.players.map(p=>p.count)
    const {count}=imagine({m,id:0,seconds:20,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0},null,false)
    // Keep the planted flags and let the match run.
    for(const p of m.players)p.role='manual'
    for(let i=0;i<20/STEP&&m.winner===null;i++)step(m)
    m.players.forEach((p,i)=>{error.push(Math.abs(ratio(count[i],p.count)));still.push(Math.abs(ratio(before[i],p.count)))})
    const fact=ratio(m.players[0].count,m.players[1].count)
    if(Math.abs(fact)>.15){clear++;if(fact*ratio(count[0],count[1])>0)named++}
  }
  const mean=list=>Math.exp(list.reduce((a,b)=>a+b,0)/list.length)
  console.log('Typical error x'+mean(error).toFixed(2),'without a model x'+mean(still).toFixed(2),'leader',named+'/'+clear)
  assert.ok(mean(error)<1.8 && mean(error)<.75*mean(still))
  assert.ok(clear>=4 && named>=clear-1)
})

test('imagining draws no random numbers and leaves the match untouched',()=>{
  const m=scene(90,90,[['phobia']])
  for(const key of ['random','siteRandom'])Object.defineProperty(m,key,{value:()=>assert.fail('read '+key)})
  const before=JSON.stringify([m.units,m.players,m.sites,m.boosts.effects])
  m.players[1].level=7
  const goal=decide(m,RADIUS,CRUISE,1,STEP,{})
  assert.ok(goal)
  assert.equal(JSON.stringify([m.units,m.players,m.sites,m.boosts.effects]),before)
})

// Feelings, after KARMA. A number lives only while behaviour shows it.
function hurt(level,temper,mine=70,theirs=100){
  const m=scene(120,theirs)
  Object.assign(m.players[1],{level,temper})
  m.sites=[]
  const first={}
  decide(m,RADIUS,CRUISE,1,STEP,first)
  m.players[1].plan=first
  // Fifty viruses fell in a fight during the last second.
  m.units=[...m.units.filter(u=>u.team===0),...m.units.filter(u=>u.team===1).slice(0,mine)]
  m.players[1].count=mine
  m.ticks+=60
  const second={}
  decide(m,RADIUS,CRUISE,1,STEP,second)
  return second.feelings
}
test('losses frighten the cautious and enrage the bold, then the feeling cools down',()=>{
  assert.ok(hurt(1,1).nerve<-.5)
  assert.ok(hurt(1,5).nerve>.5)
  assert.equal(hurt(1,1).grudge[0],1)
  const m=scene(90,90)
  m.players[1].plan={feelings:{count:90,born:0,kills:0,tick:0,nerve:-1,grudge:[1,0]},path:[],rivals:[]}
  m.ticks=30/STEP
  const later={}
  decide(m,RADIUS,CRUISE,1,STEP,later)
  assert.ok(Math.abs(later.feelings.nerve)<.05 && later.feelings.grudge[0]<.4)
})
test('a colony takes revenge on the rival who hurt it',()=>{
  const aim=(level,offender)=>{
    const m=createMatch(1280,720,3,'last',false,level,4,[1,2,3].map(i=>({role:'ai',team:i,color:i,level,temper:4})))
    ;[{x:640,y:360},{x:300,y:360},{x:980,y:360}].forEach((c,team)=>disc(m.units.filter(u=>u.team===team),c))
    m.sites=[]
    const grudge=[0,0,0];if(offender)grudge[offender]=1
    m.players[0].plan={feelings:{count:110,born:0,kills:0,tick:0,nerve:0,grudge},path:[],rivals:[]}
    const out={}
    decide(m,RADIUS,CRUISE,0,STEP,out)
    return out.options.filter(o=>o.type==='attack').sort((a,b)=>b.score-a.score)[0].point.team
  }
  for(const level of [1,2,3])assert.deepEqual([aim(level,1),aim(level,2)],[1,2],'level '+level)
})
test('a strong colony sends a stream for a bomb beside the rival',()=>{
  const m=scene(170,110)
  // Colony 1 is larger here, the bomb lies at the edge of the rival's crowd.
  m.boosts.item={kind:'biobomb',x:600,y:330,until:18/STEP}
  for(const level of [5,6,7]){
    m.players[1].level=level
    const plan={}
    decide(m,RADIUS,CRUISE,1,STEP,plan)
    const goals=[plan.path[0],...plan.extra]
    assert.ok(goals.some(p=>Math.hypot(p.x-600,p.y-330)<1),'level '+level+' '+JSON.stringify(goals))
  }
})
