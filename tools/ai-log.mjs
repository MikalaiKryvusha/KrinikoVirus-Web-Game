// Telemetry of the computer players. Runs whole matches without a browser and
// reports what the players saw, compared, expected and got.
//
//   node tools/ai-log.mjs --mode last --levels 7,4 --seeds 1-20
//   node tools/ai-log.mjs --mode domination --levels 7,7 --seeds 5 --log .work/match.jsonl
//   node tools/ai-log.mjs --mode last --levels 7,4 --seeds 5 --explain 20
//
// --log writes every decision as one JSON line. --explain prints the options
// weighed in the first decision after that second. See tools/README.md.
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {createMatch,step,STEP,RADIUS,teamScores} from '../web/match.js'
import {arts} from '../web/skills.js'

const {values:o}=parseArgs({options:{mode:{type:'string',default:'last'},levels:{type:'string',default:'7,4'},tempers:{type:'string',default:'3'},
  seeds:{type:'string',default:'1-10'},limit:{type:'string',default:'200'},minutes:{type:'string',default:'2'},boosts:{type:'string',default:'yes'},
  log:{type:'string'},explain:{type:'string'}}})
const levels=o.levels.split(',').map(Number),tempers=o.tempers.split(',').map(Number)
const [from,to=from]=o.seeds.split('-').map(Number)
const timed=!['last','domination','ctf'].includes(o.mode)
const round=(v,d=2)=>Number(v.toFixed(d))
const groups=new Map(),journal=[]
const group=level=>{
  if(!groups.has(level))groups.set(level,{level,seats:0,wins:0,turns:0,kinds:{},poles:0,samples:0,fed:0,wall:0,born:0,hunger:0,kills:0,
    changed:0,zigzag:0,overruled:0,errors:[],drift:[],leader:0,calls:0,time:0,worst:0,legs:0,practice:{}})
  return groups.get(level)
}
const margin=(p,m)=>Math.min(p.x,m.w-p.x,p.y,m.h-p.y)
let games=0,length=0,told=o.explain===undefined
for(let seed=from;seed<=to;seed++)for(let turn=0;turn<levels.length;turn++){
  // Every level plays every seat once per map.
  const seats=levels.map((_,i)=>levels[(i+turn)%levels.length])
  const m=createMatch(1280,760,seed,o.mode,true,3,3,seats.map((level,i)=>({role:'ai',team:i+1,color:i+1,level,temper:tempers[i%tempers.length]})),
    o.boosts==='yes',timed?Number(o.minutes):undefined)
  const pending=[],last=m.players.map(()=>null)
  let explained=o.explain===undefined
  while(m.winner===null&&m.ticks<Number(o.limit)/STEP){
    const t0=performance.now()
    step(m)
    const spent=performance.now()-t0
    for(const p of m.players){
      const plan=p.plan
      if(plan?.tick!==m.ticks)continue
      const g=group(p.level),chosen=plan.path[0]
      g.turns++;g.legs+=plan.path.length;g.time+=spent;
      for(const [art,[chances,uses]] of Object.entries(plan.practice)){const t=g.practice[art]??=[0,0];t[0]+=chances;t[1]+=uses}
     g.worst=Math.max(g.worst,spent)
      const kind=chosen?.type??'none'
      g.kinds[kind]=(g.kinds[kind]??0)+1
      // A new goal far from the old one, and a return to the goal before it
      // within ten seconds. The second one is wasted travel.
      const trail=last[p.id]??=[],far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)>1.5*RADIUS
      if(chosen&&(!trail.length||far(trail.at(-1),chosen))){
        if(trail.length)g.changed++
        const earlier=trail.at(-2)
        if(earlier&&!far(earlier,chosen)&&m.ticks-trail.at(-1).tick<10/STEP)g.zigzag++
        trail.push({tick:m.ticks,x:chosen.x,y:chosen.y})
      }else if(chosen)Object.assign(trail.at(-1),{x:chosen.x,y:chosen.y})
      const habit=plan.expect&&plan.options.reduce((a,b)=>b.habit>a.habit?b:a)
      if(habit&&Math.hypot(habit.point.x-chosen.x,habit.point.y-chosen.y)>1)g.overruled++
      if(plan.expect)pending.push({due:m.ticks+Math.round(plan.expect.seconds/STEP),level:p.level,id:p.id,count:plan.expect.count})
      const options=()=>plan.options.map(q=>({type:q.type,x:Math.round(q.point.x),y:Math.round(q.point.y),habit:round(q.habit??q.score),
        foresight:q.foresight===undefined?null:round(q.foresight),total:round(q.score)})).sort((a,b)=>b.total-a.total)
      if(o.log)journal.push({seed,turn,second:round(m.ticks*STEP,1),player:p.id,level:p.level,counts:m.players.map(q=>q.count),
        chosen:chosen&&{type:chosen.type,x:Math.round(chosen.x),y:Math.round(chosen.y)},then:plan.path.slice(1).map(q=>q.type),
        extra:plan.extra.length,expect:plan.expect&&{seconds:plan.expect.seconds,count:plan.expect.count.map(Math.round)},options:options()})
      if(!explained&&m.ticks*STEP>=Number(o.explain)&&plan.expect){
        explained=told=true
        console.log(`Map ${seed}, second ${round(m.ticks*STEP,1)}, level ${p.level} of colony ${p.id+1}. Sizes ${m.players.map(q=>q.count).join(' : ')}`)
        console.log(`Chose ${chosen.type}, then ${plan.path.slice(1).map(q=>q.type).join(', ')||'nothing'}. In ${plan.expect.seconds} s expects ${plan.expect.count.map(Math.round).join(' : ')}`)
        console.table(options())
      }
    }
    for(let i=pending.length-1;i>=0;i--)if(m.ticks>=pending[i].due){
      const [e]=pending.splice(i,1),g=group(e.level)
      const sum=(list,own)=>list.reduce((n,v,j)=>n+((j===e.id)===own?v:0),0),real=m.players.map(p=>p.count)
      const guess=Math.log((sum(e.count,true)+6)/(sum(e.count,false)+6)),fact=Math.log((sum(real,true)+6)/(sum(real,false)+6))
      g.errors.push(Math.abs(guess-fact));g.drift.push(guess-fact)
      if(Math.abs(fact)>.15){g.calls++;if(guess*fact>0)g.leader++}
    }
    if(m.ticks%30===0){
      const on=m.players.map(()=>0),x=m.players.map(()=>0),y=m.players.map(()=>0)
      for(const u of m.units){x[u.team]+=u.x;y[u.team]+=u.y;if(m.sites.some(s=>(s.x-u.x)**2+(s.y-u.y)**2<RADIUS**2))on[u.team]++}
      for(const p of m.players)if(p.count){
        const g=group(p.level)
        g.samples++;g.fed+=on[p.id]/p.count;g.poles+=p.flags.length
        if(margin({x:x[p.id]/p.count,y:y[p.id]/p.count},m)<RADIUS)g.wall++
      }
    }
  }
  games++;length+=m.ticks*STEP
  let winner=m.winner
  if(winner===null){
    const value=m.mode==='last'?m.players.map(p=>p.count):m.players.map(p=>teamScores(m).get(p.team)),best=Math.max(...value)
    winner=value.filter(v=>v===best).length>1?-1:value.indexOf(best)+1
  }
  for(const p of m.players){
    const g=group(p.level)
    g.seats++;g.wins+=winner===-1?1/m.players.length:winner===p.team?1:0
    g.born+=p.born;g.kills+=p.kills
  }
}
if(!told)console.log('No decision with a choice came after second '+o.explain)
console.log(`${o.mode}, maps ${from}-${to}, ${games} matches, ${round(length/games,0)} s on average`)
console.table(Object.fromEntries([...groups.values()].sort((a,b)=>b.level-a.level).map(g=>{
  const mean=list=>list.reduce((a,b)=>a+b,0)/Math.max(1,list.length)
  return ['level '+g.level,{
    'wins %':round(100*g.wins/g.seats,0),'on a site %':round(100*g.fed/g.samples,0),'at a wall %':round(100*g.wall/g.samples,0),
    'flags':round(g.poles/g.samples),'legs of a route':round(g.legs/g.turns),'born':round(g.born/g.seats,0),'kills':round(g.kills/g.seats,0),
    'new goals a minute':round(g.changed/(g.samples/120),1),'zigzags a minute':round(g.zigzag/(g.samples/120),1),'foresight overrules %':round(100*g.overruled/g.turns,0),
    'foretells the leader %':g.calls?round(100*g.leader/g.calls,0):null,'error x':g.errors.length?round(Math.exp(mean(g.errors))):null,
    'bias x':g.drift.length?round(Math.exp(mean(g.drift))):null,'ms per turn':round(g.time/g.turns),'worst ms':round(g.worst,1)}]
})))
console.table(Object.fromEntries([...groups.values()].sort((a,b)=>b.level-a.level).map(g=>['level '+g.level,
  Object.fromEntries(['site','item','attack','retreat','point','flag','dna','escort','stage','hold'].map(k=>[k,round(100*(g.kinds[k]??0)/g.turns,0)]))])))
// Uses of a technique in percent of the moments that called for it.
console.table(Object.fromEntries([...groups.values()].sort((a,b)=>b.level-a.level).map(g=>['level '+g.level,
  Object.fromEntries(Object.keys(arts).filter(k=>[...groups.values()].some(q=>q.practice[k])).map(k=>[k,g.practice[k]?`${round(100*g.practice[k][1]/g.practice[k][0],0)}% of ${g.practice[k][0]}`:'']))])))
if(o.log){writeFileSync(o.log,journal.map(line=>JSON.stringify(line)).join('\n')+'\n');console.log(journal.length,'decisions written to',o.log)}
