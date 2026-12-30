// The imagination of strong players against the real simulation, and the
// feelings of all players. The forward model gets no rule about any boost
// except the physics, so agreement with measured play is the proof.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,flag,queenView,RADIUS,CRUISE,STEP} from '../web/match.js'
import {groupsOf,imagine,preyShortage} from '../web/mind.js'
import {decide} from '../web/ai.js'
import {readFileSync} from 'node:fs'
import {artOf} from '../web/skills.js'

const near={x:700,y:360},far={x:330,y:560},home={x:480,y:300}
const disc=(list,c)=>list.forEach((u,i)=>Object.assign(u,{x:c.x+5.5*Math.sqrt(i)*Math.cos(i*2.4),y:c.y+5.5*Math.sqrt(i)*Math.sin(i*2.4)}))
function scene(mine,theirs,own=[],rival=[],seed=1){
  const m=createMatch(1280,720,seed,'last',false,7,3,null,true),size=[theirs,mine]
  m.units=[near,home].flatMap((c,team)=>{const list=m.units.filter(u=>u.team===team).slice(0,size[team]);
    // A match starts with 110 on each side, a larger swarm needs more of them.
    while(list.length<size[team])list.push({...list[0]})
    disc(list,c);return list})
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
  for(let seed=1;seed<=24;seed++){
    const m=createMatch(1280,760,seed,'last',true,5,3,[1,2].map(i=>({role:'ai',team:i,color:i,level:5,temper:3})),false)
    while(m.ticks<20/STEP&&m.winner===null)step(m)
    if(m.winner!==null)continue
    const before=m.players.map(p=>p.count)
    const {count,elapsed}=imagine({m,id:0,seconds:20,quiet:0,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0},null,false)
    assert.equal(elapsed,20)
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
  assert.ok(clear>=12 && named>=.85*clear)
})

// Both swarms head for one site. The old model expected mutual annihilation
// within seconds, in play half a minute later many still live.
test('two swarms that meet on one site wear each other down as slowly as in play',()=>{
  const site={x:640,y:380},seconds=15
  for(const [mine,theirs,a,b] of [[105,103,300,300],[105,60,300,300],[105,103,150,300],[60,105,150,300]]){
    const meet=seed=>{
      const m=createMatch(1280,760,seed,'last',false,7,3),size=[mine,theirs]
      m.units=[a,-b].flatMap((d,team)=>{const list=m.units.filter(u=>u.team===team).slice(0,size[team]);disc(list,{x:site.x-d,y:site.y});return list})
      m.players.forEach((p,i)=>{p.count=size[i]})
      flag(m,0,site);flag(m,1,site)
      m.sites=[{...site,life:60}];m.nextSite=Infinity
      return m
    }
    const real=[0,0]
    for(const seed of [1,2,3,4]){
      const m=meet(seed)
      while(m.ticks<(seconds+7)/STEP&&m.winner===null)step(m)
      m.players.forEach((p,i)=>{real[i]+=p.count/4})
    }
    const m=meet(1)
    const {count}=imagine({m,id:0,seconds,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0},null,false)
    const off=Math.exp(Math.abs(ratio(...count)-ratio(...real)))
    console.log('meeting',mine+':'+theirs,'real',real.map(Math.round).join(':'),'imagined',count.map(Math.round).join(':'),'x'+off.toFixed(2))
    assert.ok(off<2.6,'off by x'+off)
  }
})

test('an outnumbered colony never seeks its own end, not even the boldest',()=>{
  for(let level=1;level<=7;level++)for(let temper=1;temper<=5;temper++)for(const mode of ['last','growth','time']){
    const m=createMatch(1280,720,5,mode,true,level,temper),size=[400,40]
    m.units=[{x:460,y:360},{x:820,y:360}].flatMap((c,team)=>{
      const list=Array.from({length:size[team]},()=>({team,vx:0,vy:0,alive:true}))
      disc(list,c)
      return list
    })
    m.players.forEach((p,i)=>{p.count=size[i]})
    m.players[0].born=300;m.players[1].born=30
    m.sites=[{x:1050,y:200}]
    const out={}
    decide(m,RADIUS,CRUISE,1,STEP,out)
    assert.notEqual(out.path[0].type,'attack',[level,temper,mode].join())
  }
})

