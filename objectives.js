// Both races run on the simulation clock. A shared alliance has a single
// meter. The white flag follows a live object through unit array compaction.
export const TICKS_PER_SECOND=60
export const OBJECTIVE_TARGET=100
export const DECAY_SECONDS=5
export const ZONE_RADIUS=28
// A capture takes half a second alone in the zone. A battle switches on and
// off at different levels, so a stray contact never makes the zone flicker.
// Five seconds without its team turn a zone white again.
export const CLAIM_TICKS=TICKS_PER_SECOND/2
export const VACANT_TICKS=5*TICKS_PER_SECOND
const BATTLE_ON=18,BATTLE_OFF=6

export function createObjective(mode,players,w,h){
  if(mode!=='ctf' && mode!=='domination')return null
  const scores=Object.fromEntries(players.map(p=>[p.team,0]))
  const shared={scores,gains:{...scores},losses:{...scores},rates:{...scores}}
  if(mode==='ctf')return {
    ...shared,flag:{x:w/2,y:h/2,team:null,player:null},carrier:null
  }
  return {...shared,points:[.35,.65].map((x,i)=>({name:i?'B':'A',x:x*w,y:h/2,team:null,contested:false,
    claimant:null,claim:0,battle:0,vacant:0}))}
}

// Decide only after combat, hunger and any blast. An exact tie between
// opposing teams leaves ownership unchanged, independent of array order.
function touching(m,point,radius){
  let nearestUnit=null,best=Infinity,tied=false
  for(const u of m.units){
    if(!u.alive)continue
    const d=(point.x-u.x)**2+(point.y-u.y)**2
    if(d>radius*radius)continue
    if(d<best){nearestUnit=u;best=d;tied=false}
    else if(d===best && m.players[u.team].team!==m.players[nearestUnit.team].team)tied=true
  }
  return tied?null:nearestUnit
}

function carry(m,o){
  const flag=o.flag
  if(o.carrier){
    flag.x=o.carrier.x
    flag.y=o.carrier.y
    if(!o.carrier.alive){
      // A drop is visible for at least one tick. The killer cannot
      // automatically receive the flag, even if it survived contact.
      o.carrier=null
      flag.team=flag.player=null
    }
  }else{
    const u=touching(m,flag,16)
    if(u){
      o.carrier=u
      flag.x=u.x
      flag.y=u.y
      flag.player=u.team
      flag.team=m.players[u.team].team
    }
  }
}

function dominate(m,o){
  for(const point of o.points){
    // Two allied colonies still count as a single claimant. A battle
    // interrupts income only for the zone in which it takes place.
    let occupant=null,shared=false,guarded=false
    for(const u of m.units){
      if(!u.alive || (point.x-u.x)**2+(point.y-u.y)**2>ZONE_RADIUS**2)continue
      const team=m.players[u.team].team
      if(occupant!==null && occupant!==team)shared=true
      if(team===point.team)guarded=true
      occupant=team
    }
    point.battle=Math.max(0,Math.min(CLAIM_TICKS,point.battle+(shared?1:-1)))
    if(point.battle>=BATTLE_ON)point.contested=true
    else if(point.battle<=BATTLE_OFF)point.contested=false
    if(!shared && occupant!==null && occupant!==point.team){
      if(point.claimant!==occupant){point.claimant=occupant;point.claim=0}
      point.claim++
    }else point.claim=Math.max(0,point.claim-1)
    point.vacant=point.team===null||guarded?0:point.vacant+1
    if(point.contested)point.team=null
    else if(point.claim>=CLAIM_TICKS){
      point.team=point.claimant
      point.claim=point.vacant=0
    }else if(point.vacant>=VACANT_TICKS || point.team!==null && !m.players.some(p=>p.team===point.team && p.count)){
      point.team=null
      point.vacant=0
    }
  }
}

export function updateObjective(m){
  const o=m.objective
  // Pay for the interval just completed. Starting with the following
  // interval, only the new owner earns points for a captured location.
  for(const team in o.scores){
    if(o.rates[team]){
      o.gains[team]+=o.rates[team]
      if(o.gains[team]>=TICKS_PER_SECOND){
        o.scores[team]++
        o.gains[team]-=TICKS_PER_SECOND
      }
    }else if(o.scores[team]||o.gains[team]){
      o.losses[team]++
      if(o.losses[team]===DECAY_SECONDS*TICKS_PER_SECOND){
        o.scores[team]--
        o.losses[team]=0
      }else if(!o.scores[team] && o.losses[team]>=o.gains[team]*DECAY_SECONDS){
        // The last fraction of a point can drain too.
        o.gains[team]=o.losses[team]=0
      }
    }
    o.rates[team]=0
  }
  if(o.flag){
    carry(m,o)
    if(o.flag.team!==null)o.rates[o.flag.team]=1
  }else{
    dominate(m,o)
    for(const p of o.points)if(p.team!==null)o.rates[p.team]++
  }
  for(const team in o.scores)if(o.rates[team] && o.losses[team]){
    o.gains[team]=Math.max(0,o.gains[team]-Math.floor(o.losses[team]/DECAY_SECONDS))
    o.losses[team]=0
  }
}

// Only the visible state crosses into the planner and command API.
export function objectiveView(m){
  const o=m.objective
  if(!o)return null
  const info={scores:{...o.scores},rates:{...o.rates},target:OBJECTIVE_TARGET}
  if(o.flag)return {...info,flag:{...o.flag}}
  // The seconds left on an empty zone are as public as its colour.
  return {...info,points:o.points.map(({name,x,y,team,contested,vacant})=>({name,x,y,team,contested,
    idle:Math.round(vacant/TICKS_PER_SECOND*10)/10}))}
}
