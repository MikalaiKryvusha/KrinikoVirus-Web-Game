import { PICKUP_RADIUS, WAVE_RADIUS, RUSH_FACTOR, BOOST_SECONDS } from './boostrules.js'
import { readiness, observations, routePlan } from './strategy.js'
import { ZONE_RADIUS } from './objectives.js'

// One decision per colony. Intelligence changes reaction and travel estimates.
export const skill = [
  { ticks: 720, foresight: 0 },
  { ticks: 480, foresight: .12 },
  { ticks: 300, foresight: .29 },
  { ticks: 195, foresight: .48 },
  { ticks: 128, foresight: .66 },
  { ticks: 87, foresight: .84 },
  { ticks: 55, foresight: 1 }
]
export const appetite = [-.67,-.32,0,.32,.67]

// Compare the payoff at the destination with staying on the current
// objective. Temperament changes the cost of a contested route.
function pickupValue(kind,mode,risk,hunger,nearby,exposed,hasSite){
  const surplus=mode==='survival'
  switch(kind){
    case 'rush':return 1.15+.3*risk
    case 'reserve':return (surplus?1.55:.96+.24*hunger)-.52*risk
    case 'wave':return nearby?1.27-.47*risk:0
    case 'biobomb':return exposed?1.45+.4*risk:nearby?.8:0
    case 'immunity':return 1.65+.24*risk
    case 'berserk':return (mode==='ctf'?1.32:.93)+.68*risk
    case 'fertility':return surplus?0:hasSite?1.4-.36*risk:.36
    case 'budding':return surplus?0:1.28+.28*hunger-.35*risk
    case 'phobia':return (surplus?1.55:1.2)-.58*risk
  }
}