test('with two rivals left the dead never win, whatever the board says',()=>{
  for(const mode of ['time','hunt','survival']){
    const m=createMatch(1280,720,5,mode,true,7,3,[1,2,3].map(i=>({role:'ai',team:i,color:i,level:7,temper:5}))),size=[40,400,200]
    m.units=[{x:820,y:360},{x:460,y:360},{x:1100,y:620}].flatMap((c,team)=>{
      const list=Array.from({length:size[team]},()=>({team,vx:0,vy:0,alive:true}))
      disc(list,c)
      return list
    })
    m.players.forEach((p,i)=>{p.count=size[i];p.born=p.huntScore=p.longest=i?10:900})
    if(mode==='hunt')Object.assign(m.hunt,{queen:m.units.find(u=>u.team===1)})
    m.sites=[{x:1000,y:180}]
    const see=route=>imagine({m:{...m,queen:mode==='hunt'?{x:460,y:360,player:1,team:2}:null},id:0,seconds:20,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0},route,false)
    const death=see([{x:460,y:360,follow:1}]),life=see([{x:1000,y:180}])
    assert.ok(death.count[0]<1 && life.count[0]>1,mode)
    assert.ok(death.worth<life.worth-10,mode+' '+death.worth+' '+life.worth)
  }
})

test('a race near its target outweighs the food',()=>{
  // The rival carries the flag and needs a few more seconds.
  const goal=score=>{
    const m=createMatch(1280,720,5,'ctf',true,7,3)
    disc(m.units.filter(u=>!u.team),{x:640,y:360});disc(m.units.filter(u=>u.team),{x:900,y:420})
    Object.assign(m.objective,{carrier:m.units[0]})
    Object.assign(m.objective.flag,{x:640,y:360,team:1,player:0})
    m.objective.scores[1]=score
    m.sites=[{x:1080,y:500,life:60}];m.nextSite=Infinity
    m.players[1].nextBot=1
    step(m)
    return m.players[1].plan.path[0].type
  }
  assert.ok(['flag','attack'].includes(goal(90)),goal(90))
  // In both races the target ends the imagined match for the leader.
  for(const mode of ['ctf','domination']){
    const m=createMatch(1280,720,5,mode,true,7,3)
    const race=(mine,theirs)=>{
      const scores={1:theirs,2:mine},owner=mine>theirs?2:1
      const objective=mode==='ctf'?{flag:{x:900,y:200,team:owner,player:owner-1},scores,target:100}:
        {points:[{name:'A',x:640,y:100,team:owner,contested:false,claimant:null,progress:0}],scores,target:100}
      return imagine({m:{...m,objective},id:1,seconds:15,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0},null,false).worth
    }
    assert.ok(race(95,10)>10 && race(10,95)<-10 && Math.abs(race(50,10))<10,mode)
  }
})

