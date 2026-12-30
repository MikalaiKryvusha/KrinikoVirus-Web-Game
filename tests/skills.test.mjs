// The scale of arts. The owner asked for no steps between the levels, every
// art grows from almost nothing to perfection. GOAL.md, 29 December, 02:26
// to 02:31. The first test reads the table, the others count real decisions.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createMatch,step,flag,RADIUS,CRUISE,STEP} from '../web/match.js'
import {decide} from '../web/ai.js'
import {arts,artOf,artDraw,often,TOP_LEVEL} from '../web/skills.js'

const falling=['ticks','daze','slips'],levels=[1,2,3,4,5,6,7]

test('every art grows at each of the seven levels and is never switched off or on',()=>{
  assert.equal(TOP_LEVEL,7)
  for(const [name,row] of Object.entries(arts)){
    assert.equal(row.length,7,name)
    const sign=falling.includes(name)?-1:1
    for(let i=1;i<7;i++)assert.ok(sign*(row[i]-row[i-1])>0,name+' '+row)
    // The weakest player has a trace of each art, the strongest masters it.
    if(sign>0){
      assert.ok(row[0]>0 && row[0]<=.15*row[6],name+' starts at '+row[0])
      // No single level brings more than two fifths of the whole way.
      for(let i=1;i<7;i++)assert.ok(row[i]-row[i-1]<=.42*row[6],name+' jumps at level '+(i+1))
    }
  }
  // Decisions depend on the table alone. A comparison with a level would
  // bring a step back.
  for(const file of ['ai','mind','strategy','match'])
    assert.doesNotMatch(readFileSync('web/'+file+'.js','utf8'),/(?:level|foresight|glide|clarity|answer|trust|memory|reading)\)?\s*(?:[<>]=?|={2,3}|!==?)\s*\.?\d/,file)
})

test('a technique is remembered in proportion, evenly and in the same way everywhere',()=>{
  const m={ticks:0,sightings:{sites:[180]}}
  const share=(name,id)=>{
    let n=0
    for(let i=0;i<2000;i++){m.ticks=i*480;if(artDraw(m,id,name)<.3)n++}
    return n/2000
  }
  for(const name of ['flank','decoy','thrift'])for(const id of [0,1,3])assert.ok(Math.abs(share(name,id)-.3)<.04,name+share(name,id))
  // Within a spell the answer holds, so a swarm does not jitter.
  m.ticks=4800
  const held=artDraw(m,1,'flank')
  m.ticks=5279
  assert.equal(artDraw(m,1,'flank'),held)
  m.ticks=5280
  assert.notEqual(artDraw(m,1,'flank'),held)
  // A fractional number of streams averages out.
  let sum=0
  for(let i=0;i<2000;i++){m.ticks=i*480;sum+=often(m,0,'streams',4)}
  assert.ok(Math.abs(sum/2000-artOf('streams',4))<.05)
})

