// Search real matches of computer players for the moments of plan 23. Every
// change of the rules or of the players moves them, so run this again before
// filming.
//   node design/trailer/moments.mjs [first map] [last map]
// It prints the best four of each kind and writes the first into moments.json.
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {writeFileSync} from 'node:fs'
import {createMatch,step} from '../../web/match.js'
import {FIELD,BOOSTS,HITS,shot,shots,litAt,roster} from './cut.mjs'
const [W,H]=FIELD,END=shot('boosts').to
const near=(units,p,r)=>units.reduce((n,u)=>n+((u.x-p.x)**2+(u.y-p.y)**2<r*r),0)
const box=list=>{const x=list.map(p=>p.x),y=list.map(p=>p.y),l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y);return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t}}
// Play a match and keep what `watch` needs of every tick.
function play(seed,mode,players,limit,watch){
  const m=createMatch(W,H,seed,mode,true,3,3,roster(players),true)
  while(m.winner===null&&m.ticks<limit){step(m);watch(m)}
  return m
}
function blasts(seed,out){
  let last=null
  const pending=[],lit=new Set(),tiles=[]
  const m=play(seed,'last',4,6500,m=>{
    const b=m.boosts.blasts.at(-1)
    if(b&&b!==last){
      last=b
      const foes=m.units.filter(u=>u.team!==b.owner)
      pending.push({kind:b.kind==='biobomb'?'bomb':'push',seed,tick:b.from,x:Math.round(b.x),y:Math.round(b.y),owner:b.owner,
        dead:b.victims.length,near:near(foes,b,200),wide:near(foes,b,330),mine:near(m.units,b,200)-near(foes,b,200),
        left:foes.filter(u=>u.x<b.x&&b.x-u.x<250).length,right:foes.filter(u=>u.x>b.x&&u.x-b.x<250).length})
    }
    for(const [owner,effects] of m.boosts.effects.entries())for(const kind of BOOSTS){
      const e=effects[kind],key=e&&owner+kind+e.start
      if(!e||lit.has(key))continue
      lit.add(key)
      tiles.push({kind,seed,tick:e.start,owner,path:[]})
    }
    for(const t of tiles){
      const age=m.ticks-t.tick,want=END-litAt(BOOSTS.indexOf(t.kind))
      if(t.done||age%30||age>want)continue
      const own=m.units.filter(u=>u.team===t.owner)
      if(!own.length||!m.boosts.effects[t.owner][t.kind]){t.done=true;continue}
      // The middle of the colony is where most of it stands.
      const at=[own.map(u=>u.x),own.map(u=>u.y)].map(v=>v.sort((a,b)=>a-b)[v.length>>1])
      const p={x:at[0],y:at[1]}
      t.path.push({...p,crowd:near(own,p,58),foes:near(m.units,p,75)-near(own,p,75),
        poles:near(m.players.flatMap(q=>q.flags),p,62)+near(m.sites,p,62)})
      if(age>=want-29){t.done=true;t.whole=true}
    }
  })
  for(const q of pending){
    const s=shot(q.kind),before=HITS[q.kind]-s.from,after=s.to-HITS[q.kind]
    if(q.tick-before<60||q.tick+after>m.ticks||q.x<215||q.x>W-215||q.y<250||q.y>H-250)continue
    out.push({...q,score:q.kind==='bomb'?q.dead*3+Math.min(150,q.near)+.5*Math.min(120,q.left,q.right):Math.min(220,q.near)+.4*Math.min(200,q.wide)+Math.min(80,q.left,q.right)-1.2*q.mine})
  }
  for(const {path,done,whole,...t} of tiles)if(whole){
    const least=Math.min(...path.map(p=>p.crowd)),b=box(path)
    if(least<14||b.x<90||b.x>W-90||b.y<70||b.y>H-60)continue
    // Biophobia needs somebody to drive away, the shield somebody to hold off.
    const foes=Math.max(...path.map(p=>p.foes))
    out.push({...t,x:Math.round(b.x),y:Math.round(b.y),crowd:least,foes,poles:path.reduce((n,p)=>n+p.poles,0)/path.length,
      // Single viruses must be seen, so neither a crumb nor a solid carpet.
      score:60-1.3*Math.abs(least-30)-.35*(b.w+b.h)-9*path.reduce((n,p)=>n+p.poles,0)/path.length+(['phobia','immunity','berserk'].includes(t.kind)?Math.min(20,foes):0)})
  }
}
function flag(seed,out){
  const s=shot('ctf'),before=HITS.ctf-s.from,after=s.to-HITS.ctf,trail=[]
  let was=null,free=0
  const found=[]
  const m=play(seed,'ctf',2,2600,m=>{
    const o=m.objective,team=o.carrier?o.flag.team:null
    trail[m.ticks]={x:o.flag.x,y:o.flag.y,team,crowd:[0,1].map(t=>near(m.units.filter(u=>u.team===t),o.flag,150))}
    // The flag has to stand free for a while before somebody takes it.
    if(team!=null&&was==null&&free>70)found.push({tick:m.ticks,team})
    free=team==null?free+1:0
    was=team
  })
  for(const {tick,team} of found){
    if(tick-before<60||tick+after>m.ticks)continue
    const run=trail.slice(tick,tick+after)
    if(run.some(p=>p.team!==team))continue
    const b=box(trail.slice(tick-40,tick+after))
    if(b.w>420||b.h>330)continue
    const both=Math.min(...trail[tick+60].crowd),all=trail[tick+60].crowd[0]+trail[tick+60].crowd[1]
    out.push({kind:'ctf',seed,tick,team,both,score:1.5*Math.min(50,both)+.3*Math.min(150,all)+.12*(b.w+b.h)})
  }
}
function hunt(seed,out){
  const s=shot('hunt'),before=HITS.hunt-s.from,after=s.to-HITS.hunt,trail=[],found=[]
  let was=null
  const m=play(seed,'hunt',2,3200,m=>{
    const q=m.hunt.queen
    trail[m.ticks]=q&&{x:q.x,y:q.y,team:q.team,crowd:[0,1].map(t=>near(m.units.filter(u=>u.team===t),q,150))}
    if(q&&was!=null&&q.team!==was)found.push(m.ticks)
    was=q?.team??null
  })
  for(const tick of found){
    if(tick-before<60||tick+after>m.ticks)continue
    const run=trail.slice(tick-before,tick+after)
    if(run.some((q,i)=>!q||q.team!==(i<before?trail[tick-1].team:trail[tick].team)))continue
    const b=box(run)
    if(b.w>260||b.h>300)continue
    out.push({kind:'hunt',seed,tick,from:trail[tick-1].team,to:trail[tick].team,x:Math.round(b.x),y:Math.round(b.y),score:Math.min(...trail[tick-60].crowd)*1.5-.2*(b.w+b.h)})
  }
}
function zone(seed,out){
  const s=shot('zone'),before=HITS.zone-s.from,after=shot('mind').to-HITS.zone,trail=[],found=[]
  const was=[null,null]
  const m=play(seed,'domination',4,3200,m=>{
    const points=m.objective.points
    trail[m.ticks]={points:points.map(p=>({team:p.team,claimant:p.claimant,claim:p.claim,contested:p.contested})),poles:m.players[0].flags.length,
      crowd:points.map(p=>near(m.units,p,130)),size:m.players.map(p=>p.count)}
    points.forEach((p,i)=>{if(p.team&&p.team!==was[i])found.push({tick:m.ticks,i,team:p.team});was[i]=p.team})
  })
  for(const {tick,i,team} of found){
    if(tick-before<60||tick+after>m.ticks)continue
    const run=trail.slice(tick,tick+after),poles=run.filter(t=>t.poles>1).length/run.length
    if(run.some(t=>!t.size[0]))continue
    const fight=trail.slice(tick-before,tick).filter(t=>t.points[i].contested).length/before
    out.push({kind:'zone',seed,tick,point:i,team,poles:Math.round(100*poles),fight:Math.round(100*fight),score:60*poles+(team===1?30:0)+.5*Math.min(80,trail[tick].crowd[i])+(fight>.04&&fight<.4?70:0)})
  }
}
// A large battle for the screens of the devices.
function lively(seed,out){
  const length=shot('devices').to-shot('online').from,trail=[]
  const m=play(seed,'ctf',4,4200,m=>{trail[m.ticks]={all:m.units.length,least:Math.min(...m.players.map(p=>p.count))}})
  let best=null
  for(let tick=600;tick+length<m.ticks;tick+=60){
    const q=trail[tick+length],score=Math.min(1400,q.all)+4*Math.min(80,q.least)
    if(q.least>15&&(!best||score>best.score))best={kind:'online',mode:'ctf',seed,tick,score,all:q.all}
  }
  if(best)out.push(best)
}
// Survival in its window of the collage. A small colony has to stay in it for
// the whole shot, with a growth site or a rival beside it.
const PANE={scale:2.4,w:468,h:432}
function small(seed,out){
  const s=shot('modes'),length=s.to-s.from,trail=[]
  const m=play(seed,'survival',4,3000,m=>{
    if(m.ticks%6===0)trail.push({tick:m.ticks,sites:m.sites.map(({x,y})=>({x,y})),teams:m.players.map(p=>m.units.filter(u=>u.team===p.id).map(({x,y})=>({x,y})))})
  })
  let best=null
  const steps=Math.floor(length/6),w=PANE.w/PANE.scale,h=PANE.h/PANE.scale
  for(let i=80;i+steps<trail.length;i+=10)for(let team=0;team<4;team++){
    const run=trail.slice(i,i+steps+1),sizes=run.map(t=>t.teams[team].length)
    if(Math.min(...sizes)<9||Math.max(...sizes)>20)continue
    const b=box(run.flatMap(t=>t.teams[team]))
    if(b.w>w-24||b.h>h-24)continue
    const inside=p=>Math.abs(p.x-b.x)<w/2-14&&Math.abs(p.y-b.y)<h/2-14
    const site=run.filter(t=>t.sites.some(inside)).length/run.length
    const foes=run.reduce((n,t)=>n+t.teams.reduce((k,list,o)=>k+(o===team?0:list.filter(inside).length),0),0)/run.length
    const score=Math.min(...sizes)+14*site+2*Math.min(6,foes)+4*(sizes.at(-1)>sizes[0])
    if(!best||score>best.score)best={kind:'survival',mode:'survival',players:4,seed,tick:trail[i].tick,x:Math.round(b.x),y:Math.round(b.y),scale:PANE.scale,score}
  }
  if(best&&best.tick+length<m.ticks)out.push(best)
}
if(!isMainThread)parentPort.on('message',seed=>{
  const out=[]
  for(const look of [blasts,flag,hunt,zone,small,lively])look(seed,out)
  parentPort.postMessage(out)
})
else if(process.argv[1]?.endsWith('moments.mjs')){
  const [from=1,to=160]=process.argv.slice(2).map(Number),seeds=Array.from({length:to-from+1},(_,i)=>from+i),all=[]
  await Promise.all(Array.from({length:Number(process.env.WORKERS??12)},()=>new Promise((done,fail)=>{
    const w=new Worker(new URL(import.meta.url)),next=()=>seeds.length?w.postMessage(seeds.shift()):(w.terminate(),done())
    w.on('message',list=>{all.push(...list);next()});w.on('error',fail);next()
  })))
  // These scenes need a lively battle and no event. Chosen by eye.
  const best={
    modes:[{mode:'last',players:2,seed:5,tick:1710,x:798,y:571,scale:1.7},{mode:'time',players:4,seed:11,tick:1120,x:367,y:427,scale:1.9},
      {mode:'growth',players:2,seed:8,tick:1540,x:600,y:414,scale:1.9}],
    fields:{mode:'growth',players:2,seed:8,tick:1500,x:600,y:414,scale:2.3}}
  for(const kind of ['bomb','push','ctf','hunt','zone','online',...BOOSTS]){
    const list=all.filter(q=>q.kind===kind).sort((a,b)=>b.score-a.score||a.seed-b.seed)
    best[kind]=list[0]
    console.log(kind,list.length)
    for(const q of list.slice(0,4))console.log('  ',JSON.stringify(q))
  }
  const calm=all.filter(q=>q.kind==='survival').sort((a,b)=>b.score-a.score||a.seed-b.seed)
  for(const q of calm.slice(0,4))console.log('  ',JSON.stringify(q))
  best.modes.push(calm[0])
  writeFileSync('design/trailer/moments.json',JSON.stringify(best,null,1)+'\n')
}