test('the imagination counts income, captures and calm time by the rules',()=>{
  const see=(m,route,seconds)=>imagine({m,id:1,seconds,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0,quiet:0},route,false)
  const base=(mode,own,at,foe,there)=>{
    const m=createMatch(1280,720,5,mode,false,7,3),size=[foe,own]
    m.units=[there,at].flatMap((c,team)=>{const l=Array.from({length:size[team]},()=>({team,vx:0,vy:0,alive:true}));disc(l,c);return l})
    m.players.forEach((p,i)=>{p.count=size[i]})
    m.sites=[]
    return m
  }
  const far={x:200,y:600},spot={x:900,y:200},zone=team=>({name:'A',...spot,team,contested:false,claimant:null,progress:0})
  // The carrier earns a second for a second.
  const flag=base('ctf',60,spot,60,far)
  flag.objective={flag:{...spot,team:2,player:1},scores:{1:0,2:0},target:100}
  assert.ok(Math.abs(see(flag,[spot],10).gained[2]-10)<1)
  // Five seconds for a neutral zone, ten for one of the rival.
  const hold=(team,seconds)=>{const m=base('domination',60,spot,60,far);m.objective={points:[zone(team)],scores:{1:0,2:0},target:100};return see(m,[spot],seconds).gained}
  assert.ok(Math.abs((hold(null,15)[2]??0)-10)<1.1 && Math.abs((hold(1,15)[2]??0)-5)<1.1)
  assert.ok(Math.abs((hold(1,15)[1]??0)-5)<1.1,'the owner earns until the zone turns neutral')
  // Nobody earns while both stand in it.
  const fight=base('domination',200,{x:860,y:200},200,{x:940,y:200})
  fight.objective={points:[zone(1)],scores:{1:0,2:0},target:100}
  assert.ok((see(fight,[spot],3).gained[1]??0)<1)
  // Survival rewards a small colony, a crowd earns nothing.
  const calm=own=>see(base('survival',own,spot,60,far),[spot],10).worth
  assert.ok(calm(12)>calm(30)+.8 && calm(30)>calm(80))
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
  // Attribute the losses to colony zero. Hunger has no attacker.
  m.players[1].lostTo[0]=theirs-mine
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
test('hunger never creates an offender, only the colony that dealt damage does',()=>{
  const roster=[1,2,3].map((team,id)=>({role:'ai',color:id+1,team,level:7,temper:3}))
  const m=createMatch(1280,720,1,'survival',true,3,3,roster,false,1)
  for(let i=0;i<110;i++)step(m)
  assert.ok(m.players.every(p=>!p.kills))
  assert.deepEqual(m.players[0].plan.feelings.grudge,[0,0,0])
  m.players[0].lostTo[2]++
  const trace={}
  decide(m,RADIUS,CRUISE,0,STEP,trace)
  assert.equal(trace.feelings.grudge[1],0)
  assert.ok(trace.feelings.grudge[2]>0)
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
test('fear and anger change what a colony does, not only a number',()=>{
  // The largest rival it still attacks in open water, after a scare and in a
  // rage. A Grandmaster keeps a cool head.
  const nerve=(level,value)=>{
    let largest=0
    for(let theirs=20;theirs<=400;theirs+=10){
      const m=createMatch(1280,720,5,'time',true,level,3),size=[theirs,150]
      m.units=[{x:500,y:360},{x:820,y:360}].flatMap((c,team)=>{
        const list=Array.from({length:size[team]},()=>({team,vx:0,vy:0,alive:true}))
        disc(list,c)
        return list
      })
      m.players.forEach((p,i)=>{p.count=size[i]})
      m.sites=[{x:1000,y:520}]
      m.players[1].plan={feelings:{count:150,born:0,kills:0,tick:0,nerve:value,grudge:[0,0]},path:[],rivals:[]}
      const out={}
      decide(m,RADIUS,CRUISE,1,STEP,out)
      if(out.path[0].type==='attack')largest=theirs
    }
    return largest
  }
  for(const level of [1,2,3,4])assert.ok(nerve(level,1)>=nerve(level,-1)+20,'level '+level+' '+nerve(level,1)+' '+nerve(level,-1))
  assert.ok(nerve(7,1)-nerve(7,-1)<nerve(1,1)-nerve(1,-1))
})
test('two against two leaves a choice of rivals and room for revenge',()=>{
  const first=offender=>{
    const m=createMatch(1280,720,3,'last',false,3,4,[1,2,2,1].map((team,i)=>({role:'ai',team,color:i+1,level:3,temper:4})))
    ;[{x:640,y:360},{x:300,y:360},{x:980,y:360},{x:640,y:120}].forEach((c,id)=>disc(m.units.filter(u=>u.team===id),c))
    m.sites=[]
    const grudge=[0,0,0,0];grudge[offender]=1
    m.players[0].plan={feelings:{count:110,born:0,kills:0,tick:0,nerve:0,grudge},path:[],rivals:[]}
    const out={}
    decide(m,RADIUS,CRUISE,0,STEP,out)
    return out.options.filter(o=>o.type==='attack').sort((a,b)=>b.score-a.score)[0].point.team
  }
  assert.deepEqual([first(1),first(2)],[1,2])
})
test('a decision on the final Survival tick never divides by a zero horizon',()=>{
  const roster=[1,2,3,4].map(team=>({team,color:team,role:'ai',level:7,temper:3}))
  const m=createMatch(1280,720,27,'survival',true,3,3,roster,true,1)
  while(m.ticks<m.limitSeconds/STEP-1&&m.winner===null)step(m)
  // Make sure that somebody decides on the very last tick.
  for(const p of m.players)p.nextBot=0
  step(m)
  assert.notEqual(m.winner,null)
  const plan=m.players.find(p=>p.plan?.tick===m.ticks)?.plan
  assert.ok(plan?.options.length>1)
  assert.ok(plan.options.every(o=>Number.isFinite(o.score)))
  assert.equal(plan.expect,null)
})
test('nobody looks past the final whistle',()=>{
  for(const level of [1,4,7])for(const rest of [1/60,25/60,80/60,2,6,12]){
    const m=createMatch(1280,720,5,'time',true,level,3)
    disc(m.units.filter(u=>!u.team),{x:560,y:360});disc(m.units.filter(u=>u.team),{x:680,y:360})
    m.ticks=(m.limitSeconds-rest)/STEP
    m.sites=[{x:900,y:300}]
    const out={}
    decide(m,RADIUS,CRUISE,1,STEP,out)
    assert.ok(out.expect.until<=rest+1e-9,level+' '+rest+' '+out.expect.until)
    assert.ok(out.expect.seconds<=out.expect.until+1e-9)
  }
})
test('the imagination gives the boosts of travel and growth their true effect',()=>{
  // How much a boost changes the size after some seconds, played and imagined.
  const start={x:300,y:360},goal={x:760,y:360}
  const play=(kind,seconds,site,at,seed)=>{
    const m=createMatch(1280,720,seed,'last',false,7,3,null,true),own=m.units.filter(u=>u.team===1).slice(0,70),foe=m.units.filter(u=>!u.team).slice(0,5)
    disc(own,at);disc(foe,{x:60,y:60});m.units=[...foe,...own]
    m.players[0].count=5;m.players[1].count=70
    flag(m,1,goal)
    m.sites=site?[{...goal,life:90}]:[];m.nextSite=m.boosts.next=Infinity
    if(kind)m.boosts.effects[1][kind]={kind,owner:1,start:0,from:0,until:20/STEP}
    const {count}=imagine({m,id:1,seconds,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0,quiet:0},[{...goal,stay:0}],false)
    while(m.ticks<seconds/STEP)step(m)
    return [m.players[1].count,count[1]]
  }
  const effect=(...a)=>{
    const sum=kind=>[1,2,3,4,5,6].map(seed=>play(kind,...a.slice(1),seed)).reduce((p,q)=>[p[0]+q[0],p[1]+q[1]])
    const on=sum(a[0]),off=sum(null)
    return [on[0]/off[0],on[1]/off[1]]
  }
  for(const [kind,...scene] of [['rush',22,true,start],['reserve',18,false,start],['fertility',14,true,goal],['budding',18,false,start]]){
    const [real,seen]=effect(kind,...scene)
    console.log(kind,'multiplies the colony by',real.toFixed(2),'in play,',seen.toFixed(2),'imagined')
    assert.ok(real>1.04 && seen>1.04 && Math.abs(Math.log(real/seen))<.13,kind+' '+real+' '+seen)
  }
})
test('two teams leave no choice, so a grudge changes nothing there',()=>{
  const values=grudge=>{
    const m=scene(90,90)
    Object.assign(m.players[1],{level:2,temper:4})
    m.players[1].plan={feelings:{count:90,born:0,kills:0,tick:0,nerve:0,grudge},path:[],rivals:[]}
    const out={}
    decide(m,RADIUS,CRUISE,1,STEP,out)
    return out.options.map(o=>o.score)
  }
  assert.deepEqual(values([1,0]),values([0,0]))
})
test('ten flags fold into a few groups that keep every virus',()=>{
  const m=createMatch(1280,760,4,'last',false,7,3)
  for(let i=0;i<10;i++)flag(m,0,{x:80+i*70,y:80+(i%3)*180})
  m.units.filter(u=>u.team===0).forEach((u,i)=>Object.assign(u,{x:80+i%10*70,y:90+(i%10%3)*180}))
  const own=groupsOf(m).filter(g=>g.player===0)
  assert.equal(own.length,4)
  assert.ok(Math.abs(own.reduce((n,g)=>n+g.n,0)-m.players[0].count)<1e-9)
})
test('the imagination knows the bomb, the Queen, the board and dead owners',()=>{
  const see=(m,route,id=1,seconds=10)=>imagine({m,id,seconds,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0},route,false)
  // A bomb beside the crowd costs the rival about a third of its reach.
  const field=scene(90,110),spot={x:620,y:350}
  const bomb=see(field,[{...spot,kind:'biobomb',reach:26},{...far}]).count,calm=see(field,[{...spot,reach:26},{...far}]).count
  assert.ok(bomb[0]<.9*calm[0],bomb+' '+calm)
  // Whoever kills the Queen earns from then on, so the attacker has points too.
  const hunt=scene(110,90)
  hunt.mode='hunt';hunt.limitSeconds=120
  hunt.queen={...near,player:0,team:1}
  for(const p of hunt.players)p.huntScore=0
  const {hunted}=see(hunt,[{...near,follow:0}])
  assert.ok(hunted[0]>5 && hunted[1]>5,'points '+hunted)
  // Harvest ends with the last rival and the board names the winner.
  const race=(own,theirs)=>{
    const m=scene(110,8)
    m.mode='time';m.limitSeconds=300
    m.players[1].born=own;m.players[0].born=theirs
    return see(m,[{...near}]).worth
  }
  assert.ok(race(900,100)>10 && race(100,900)<-10)
  // A zone stops paying once its team is gone.
  const zone=owner=>{
    const m=scene(110,8)
    m.mode='domination'
    m.objective={points:[{name:'A',x:1100,y:600,team:owner,contested:false,claimant:null,progress:0}],scores:{1:0,2:0}}
    return see(m,[{...near}],1,20)
  }
  assert.ok(zone(1).count[0]<1)
  // The swarm needs eight seconds to get there, the look goes on for twenty.
  assert.ok(zone(1).gained[1]<12,'paid '+zone(1).gained[1])
})
test('a Queen away from her swarm counts as a group of her own and is soon lost',()=>{
  const see=(x,mode='hunt')=>{
    const m=scene(150,30),ward={x,y:360,player:1,team:2}
    // One virus of colony 1 stands where the Queen is, the swarm at 480.
    Object.assign(m.units.find(u=>u.team===1),{x,y:360})
    m.mode=mode;m.limitSeconds=mode==='hunt'?300:0
    if(mode==='hunt'){m.queen=ward;for(const p of m.players)p.huntScore=0}
    else m.objective={flag:ward,scores:{1:0,2:0},target:100}
    const groups=groupsOf(m)
    return {groups,end:imagine({m,id:1,seconds:8,radius:RADIUS,cruise:CRUISE,left:left(m),groups,risk:0},[{x,y:360}],false)}
  }
  const safe=see(500),lost=see(690)
  assert.equal(safe.groups.filter(g=>g.player===1).length,1)
  assert.equal(lost.groups.find(g=>g.ward).n,1)
  assert.equal(lost.groups.filter(g=>g.player===1).reduce((n,g)=>n+g.n,0),150,'nobody counts twice')
  assert.ok(safe.end.worth>lost.end.worth+.3,safe.end.worth+' '+lost.end.worth)
  // The white flag falls with a lonely carrier and stops paying.
  assert.ok(see(500,'ctf').end.gained[2]>see(690,'ctf').end.gained[2]+2)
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

// The owner's order of 29 December 2026, 19:27. Every player knows the numbers
// of the bomb and of the Push, a Grandmaster foresees them best.
test('the stronger the player, the better it foresees a bomb and a Push',()=>{
  const levels=[1,2,3,4,5,6,7]
  const see=(m,route,level)=>imagine({m,id:1,seconds:3,radius:RADIUS,cruise:CRUISE,left:left(m),groups:groupsOf(m),risk:0,blast:artOf('blast',level)},route,false)
  const field=scene(90,110),at={x:610,y:330}
  const toll=levels.map(l=>see(field,[{...at,reach:26}],l).count[0]-see(field,[{...at,kind:'biobomb',reach:26}],l).count[0])
  for(let i=1;i<7;i++)assert.ok(toll[i]>toll[i-1],'kills '+toll)
  assert.ok(toll[0]<.05*110,'a novice counts on little '+toll[0])
  // Play the same blast for real, many times over.
  let real=0
  for(let seed=1;seed<=40;seed++){
    const m=scene(90,110,[],[],seed)
    m.boosts.item={kind:'biobomb',...at,until:60}
    m.units.find(u=>u.team===1).flight={x:2,y:0};Object.assign(m.units.find(u=>u.team===1),{x:at.x-2,y:at.y})
    step(m);real+=m.boosts.blasts[0].victims.length/40
  }
  // The imagined rival has grown until the blast, so compare the shares.
  const grown=see(field,[{...at,reach:26}],7).count[0],expect=toll[6]/grown
  assert.ok(Math.abs(expect/(real/110)-1)<.2,'the Grandmaster expects '+expect+', the blast kills '+real/110)
  // A rival is about to walk over a loose bomb beside the swarm. The better
  // the player, the more it fears for its own viruses.
  const threat=scene(110,110)
  threat.boosts.item={kind:'biobomb',x:640,y:345,until:60/STEP}
  const stay=levels.map(l=>imagine({m:threat,id:1,seconds:.5,quiet:0,radius:RADIUS,cruise:CRUISE,left:left(threat),groups:groupsOf(threat),risk:0,blast:artOf('blast',l)},[{x:480,y:300}],false).count[1])
  for(let i=1;i<7;i++)assert.ok(stay[i]<stay[i-1],'left '+stay)
  assert.ok(stay[0]-stay[6]>3,'left '+stay)
  // One pickup, one blast. When the rival gets there first, the own swarm
  // finds nothing and walks on as if the bomb had never been its goal.
  const taken=scene(110,110),mark={x:640,y:345},toBomb=kind=>imagine({m:taken,id:1,seconds:12,radius:RADIUS,cruise:CRUISE,left:left(taken),groups:groupsOf(taken),risk:0,blast:1},[{...mark,...kind,reach:26}],false)
  taken.boosts.item={kind:'biobomb',...mark,until:60/STEP}
  assert.deepEqual(toBomb({kind:'biobomb'}),toBomb({}),'a bomb set off by the rival goes off once')
  // Only a good player sees that a Push drives the rival off its food.
  const pushed=l=>{const m=scene(90,110);return see(m,[{...at,kind:'wave',reach:26}],l).count[0]}
  assert.ok(pushed(1)>pushed(4)&&pushed(4)>pushed(7),'fed '+levels.map(pushed))
})
// Two bombs of the same look. One lies in the crowd, the other at its rim.
test('a strong player weighs a pickup by its real toll',()=>{
  const worth=(level,kind,x,y)=>{
    const m=scene(150,110)
    m.players[1].level=level;m.boosts.item={kind,x,y,until:18/STEP}
    const plan={};decide(m,RADIUS,CRUISE,1,STEP,plan)
    // A useless pickup is not even considered.
    return plan.options.find(o=>o.type==='item')?.habit??0
  }
  for(const kind of ['biobomb','wave']){
    const gain=[1,4,7].map(level=>worth(level,kind,700,420)-worth(level,kind,700,590))
    assert.ok(gain[2]>gain[1]&&gain[1]>gain[0],kind+' '+gain)
  }
})

// The owner's case, 29 December 2026, 18:01. In Hunt the match ends with the
// last rival, and only rivals are worth points. A Grandmaster behind on the
// board must not strangle the few that are left.
test('a trailing Hunter lets few rivals breed, then harvests, a leading one finishes them',()=>{
  const choose=(foe,score,hunter=1)=>{
    const m=scene(1,1),size=[foe,200]
    m.units=[near,home].flatMap((c,team)=>{const list=Array.from({length:size[team]},()=>({...m.units[team]}));disc(list,c);return list})
    m.players.forEach((p,i)=>{p.count=size[i];p.huntScore=score[1-i]})
    m.mode='hunt';m.limitSeconds=240
    m.queen={...(hunter?home:near),player:hunter,team:hunter+1}
    // One growth site on the whole field, and the rivals live there.
    m.sites=[{...near,life:60}]
    const out={}
    decide(m,RADIUS,CRUISE,1,STEP,out)
    return Math.hypot(out.path[0].x-near.x,out.path[0].y-near.y)
  }
  // A swarm of 200 is 85 units wide on each side. Whether it comes to fight
  // or to eat, it kills the rivals there.
  assert.ok(choose(25,[30,80])>200,'behind by fifty with 25 rivals left')
  assert.ok(choose(25,[30,80],0)>200,'also while the rival holds the Queen')
  assert.ok(choose(90,[30,80])<60,'ninety are enough to win')
  assert.ok(choose(25,[80,30])<60,'ahead, the last kill wins the match')
  // The need itself: gap, number of prey, own size, time and the Queen.
  assert.equal(preyShortage(50,25,200,200,true),1)
  assert.equal(preyShortage(50,90,200,200,true),0)
  assert.ok(preyShortage(50,90,200,200,false)>.8)
  assert.equal(preyShortage(-1,25,200,200,true),0)
  assert.equal(preyShortage(50,60,50,200,true),0)
  assert.equal(preyShortage(50,25,200,0,true),0)
})

// The owner's word of 30 December 2026, 00:02. A dead colony can still win on the
// board. Map 4 of three Grandmasters: 58 viruses with the Queen, 11 points short,
// and 7 viruses left. They could double on the way, which nobody can count on.
test('a Grandmaster behind a dead leader does not bet the Hunt on prey that still has to grow',()=>{
  const goal=(prey,dead)=>{
    const m=createMatch(1280,760,4,'hunt',true,7,3,[1,2,3].map(i=>({role:'ai',team:i,color:i,level:7,temper:3})),true)
    const size=[58,prey,0],place=[{x:591,y:414},{x:449,y:300}]
    m.units=place.flatMap((c,team)=>{const list=Array.from({length:size[team]},()=>({...m.units.find(u=>u.team===team)}));disc(list,c);return list})
    m.players.forEach((p,i)=>{p.count=size[i];p.huntScore=[19,27,dead][i];p.flags=[]})
    flag(m,0,place[0]);flag(m,1,{x:432,y:256})
    m.queen={...place[0],player:0,team:1}
    m.sites=[{x:577,y:611},{x:432,y:256}]
    m.boosts.item=null;m.ticks=2880
    const out={}
    decide(m,RADIUS,CRUISE,0,STEP,out)
    return Math.hypot(out.path[0].x-432,out.path[0].y-256)
  }
  assert.ok(goal(7,30)>250,'it leaves the prey and its site alone')
  assert.ok(goal(20,20)<50,'with enough prey it strikes')
})

// Chrome and Safari round sines, arctangents and roots differently in the last
// bit. The third review round found Hunts that fell apart in a room for it. Here
// one engine plays both parts: the same moments with every result nudged.
const inexact=Object.fromEntries(['sin','cos','atan2','hypot','exp','log'].map(n=>[n,Math[n]]))
function nudged(way,run,salt=0){
  let k=way
  // With a salt the pattern of the errors changes too, not only its start.
  const off=()=>(salt?((Math.imul(++k,2654435761)^Math.imul(salt,40503))>>>9)%3:++k%3)-1
  try{for(const n in inexact)Math[n]=(...a)=>inexact[n](...a)*(1+off()*2.3e-16);return run()}
  finally{Object.assign(Math,inexact)}
}
const goalsOf=(view,id)=>{const out={};decide(view,RADIUS,CRUISE,id,STEP,out);return JSON.stringify([out.path,out.extra],(k,v)=>typeof v==='number'?Math.round(v*100)/100:v)}
test('the last bit of a sine never changes a goal, so a room stays together',()=>{
  let turns=0,aside=0
  for(const mode of ['hunt','survival','last'])for(const seed of [3,36,101]){
    const m=createMatch(1265,791,seed,mode,true,3,3,[1,2,3,4].map(i=>({role:'ai',team:i,color:i,level:7,temper:1+(i+seed)%5})),true)
    while(m.winner===null&&m.ticks<150/STEP){
      const p=m.players.find(p=>p.count&&m.ticks+1>=p.nextBot)
      if(p&&!m.objective){
        const view={...m,sites:m.sites.map(({x,y})=>({x,y})),queen:queenView(m),dna:null,objective:null}
        const plain=goalsOf(view,p.id)
        assert.equal(nudged(0,()=>goalsOf(view,p.id)),plain,mode+' '+seed+' at '+m.ticks)
        turns++;aside+=plain.includes('aside')
      }
      step(m)
    }
  }
  console.log(turns,'turns,',aside,'of them stepped aside')
  assert.ok(turns>1500&&aside>20)
})

// One shielded virus drives a swarm back. It stands exactly behind, so both
// places for the decoy lie equally far from it, on the left and on the right.
test('the last bit of a sine never moves the decoy to the other side',()=>{
  let decoys=0
  for(let i=0;i<40;i++){
    const m=createMatch(1280,720,1,'last',true,7,3,[1,2].map(t=>({role:'ai',team:t,color:t,level:7,temper:3})),true)
    const a=.13+i*.157,[mine,foe]=[0,1].map(t=>m.units.find(u=>u.team===t)),swarm=Array.from({length:120},()=>({...mine}))
    disc(swarm,{x:640,y:380})
    m.units=[...swarm,{...foe,x:640+90*Math.cos(a),y:380+90*Math.sin(a)}]
    m.players.forEach((p,k)=>{p.count=k?1:120;p.flags=[]})
    m.sites=[];m.boosts.item=null
    m.boosts.effects[1].immunity={kind:'immunity',owner:1,start:0,from:0,until:20/STEP}
    const plain=goalsOf(m,0),[path,extra]=JSON.parse(plain)
    if(path[0].type!=='retreat'||!extra.length)continue
    decoys++
    for(const way of [0,1,2])assert.equal(nudged(way,()=>goalsOf(m,0)),plain,'the shielded virus at '+a.toFixed(2))
  }
  assert.ok(decoys>10,decoys+' decoys')
})

// Survival counts calm time in half seconds, so a plan can lie exactly on the
// line below which nobody looks for an answer of the rival. The fourth review
// round found map 1064 of two Grandmasters, 42 seconds in: the same site was
// worth -2.64 in Chrome and 0 in Safari.
test('a plan exactly on the line is judged alike in every browser',()=>{
  const m=createMatch(1265,791,1064,'survival',true,3,3,[0,1].map(k=>({role:'ai',team:k+1,color:k+1,level:7,temper:1+(k*2+1064)%5})),true)
  while(m.ticks<2511)step(m)
  const view={...m,sites:m.sites.map(({x,y})=>({x,y})),queen:null,dna:null,objective:null}
  const worth=()=>{const out={};decide(view,RADIUS,CRUISE,0,STEP,out);return JSON.stringify(out.options.map(o=>[o.type,Math.round(1e3*(o.foresight??0))]))}
  const plain=worth(),line=[]
  for(let salt=1;salt<200;salt++)line.push(nudged(0,worth,salt))
  assert.deepEqual([...new Set(line)],[plain])
})
// A power other than a square is rounded differently by each engine.
test('the players decide without odd powers',()=>{
  for(const file of ['ai','mind','strategy','objectives'])for(const [i,row] of readFileSync('web/'+file+'.js','utf8').split('\n').entries())
    if(!row.trim().startsWith('//')&&!/HUNGER_HALF_LIFE/.test(row))assert.doesNotMatch(row,/\*\*(?!2(?![.\d]))|Math\.pow/,file+'.js:'+(i+1))
})