// One scene per technique. Count over many spells how often a level uses it.
function crowd(level,own,foe,at={x:800,y:360},there={x:480,y:360},mode='last'){
  const m=createMatch(1280,720,3,mode,true,level,3,null,true,mode==='last'?undefined:2)
  m.units=[]
  for(const [team,n,c] of [[0,foe,there],[1,own,at]]){
    m.players[team].count=n
    for(let i=0;i<n;i++)m.units.push({team,x:c.x+5.5*Math.sqrt(i)*Math.cos(i*2.4),y:c.y+5.5*Math.sqrt(i)*Math.sin(i*2.4),vx:0,vy:0,alive:true})
  }
  m.sites=[];m.nextSite=Infinity
  return m
}
// A second flank needs a first one, restraint needs a spare stream. Such
// moments are rare for a novice, so look at more of them.
const rare=['pincer','restraint']
function practice(name,build,spells=rare.includes(name)?3000:120){
  return levels.map(level=>{
    const m=build(level),sum=[0,0]
    for(let i=0;i<spells;i++){
      m.ticks=480*i;m.players[1].plan=undefined;m.players[1].turns=i
      const out={}
      decide(m,RADIUS,CRUISE,1,STEP,out)
      const [chances,uses]=out.practice[name]??[0,0]
      sum[0]+=chances;sum[1]+=uses
    }
    assert.ok(sum[0]>=30,name+' came up '+sum[0]+' times at level '+level)
    return sum[1]/sum[0]
  })
}
const scenes={
  slips:level=>{const m=crowd(level,120,400);m.sites=[{x:800,y:360},{x:1000,y:180}];return m},
  caution:level=>{const m=crowd(level,120,100,{x:700,y:360});m.boosts.effects[0].immunity={until:1e9};return m},
  thrift:level=>{const m=crowd(level,120,100);m.boosts.item={kind:'wave',x:1200,y:660,until:1e9};return m},
  flank:level=>crowd(level,320,60),
  pincer:level=>crowd(level,320,60),
  decoy:level=>crowd(level,100,300,{x:640,y:360},{x:500,y:360}),
  restraint:level=>{
    const m=crowd(level,150,250,{x:800,y:360},{x:500,y:360});m.sites=[{x:800,y:360}]
    m.boosts.item={kind:'berserk',x:660,y:360,until:1e9}
    return m
  },
  quiet:level=>{const m=crowd(level,18,18,undefined,undefined,'survival');m.sites=[{x:800,y:360}];m.limitSeconds=1e9;return m},
  // The rival walks to a bomb that lies beside the own swarm.
  blast:level=>{
    const m=crowd(level,120,100,{x:760,y:360},{x:500,y:360})
    m.boosts.item={kind:'biobomb',x:610,y:360,until:1e9}
    flag(m,0,{x:610,y:360})
    return m
  },
  // The Queen stands at the edge of her swarm, towards a few rivals far away.
  ward:level=>{
    const m=crowd(level,240,25,{x:900,y:360},{x:260,y:360},'hunt')
    m.limitSeconds=1e9;m.sites=[]
    m.queen={x:800,y:360,player:1,team:2}
    m.players[0].huntScore=0;m.players[1].huntScore=300
    return m
  },
  // The Hunter trails by fifty points and only 25 rivals are left.
  herding:level=>{
    const m=crowd(level,200,25,undefined,undefined,'hunt')
    m.limitSeconds=1e9;m.sites=[{x:480,y:360}]
    m.queen={x:800,y:360,player:1,team:2}
    m.players[0].huntScore=80;m.players[1].huntScore=30
    return m
  }
}
for(const [name,build] of Object.entries(scenes))test('levels practise '+name+' more and more evenly',()=>{
  const use=practice(name,build)
  console.log(name,use.map(v=>Math.round(100*v)+'%').join(' '))
  const rising=falling.includes(name)?use.slice().reverse():use
  for(let i=1;i<7;i++)assert.ok(rising[i]>=rising[i-1]-.06,name+' '+use)
  assert.equal(rising[6],falling.includes(name)?rising[6]:1)
  assert.ok(use[0]>0 && Math.abs(use[0]-arts[name][0])<.08)
})

test('a rough hand still plants every pole on the field',()=>{
  // Fight near a wall, where a careless offset would leave the field.
  let poles=0
  for(const level of levels)for(const [own,foe] of [[320,60],[100,300]]){
    const m=crowd(level,own,foe,{x:600,y:170},{x:770,y:200})
    for(let i=0;i<400;i++){
      m.ticks=480*i;m.players[1].plan=undefined;m.players[1].turns=i
      const out={}
      decide(m,RADIUS,CRUISE,1,STEP,out)
      for(const p of out.extra){poles++;assert.ok(p.x>0&&p.y>0&&p.x<m.w&&p.y<m.h,level+' '+JSON.stringify(p))}
    }
  }
  assert.ok(poles>1000)
})