export function decide(m, radius, cruise, id=1, secondsPerTick=1/60, trace) {
  const self=m.players[id]
  if(!self?.count)return
  const { foresight }=skill[self.level-1]
  const risk=appetite[self.temper-1]
  const hunger=m.mode==='survival' ? Math.max(-.6,1-self.count/10) : 1-self.count/m.capacity
  let x=0,y=0
  for(const u of m.units) if(u.team===id){x+=u.x;y+=u.y}
  x/=self.count; y/=self.count
  const distance=p=>Math.hypot(p.x-x,p.y-y)
  const enemy=u=>m.players[u.team].team!==self.team
  const intent={last:.25,time:.05,domination:-.15,ctf:-.25,growth:-.5,survival:-1.3,
    hunt:m.queen?.player===id ? .55 : 0}[m.mode]
  const pressure=count=>1.8*(self.count-count)/(self.count+count)+risk*1.25+(1-hunger)*.9+intent
  const active=m.boosts?.effects
  // Everyone sees the same timers. Early levels give them less weight.
  const awareness=.15+.85*foresight
  const left=(team,kind)=>Math.max(0,((active?.[team]?.[kind]?.until??0)-m.ticks)*secondsPerTick)
  const at=(team,kind,travel)=>left(team,kind)>travel
  const eta=d=>{
    const normal=Math.max(0,d)/cruise
    return normal-Math.min(left(id,'rush'),normal/RUSH_FACTOR)*(RUSH_FACTOR-1)*awareness
  }
  const remaining=m.limitSeconds?m.limitSeconds-m.ticks*secondsPerTick:Infinity
  // Growth sites reveal positions only. Break ties spatially so even the
  // order in which the markers appeared cannot influence the decision.
  const sites=m.sites.slice().sort((a,b)=>a.x-b.x||a.y-b.y)
  function edge(other,travel){
    if(!active)return 0
    const shield=at(id,'immunity',travel)
    const protectedEnemy=at(other,'immunity',travel)
    const threat=protectedEnemy?3.7-risk:0
    const advantage=shield?1.55+1.1*risk:at(id,'berserk',travel)?.34+.23*risk:0
    const resistance=at(other,'berserk',travel)?.38-.27*risk:0
    const separation=at(other,'phobia',travel)?.9-.44*risk:0
    const reinforcements=at(other,'budding',travel)?.23-.16*risk:0
    return awareness*(advantage-threat-resistance-separation-reinforcements)
  }
  const origin={x,y},level=self.level
  const rivals=observations(m,id,origin,self.plan,secondsPerTick,cruise)
  const growthDue=readiness(m.sightings?.sites,m.ticks,level)
  const itemDue=active&&!m.boosts.item?readiness(m.sightings?.items,m.ticks,level):0
  const options=[]
  function consider(p,value,type='hold',details={}){
    const keep=self.flags.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<25)
    const inertia=level===1?.4:level===2?.24:.12
    const score=value-distance(p)*.00065+(keep?inertia:0)
    options.push({point:p,type,value,score,eta:eta(distance(p)-radius),danger:0,deadline:Infinity,...details})
  }
  // Estimate rivals arriving near an unoccupied site or a loose item.
  function predicted(p){
    return rivals.filter(r=>Math.hypot(r.aim.x-p.x,r.aim.y-p.y)<radius &&
      Math.hypot(r.x-p.x,r.y-p.y)>=radius)
  }
  // Score one reachable target per opposing colony, ignoring allies.
  const closest=[], reach=[]
  for(const u of m.units)if(enemy(u)){
    const d=(u.x-x)**2+(u.y-y)**2
    if(d<(reach[u.team]??Infinity)){closest[u.team]=u;reach[u.team]=d}
  }
  // When there is no safe target, a cautious colony may wait or fall
  // back instead of always rushing the only enemy on the board.
  if(m.mode==='survival' && self.count>=10)consider({x,y},.85)
  else if(risk<0 || remaining<30)consider({x,y},.08)
  if(!sites.length && !m.boosts?.item && Math.max(growthDue,itemDue)>.25 && m.mode!=='survival'){
    const centre={x:m.w/2,y:m.h/2}
    consider(centre,Math.max(growthDue,itemDue)*(.86-.48*risk),'stage')
  }
  for(const u of closest)if(u){
    const d=distance(u)
    const travel=eta(d-radius)
    const danger=at(u.team,'immunity',travel)
    const attack=pressure(m.players[u.team].count)+edge(u.team,travel)
    if(danger && foresight>=.75)consider({x,y},.1)
    const rival=rivals.find(r=>r.id===u.team)
    const aim=rival?.aim
    const shifting=aim&&Math.hypot(aim.x-rival.x,aim.y-rival.y)>15
    const intercept=shifting && level>=3 && d>radius*1.5
      ? {x:u.x+(aim.x-u.x)*foresight,y:u.y+(aim.y-u.y)*foresight,team:u.team}:u
    consider(intercept,attack,'attack',{danger:left(u.team,'immunity')})
    if(d>0 && d<radius*(2-risk) && (attack<0 || (danger&&foresight>=.75))){
      const retreat=radius*(1-risk)/d
      consider({x:Math.min(m.w,Math.max(0,x+(x-u.x)*retreat)),
        y:Math.min(m.h,Math.max(0,y+(y-u.y)*retreat))},.45-attack*.45,'retreat')
    }
  }
  // Area effects need an enemy near the pickup, which may be on the
  // far side of the nearest swarm.
  const item=m.boosts?.item
  if(item){
    const travel=eta(distance(item)-PICKUP_RADIUS)
    const budget=Math.min(remaining,(item.until-m.ticks)*secondsPerTick)
    // Poor planners underestimate the trip. The best reserve a margin
    // for the turn and spread of the swarm before committing.
    if(travel*(.7+.55*foresight)<budget){
      let nearby=0,exposed=0
      for(const u of m.units)if(enemy(u)&&(u.x-item.x)**2+(u.y-item.y)**2<WAVE_RADIUS**2){
        nearby++
        if(!at(u.team,'immunity',travel))exposed++
      }
      const hasSite=sites.some(s=>{
        const onward=eta(Math.hypot(s.x-item.x,s.y-item.y)-radius)
        return onward<BOOST_SECONDS && travel+onward<remaining
      })
      const payoff=pickupValue(item.kind,m.mode,risk,hunger,nearby,exposed,hasSite)
      const stacked=left(id,item.kind)>travel
      const wasted=stacked&&left(id,item.kind)>=remaining
      // A long detour can cost a producing site. Experienced farmers
      // value that lost growth most. A shielded rival can block the route.
      const leaving=sites.some(s=>distance(s)<=radius && Math.hypot(s.x-item.x,s.y-item.y)>radius)
      const lostGrowth=leaving && m.mode!=='survival'
        ? foresight*Math.min(1,travel/10)*((m.mode==='growth'||m.mode==='time'?.55:.32)-risk*.18) : 0
      const danger=nearby>exposed && !at(id,'immunity',travel) ? foresight*(1-risk*.4) : 0
      const value=1.05+awareness*(payoff-1.05+(nearby?risk*.26:0)-(stacked?.24:0))-lostGrowth-danger
      const race=predicted(item).some(r=>Math.hypot(r.x-item.x,r.y-item.y)<distance(item))
      if((payoff>0||foresight<.5) && (!wasted||foresight<.75))
        consider(item,value-(race?foresight*(.52-.38*risk):0),'item',
          {eta:travel,deadline:budget,contested:nearby>0||race})
    }
  }
  for(const site of sites){
    const travel=eta(distance(site)-radius)
    let opponents=0,enemySize=0,seen=0,opposition=0,residents=0,danger=0
    for(const u of m.units)if((u.x-site.x)**2+(u.y-site.y)**2<radius**2){
      if(u.team===id)residents++
      if(!enemy(u))continue
      opponents++
      danger=Math.max(danger,left(u.team,'immunity'))
      if(!(seen & (1<<u.team))){
        enemySize+=m.players[u.team].count
        opposition=Math.min(opposition,edge(u.team,travel))
        if(at(u.team,'fertility',travel))opposition+=risk*awareness*.4
      }
      seen|=1<<u.team
    }
    const afterTravel=remaining-travel
    const useful=1-foresight*(1-Math.max(0,Math.min(1,afterTravel/7)))
    const growth=(.16+hunger)*useful
    const contest=Math.min(1,opponents/Math.max(1,enemySize*.2))
    // Long trips expose the colony to hunger before the first birth.
    const cost=foresight*Math.max(0,travel-left(id,'reserve'))*.022
    const farm=at(id,'fertility',travel)&&m.mode!=='survival'?.68-.35*risk:0
    const defend=at(id,'phobia',travel)?.56-.4*risk:0
    const shelter=at(id,'immunity',travel)?Math.max(0,-risk):0
    const incoming=predicted(site).length?foresight*(.42*risk-.17):0
    const flexibility=(itemDue+growthDue)*foresight*Math.min(1,travel/18)*.12
    const value=growth-cost+awareness*(farm+defend+shelter)+contest*(pressure(enemySize)-.44+opposition)
    consider(site,value+incoming-flexibility,'site',{residents,danger})
  }
  const objective=m.objective
  if(m.queen){
    const q=m.queen
    if(q.team!==self.team){
      const danger=left(q.player,'immunity')
      const rebuild=self.count<45&&sites.length
      consider(q,1.65+risk*.32-(rebuild?.9:0)-(danger>eta(distance(q))?foresight:0),'attack',{danger})
    }else if(q.player!==id){
      consider(q,1.3,'escort')
    }
  }
  if(objective?.points){
    // Let allies take different routes. A point stays captured when vacated.
    const allies=m.players.filter(p=>p.team===self.team && p.count)
    for(const point of objective.points){
      const travel=eta(distance(point)-ZONE_RADIUS)
      const owned=point.team===self.team
      const reserved=allies.some(p=>p!==self&&p.flags.some(f=>Math.hypot(f.x-point.x,f.y-point.y)<28))
      const incoming=rivals.some(r=>Math.hypot(r.aim.x-point.x,r.aim.y-point.y)<radius)
      const urgency=!owned && point.team!==null && objective.scores[point.team]>=objective.target-15
      const value=owned?(incoming?1.35:.52):1.57+risk*.24+(urgency?.6:0)
      const rebuild=self.count<60&&sites.length&&!urgency?.95:0
      consider(point,value-rebuild-(reserved?.65:0),'point',{eta:travel})
    }
  }
  if(objective?.flag){
    const f=objective.flag,ours=f.team===self.team
    if(!ours){
      const threat=f.player===null?0:left(f.player,'immunity')
      const rebuild=self.count<65 && sites.length && (!f.team||objective.scores[f.team]<objective.target-15)
      const value=1.7+risk*.2+(f.team?objective.scores[f.team]/objective.target:0)
      consider(f,value-(rebuild?1:0)-(threat>eta(distance(f))?foresight:0),'flag')
    }else if(f.player!==id){
      consider(f,1.3+.25*risk,'escort')
    }else{
      // Protect the carrier with the swarm. Prefer a reachable food source.
      for(const option of options)if(option.type==='site')option.score+=.82
      consider(f,1.16,'escort')
    }
  }
  const route=routePlan(options,{origin,level,risk,remaining,radius,cruise,left:kind=>left(id,kind),mode:m.mode,count:self.count})
  if(trace)Object.assign(trace,{tick:m.ticks,rivals,growthDue,itemDue,
    path:route.path.map(({type,point})=>({type,x:point.x,y:point.y})),
    secondary:route.secondary?{x:route.secondary.x,y:route.secondary.y}:null})
  return route.path[0]?.point
}
