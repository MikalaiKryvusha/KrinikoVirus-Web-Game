import { BOOST_SECONDS, PICKUP_RADIUS, RUSH_FACTOR } from './boostrules.js'

// Keep a short record of public events, with no identity, expiry or seed.
// A long wait raises readiness to reposition, never predicts a location.
export function rememberArrival(times,tick){
  times.push(tick)
  if(times.length>6)times.shift()
}

export function readiness(times,tick,level){
  if(level<3 || !times || times.length<2)return 0
  const last=times.at(-1)
  const intervals=Math.min(times.length-1,level-2)
  const typical=(last-times.at(-1-intervals))/intervals
  if(typical<=0)return 0
  return Math.min(1,(tick-last)/typical)*(level-2)/5
}

const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

// Estimate where the opposing colony is going from its last two visible
// centres and its nearest flag. Do not query another bot's plan.
export function observations(m,id,origin,previous,secondsPerTick,cruise){
  const level=m.players[id].level
  if(level<2)return []
  const centres=m.players.map(()=>({x:0,y:0}))
  for(const u of m.units){
    const c=centres[u.team]
    c.x+=u.x;c.y+=u.y
  }
  const elapsed=(m.ticks-previous?.tick)*secondsPerTick
  return m.players.flatMap((p,index)=>{
    if(!p.count||p.team===m.players[id].team)return []
    const x=centres[index].x/p.count,y=centres[index].y/p.count
    const centre={x,y}
    const old=previous?.rivals.find(r=>r.id===index)
    let intent,dist=Infinity
    for(const f of p.flags)if(gap(f,centre)<dist){intent=f;dist=gap(f,centre)}
    const seconds=Math.min([0,.5,1.5,2.5,4,6,8][level-1],gap(centre,origin)/cruise)
    const speed=cruise*(m.boosts?.effects[index].rush?RUSH_FACTOR:1)
    const lead=intent?Math.min(1,seconds*speed/Math.max(1,dist)):0
    const motion=old && elapsed>0 ? Math.min(seconds/elapsed,seconds*speed/Math.max(1,gap(centre,old))) : 0
    function project(axis,limit){
      const trend=motion*(centre[axis]-(old?.[axis]??centre[axis]))
      const aim=intent?lead*(intent[axis]-centre[axis]):0
      const delta=intent&&motion?.65*aim+.35*trend:aim+trend
      return Math.max(0,Math.min(limit,centre[axis]+delta))
    }
    return [{id:index,x,y,aim:{x:project('x',m.w),y:project('y',m.h)}}]
  })
}

// Evaluate short sequences of distinct destinations. Only the first move
// is committed. A fresh observation can invalidate any later leg.
export function routePlan(options,{origin,level,risk,remaining,radius,cruise,left,mode,count}){
  const depth=[1,1,1,2,2,3,3][level-1]
  const discount=[0,0,0,.09,.19,.3,.43][level-1]
  function visit(from,at,path,held){
    let best={value:0,path}
    for(const next of options){
      // A contested pickup cannot be safely banked for a later leg.
      if(path.includes(next)||next.contested||next.type==='retreat'||next.type==='hold')continue
      const distance=Math.max(0,gap(from,next.point)-(next.type==='item'?PICKUP_RADIUS:radius))
      const speedTime=Math.max(left('rush'),held?.rush??0)-at
      const fast=Math.min(Math.max(0,speedTime),distance/(cruise*RUSH_FACTOR))
      const time=at+fast+Math.max(0,distance/cruise-fast*RUSH_FACTOR)
      if(time>=remaining||time>=next.deadline)continue
      const shield=Math.max(left('immunity'),held?.immunity??0)>time
      if(next.danger>time && !shield)continue
      let extra=0
      if(next.type==='attack'){
        if(shield)extra+=.84+.4*risk
        if(held?.berserk>time)extra+=.22
      }
      if(next.type==='site' && held?.fertility>time)extra+=.65
      const stay=next.type==='site'?3:1
      const value=next.value+extra-(time-at)*.045
      const route=[...path,next]
      const future=route.length<depth?visit(next.point,time+stay,route,collect(held,next,time)):{value:0,path:route}
      const total=discount*(value+future.value)
      if(total>best.value)best={value:total,path:future.path}
    }
    return best
  }
  function collect(held,choice,time){
    if(choice.type!=='item')return held
    const kind=choice.point.kind
    return {...held,[kind]:Math.max(time,left(kind))+BOOST_SECONDS}
  }
  let best
  for(const first of options){
    const path=[first]
    const future=depth>1 && first.type!=='retreat' && first.type!=='hold'
      ? visit(first.point,first.eta+(first.type==='site'?3:1),path,collect(null,first,first.eta))
      : {value:0,path}
    const merit=first.score+future.value
    if(!best||merit>best.merit)best={merit,path:future.path}
  }
  if(!best)return {path:[]}
  const first=best.path[0]
  // Hold a real population at home while a nearby stream can reach a
  // second objective. The physics determines how many viruses follow.
  const minimum=[Infinity,Infinity,Infinity,440,300,210,140][level-1]
  if(mode!=='survival' && count>=minimum && !['hold','retreat'].includes(first.type)){
    const home=options.find(o=>o.type==='site' && o.residents>=minimum/3 && o.danger<=0)
    if(home){
      const side=first!==home?home:options.filter(o=>o!==home && o.type!=='retreat' && o.type!=='hold' &&
        o.score>.5-risk*.22 && o.danger<=o.eta && o.eta<remaining && gap(home.point,o.point)<radius*(level-1.6))
        .sort((a,b)=>b.score-a.score)[0]
      if(side && gap(side.point,first.point)>radius && gap(side.point,first.point)<radius*(level-1.6))
        best.secondary=side.point
    }
  }
  return best
}