// The strongest guard against hidden steps. Change one art of one level and
// its decisions must change somewhere. A rule that ignores the art below or
// above some level fails here, however the condition is written.
test('each art plays a part in the decisions of each level',()=>{
  const near={x:480,y:360},home={x:800,y:360}
  const field=level=>{
    const m=crowd(level,240,150,home,near)
    m.sites=[{x:800,y:360},{x:1050,y:560},{x:300,y:160}]
    m.sightings={sites:[180,1500,3100],items:[400,1700,2900]}
    m.boosts.item={kind:'budding',x:690,y:250,until:1e9}
    flag(m,0,{x:640,y:420})
    return m
  }
  const places={
    any:[field],
    // The ordinary field has no control points. A small colony must choose
    // whether it can supply a growth site and both neutral points at once.
    fronts:[level=>{
      const m=createMatch(1280,720,3,'domination',true,level,3,null,true)
      m.sites=[{x:980,y:160}]
      return m
    }],
    slips:[scenes.slips],caution:[scenes.caution],thrift:[scenes.thrift],quiet:[scenes.quiet],flank:[scenes.flank],pincer:[scenes.pincer],
    decoy:[scenes.decoy],restraint:[scenes.restraint],herding:[scenes.herding],blast:[scenes.blast],ward:[scenes.ward],
    // Many sites are about to go out, a novice notices one in ten.
    notice:[1,2,3,4].map(i=>level=>{const m=field(level);m.sites=[0,1,2,3,4,5,6,7].map(k=>({x:120+130*k+11*i,y:k%2?560:160,fading:2}));return m}),
    memory:[level=>{const m=field(level);m.sites=[];m.boosts.item=null;return m}],
    lead:[level=>{const m=crowd(level,320,60);flag(m,0,{x:200,y:120});return m}],
    reading:[level=>{const m=crowd(level,320,60);flag(m,0,{x:200,y:120});return m}],
    glide:[[70,360,250,360],[640,650,640,500],[90,640,220,500],[60,300,190,380],[600,60,560,190]].map(([x,y,a,b])=>level=>crowd(level,55,220,{x,y},{x:a,y:b}))
  }
  const look=(build,level)=>{
    const m=build(level),seen=[]
    m.limitSeconds=1e9
    for(let i=1;i<=150;i++){
      m.ticks=480*i;m.players[1].plan=undefined;m.players[1].turns=i
      const out={}
      decide(m,RADIUS,CRUISE,1,STEP,out)
      // Only what a decision is made of. The trace itself proves nothing.
      seen.push([out.path,out.extra,out.options.map(o=>[o.point.x,o.point.y,o.score])])
    }
    return JSON.stringify(seen)
  }
  for(const name of Object.keys(arts).filter(name=>!['ticks','daze'].includes(name)))for(const level of levels){
    // Some arts rest on another one, which a novice rarely has. Lend it the
    // skill of a Grandmaster in that one for the comparison.
    const lent={answer:['look','trust','clarity'],pincer:['flank'],restraint:['streams']}[name]??[],own=lent.map(k=>arts[k][level-1])
    for(const k of lent)arts[k][level-1]=arts[k][6]
    const builds=places[name]??places.any,row=arts[name],usual=row[level-1],before=builds.map(b=>look(b,level))
    // Turn the art off, or for a mistake that the best never make, on.
    row[level-1]=usual?0:1
    try{assert.ok(builds.some((b,i)=>look(b,level)!==before[i]),name+' means nothing to level '+level)}
    finally{row[level-1]=usual;lent.forEach((k,i)=>{arts[k][level-1]=own[i]})}
  }
})

test('pauses, neat hands and firm plans follow the level too',()=>{
  // A match of two equals, the share of turns that lasted longer than usual.
  const pauses=levels.map(level=>{
    let long=0,all=0
    for(const seed of [1,2,3]){
      const m=createMatch(1280,760,seed,'growth',true,level,3,[1,2].map(i=>({role:'ai',team:i,color:i,level,temper:3})),false,2)
      while(m.winner===null&&m.ticks<6000){
        step(m)
        for(const p of m.players)if(p.plan?.tick===m.ticks){all++;if(p.nextBot-m.ticks>arts.ticks[level-1])long++}
      }
    }
    return long/all
  })
  console.log('long pauses',pauses.map(v=>Math.round(100*v)+'%').join(' '))
  assert.ok(pauses[0]>.3 && pauses[3]>.05 && pauses[3]<pauses[0] && pauses[6]===0)
  // How far a flank pole lands from the place a Grandmaster picks.
  const miss=levels.map(level=>{
    const poles=l=>{const m=scenes.flank(l),out=[];for(let i=0;i<400;i++){m.ticks=480*i;m.players[1].plan=undefined;m.players[1].turns=1e6;const t={};decide(m,RADIUS,CRUISE,1,STEP,t);out.push(t.extra)}return out}
    const ideal=poles(7)[0],off=[]
    for(const extra of poles(level))for(const p of extra)off.push(Math.min(...ideal.map(q=>Math.hypot(q.x-p.x,q.y-p.y))))
    return off.length?off.reduce((a,b)=>a+b)/off.length:NaN
  })
  console.log('flank poles miss by',miss.map(v=>v.toFixed(0)).join(' '))
  for(let i=1;i<7;i++)assert.ok(miss[i]<miss[i-1]+1,'neatness '+miss)
  assert.ok(miss[0]>30 && miss[6]<1)
  // Nothing visible has changed, so the chosen goal gains weight.
  const bonus=levels.map(level=>{
    const m=scenes.slips(level),first={},second={}
    decide(m,RADIUS,CRUISE,1,STEP,first)
    m.players[1].plan=first
    decide(m,RADIUS,CRUISE,1,STEP,second)
    const [goal]=first.path,of=t=>t.options.find(o=>o.type===goal.type&&Math.hypot(o.point.x-goal.x,o.point.y-goal.y)<1).score
    return of(second)-of(first)
  })
  for(let i=1;i<7;i++)assert.ok(bonus[i]>bonus[i-1],'firmness '+bonus)
})

test('every level looks ahead, the weak shortly and through rose glasses',()=>{
  const view=level=>{
    const m=crowd(level,100,100,{x:760,y:360},{x:520,y:360})
    m.sites=[{x:1000,y:600}]
    flag(m,0,{x:760,y:360});flag(m,1,{x:520,y:360})
    const out={}
    decide(m,RADIUS,CRUISE,1,STEP,out)
    assert.ok(out.expect,'level '+level)
    assert.ok(out.options.every(o=>Number.isFinite(o.foresight)))
    return out.expect
  }
  const seconds=levels.map(l=>view(l).horizon)
  assert.deepEqual(seconds,arts.look)
  assert.ok(levels.every(l=>{const v=view(l);return v.seconds>=v.horizon&&v.seconds<=v.until}))
  // The look goes on while swarms fight, a novice still sees a moment only.
  assert.ok(view(1).until<2.6 && view(7).until===27)
  // Two equal swarms meet. The novice still believes in its own.
  const {count}=view(1)
  assert.ok(count[1]>=99)
})

test('an extra goal of a novice lasts one turn and stays a rare slip',()=>{
  let turns=0,more=0
  for(let seed=1;seed<=4;seed++){
    const m=createMatch(1280,760,seed,'time',true,1,3,[1,2].map(i=>({role:'ai',team:i,color:i,level:1,temper:3})),true,5)
    while(m.winner===null&&m.ticks<90/STEP){
      step(m)
      for(const p of m.players)if(p.count&&p.plan?.tick===m.ticks){turns++;if(p.flags.length>1)more++}
    }
  }
  console.log('novice with a second pole',more,'of',turns,'turns')
  assert.ok(turns>30)
  assert.ok(more/turns<.4,more+' of '+turns)
})
