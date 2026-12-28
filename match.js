import { decide, skill, appetite } from './ai.js'
export const STEP = 1 / 60
export const MAX_FLAGS = 10
export const CRUISE = 30
export const CAP = 720
export const modeSeconds={last:0,time:300,kills:120,growth:120,survival:120}
export const SMALL_LIMIT=20
export const INITIAL = 110
export const FIRST_SITE = 180
export const SITE_MIN_LIFE = 40
export const SITE_MAX_LIFE = 75
// Birth hazard per tick by active site count. A sparse field recovers sooner.
const spawnChance = [6,26,46,68].map(mean=>1-Math.exp(-STEP/mean))
export const RADIUS = 82
export const GROWTH_WAIT = 2
export const HALF_LIFE = 38
const CONTACT_DISTANCE = 12
const MELEE_RANGE = 44
const MELEE_SPEED = 75
const RUSH_FACTOR = 1.25
const PICKUP_RADIUS = 24
const PICKUP_LIFE = 18
export const WAVE_RADIUS = 120
const WAVE_PUSH = 60
const boostKinds = ['rush','reserve','wave','immunity','berserk','biobomb','fertility','budding','phobia']
const BOOST_SECONDS = 20
const PULSE_SECONDS = 1
const danger = 1 - 2 ** (-STEP / HALF_LIFE)
const birth = 1 - Math.exp(-0.095 * STEP)
const stimulatedBirth = birth * 1.25
// A 25% chance of at least one split over a full pickup for a surviving
// virus with room to grow. The draw is independent of growth sites.
const buddingChance = 1 - .75 ** (STEP / BOOST_SECONDS)
export const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
export const clamp = (v, min, max) => Math.max(min, Math.min(v, max))

export function randomSource(seed) {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

export function nearest(p, points) {
  let best, d = Infinity
  for (const q of points) {
    const next = dist2(p, q)
    if (next < d) { best = q; d = next }
  }
  return best
}

function placeSite(m) {
  const random=m.siteRandom
  let p
  for (let i = 0; i < 80; i++) {
    const margin = m.ticks === FIRST_SITE ? m.w*.36 : 95
    p = { x: margin + random() * (m.w - 2*margin), y: 95 + random() * (m.h - 190) }
    if (m.sites.every(q => dist2(p,q) > 280 ** 2)) break
  }
  m.sites.push({ ...p, life: SITE_MIN_LIFE + random() * (SITE_MAX_LIFE-SITE_MIN_LIFE) })
  m.spawned++
}

export function updateSites(m) {
  for (let i=m.sites.length-1;i>=0;i--) {
    if ((m.sites[i].life -= STEP) <= 0) m.sites.splice(i,1)
  }
  if(m.ticks<m.nextSite)return
  const probability=spawnChance[m.sites.length]??0
  if(m.ticks===FIRST_SITE || (probability>0 && m.siteRandom()<probability))placeSite(m)
}

function spawn(m, team, p, spread) {
  const a = m.random() * 2 * Math.PI
  const r = Math.sqrt(m.random()) * spread
  m.units.push({ team, x: clamp(p.x + Math.round(r * Math.cos(a)*1e6)/1e6, 8, m.w - 8),
    y: clamp(p.y + Math.round(r * Math.sin(a)*1e6)/1e6, 8, m.h - 8), vx: 0, vy: 0,
    phase: m.random() * 6.28, alive: true })
  m.players[team].count++
}

export const palette = ['#4fffe1','#ff507e','#6eb5ff','#ffae52','#da8bff','#acf077','#fff3dc','#fa81d7']
const positions={
  2:[[.21,.79],[.79,.21]],
  3:[[.18,.74],[.5,.18],[.82,.74]],
  4:[[.19,.76],[.81,.24],[.19,.24],[.81,.76]]
}

export function validRoster(entries) {
  if(!Array.isArray(entries)||entries.length<2||entries.length>4)return false
  const legal=(value,max)=>Number.isInteger(value) && value>=1 && value<=max
  return entries.every(p=>p && ['human','ai','manual','guest'].includes(p.role) &&
    legal(p.team,4) && legal(p.color,palette.length) && legal(p.level,5) && legal(p.temper,5)) &&
    new Set(entries.map(p=>p.color)).size===entries.length &&
    new Set(entries.map(p=>p.team)).size>=2 &&
    entries.filter(p=>p.role==='human'&&p.control).every((p,i,list)=>list.findIndex(q=>q.control===p.control)===i)
}

export function createMatch(w,h,seed=Date.now(),mode='last',bot=true,level=3,temper=3,roster=null,boosts=false) {
  if(!Object.hasOwn(modeSeconds,mode))throw new RangeError('Invalid rule')
  if(typeof boosts!=='boolean')throw new TypeError('Invalid boost setting')
  const entries=roster??[
    {role:'human',color:1,team:1,level:3,temper:3},
    {role:bot?'ai':'manual',color:2,team:2,level,temper}
  ]
  if(!validRoster(entries))throw new RangeError('Invalid colony setup')
  const players=entries.map((p,id)=>({
    ...p, control:p.role==='ai'?null:p.control, id, seat:p.seat??id, flags:[], count:0, born:0, kills:0, streak:0, longest:0, nextBot:skill[p.level-1].ticks
  }))
  const m={w,h,capacity:CAP,mode,players,human:players.findIndex(p=>p.role==='human'),
    random:randomSource(seed),units:[],sites:[],ticks:0,nextSite:FIRST_SITE,boosts:null,
    siteRandom:randomSource(Math.imul(seed,2654435761)),spawned:0,winner:null,effects:[],
    grid:new Int32Array((Math.ceil(w/16)+2)*(Math.ceil(h/16)+2)),
    chain:new Int32Array(CAP*players.length),
    melee:{distance2:new Float64Array(CAP*players.length),
      dx:new Float64Array(CAP*players.length),dy:new Float64Array(CAP*players.length)}}
  if(boosts){
    // Items never draw from the site or movement streams, including on retries.
    const random=randomSource(seed^0xb0057)
    m.melee.flee=new Uint8Array(CAP*players.length)
    m.boosts={random,fearRandom:randomSource(seed^0xfea70),item:null,effects:players.map(()=>({})),next:Math.round((6+4*random())/STEP),
      // Older command clients read one effect. Keep the latest live pickup.
      get active(){
        return this.effects.flatMap(Object.values).reduce((last,e)=>!last||last.from<e.from?e:last,null)
      }}
  }
  for(const p of players) {
    const [x,y]=positions[players.length][p.id]
    for(let i=0;i<(mode==='survival'?12:INITIAL);i++)spawn(m,p.id,{x:x*w,y:y*h},60)
  }
  return m
}

export function metric(m,p) {
  switch(m.mode){
    case 'kills':return p.kills
    case 'growth':return p.count
    case 'survival':return p.longest
    default:return score(p)
  }
}

export function teamScores(m) {
  const values=new Map()
  for(const p of m.players){
    const value=metric(m,p),prev=values.get(p.team)??0
    values.set(p.team,m.mode==='survival'?Math.max(prev,value):prev+value)
  }
  return values
}

export function outcome(m) {
  let team=null, contested=false
  for(const p of m.players) if(p.count>0) {
    if(team!==null && team!==p.team) contested=true
    team=p.team
  }
  if(contested && (!modeSeconds[m.mode]||m.ticks<modeSeconds[m.mode]/STEP))return null
  if(m.mode==='last')return team??-1
  let best=-1,extra=-1,result=-1
  for(const [id,value] of teamScores(m)){
    // Mutual kills can leave two opposing teams exactly level.
    const living=m.mode==='kills'?m.players.reduce((n,p)=>p.team===id?n+p.count:n,0):0
    if(value>best || (value===best && living>extra)){best=value;extra=living;result=id}
    else if(value===best && living===extra)result=-1
  }
  return result
}

// Assign the same random intervals to equal arrangements, even after moving a flag.
const spatialOrder=(a,b)=>a.x-b.x || a.y-b.y

export function flag(m, team, p, reach = 25) {
  const player = m.players[team]
  if (!player || !player.count || m.winner !== null || !(p.x >= 0 && p.y >= 0 && p.x <= m.w && p.y <= m.h)) return 'invalid'
  const { flags } = player
  const q = nearest(p, flags)
  if (q && dist2(p,q) <= reach ** 2) {
    flags.splice(flags.indexOf(q),1)
    return 'remove'
  }
  if (flags.length >= MAX_FLAGS) return 'limit'
  flags.push({x:p.x,y:p.y})
  flags.sort(spatialOrder)
  return 'add'
}

// The existing flag keeps its influence throughout a drag. A valid release
// changes one position atomically, even with all ten slots in use.
export function moveFlag(m,team,source,end) {
  const flags=m.players[team]?.flags
  if(m.winner!==null || !m.players[team]?.count || !flags?.includes(source) || !end ||
    !Number.isFinite(end.x) || !Number.isFinite(end.y) ||
    end.x<0 || end.y<0 || end.x>m.w || end.y>m.h ||
    flags.some(q=>q!==source && dist2(q,end)<=25**2))return false
  source.x=end.x
  source.y=end.y
  flags.sort(spatialOrder)
  return true
}

function botTurn(m,player) {
  const target=decide(m,RADIUS,CRUISE,player.id,STEP)
  if (target) {
    const old=player.flags[0]
    if(old)moveFlag(m,player.id,old,target)
    else flag(m,player.id,target)
  }
  player.nextBot=m.ticks+skill[player.level-1].ticks
}

export function score(p) { return p.kills + p.born }
export const duration = modeSeconds.time

function lose(m, u, collision) {
  u.alive = false
  m.players[u.team].count--
  if (!m.players[u.team].count){
    m.players[u.team].flags.length=0
    if(m.boosts)m.boosts.effects[u.team]={}
  }
  if (m.effects.length < 72) m.effects.push({ x:u.x, y:u.y, team:u.team, age:0, collision })
}

// Share the contact grid. A soft personal space lets a crowd spread around
// its flag. Each near pair moves apart equally, preserving the centre.
function spread(m) {
  const { grid, chain, units }=m
  grid.fill(-1)
  const stride=Math.ceil(m.w/16)+2
  for (let i=0;i<units.length;i++) {
    const u=units[i]
    const key=(1+Math.floor(u.y/16))*stride+1+Math.floor(u.x/16)
    for (let y=-1;y<=1;y++) for (let x=-1;x<=1;x++) {
      for (let j=grid[key+y*stride+x];j>=0;j=chain[j]) {
        const v=units[j]
        if (u.team!==v.team) continue
        const dx=u.x-v.x, dy=u.y-v.y, d2=dx*dx+dy*dy
        if (d2>=144 || !d2) continue
        const move=.47*(12/Math.sqrt(d2)-1)
        u.x+=dx*move; u.y+=dy*move
        v.x-=dx*move; v.y-=dy*move
      }
    }
    chain[i]=grid[key]
    grid[key]=i
  }
  for(const u of units) {
    u.x=clamp(u.x,8,m.w-8)
    u.y=clamp(u.y,8,m.h-8)
  }
}

// Only the front rank lunges. Find the nearest enemy using the same snapshot
// for both sides, then apply one bounded move per virus, even in a crowd.
// The coarser search fits inside the existing contact grid.
// [TESTED: 2026-12-28 · front and breakthrough, testcases/reports/2026-12-28_front.md]
function engage(m) {
  const {units,players,grid,chain}=m
  const {distance2,dx,dy,flee}=m.melee
  const effects=m.boosts?.effects
  const fear=effects?.some(e=>e.phobia)
  if(fear)flee.fill(0,0,units.length)
  // Contact takes priority. Otherwise flee the nearest frightening enemy
  // before considering an ordinary attack, regardless of iteration order.
  function consider(i,x,y,d2,threat){
    if(distance2[i]<=CONTACT_DISTANCE**2)return
    if(fear && d2>CONTACT_DISTANCE**2 && threat!==flee[i]){
      if(!threat)return
    }else if(d2>=distance2[i])return
    if(fear)flee[i]=threat
    distance2[i]=d2;dx[i]=x;dy[i]=y
  }
  const stride=Math.ceil(m.w/MELEE_RANGE)+2
  grid.fill(-1,0,stride*(Math.ceil(m.h/MELEE_RANGE)+2))
  distance2.fill(MELEE_RANGE**2,0,units.length)
  for(let i=0;i<units.length;i++){
    const u=units[i],side=players[u.team].team
    const key=(1+Math.floor(u.y/MELEE_RANGE))*stride+1+Math.floor(u.x/MELEE_RANGE)
    for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
      for(let j=grid[key+y*stride+x];j>=0;j=chain[j]){
        const v=units[j]
        if(players[v.team].team===side)continue
        const vx=v.x-u.x,vy=v.y-u.y,d2=vx*vx+vy*vy
        if(d2>=MELEE_RANGE**2)continue
        consider(i,vx,vy,d2,fear&&effects[v.team].phobia?1:0)
        consider(j,-vx,-vy,d2,fear&&effects[u.team].phobia?1:0)
      }
    }
    chain[i]=grid[key]
    grid[key]=i
  }
  for(let i=0;i<units.length;i++){
    if(distance2[i]>=MELEE_RANGE**2 || distance2[i]<=CONTACT_DISTANCE**2)continue
    const boost=m.boosts?.effects[units[i].team].rush?RUSH_FACTOR:1
    const scale=MELEE_SPEED*boost*STEP/Math.sqrt(distance2[i])
    if(fear&&flee[i]){
      const kick=1.1+m.boosts.fearRandom()*.35
      const jitter=m.boosts.fearRandom()-.5
      units[i].x-=scale*(kick*dx[i]+jitter*dy[i])
      units[i].y-=scale*(kick*dy[i]-jitter*dx[i])
      units[i].x=clamp(units[i].x,8,m.w-8)
      units[i].y=clamp(units[i].y,8,m.h-8)
    }else{
      units[i].x+=scale*dx[i]
      units[i].y+=scale*dy[i]
    }
  }
}

// The pickup tick distinguishes consecutive Berserk charges, including
// offspring. Replaying a match recreates the charge without a separate timer.
// [TESTED: 2026-12-28 · combat pickups, testcases/reports/2026-12-28_110.md]
function survivesContact(u,effects){
  if(effects?.immunity)return true
  const charge=effects?.berserk
  if(!charge || u.spentAt===charge.start)return false
  u.spentAt=charge.start
  return true
}

// Each actual loss gives one kill to the opposing colony. A shielded
// attacker can clear several neighbours, regardless of iteration order.
// [TESTED: 2026-12-28 · protected contact, testcases/reports/2026-12-28_front.md]
function collide(m,previous=null) {
  const {grid,chain,units,players,ticks}=m
  const effects=m.boosts?.effects
  grid.fill(-1)
  const stride=Math.ceil(m.w/16)+2
  // Rotate priority when several enemies share a cell. Check each unordered
  // pair only once. The spatial grid is rebuilt after friendly separation.
  const length=units.length
  for(let offset=0;offset<length;offset++){
    const i=(offset+ticks)%length
    const u=units[i]
    if(!u.alive)continue
    const key=(1+Math.floor(u.y/16))*stride+1+Math.floor(u.x/16)
    const alliance=players[u.team].team
    search: for(let y=-1;y<=1;y++) for(let x=-1;x<=1;x++){
      for(let j=grid[key+y*stride+x];j>=0;j=chain[j]){
        const v=units[j]
        if(!v.alive || players[v.team].team===alliance || dist2(u,v)>CONTACT_DISTANCE**2)continue
        // A knockback substep only creates a hit when two previously
        // separated opponents enter contact. Never spend a second charge
        // on a pair that survived the normal combat pass together.
        if(previous && dist2(previous.get(u)??u,previous.get(v)??v)<=CONTACT_DISTANCE**2)continue
        if(!survivesContact(v,effects?.[v.team])){
          players[u.team].kills++
          lose(m,v,true)
        }
        if(!survivesContact(u,effects?.[u.team])){
          players[v.team].kills++
          lose(m,u,true)
          break search
        }
      }
    }
    if(u.alive){chain[i]=grid[key];grid[key]=i}
  }
}

// [TESTED: 2026-12-28 · tests/boost-browser.mjs, testcases/reports/2026-12-28_boosts.md]
// Choose open water within one pickup lifetime of two opposing
// sides. Use the nearest unit of each side, so a detached group can compete.
function placeBoost(m){
  const b=m.boosts
  const reach=CRUISE*PICKUP_LIFE, clearance=RADIUS+PICKUP_RADIUS
  for(let attempt=0;attempt<48;attempt++){
    const point={x:m.w*(.08+.84*b.random()),y:m.h*(.2+.7*b.random())}
    if(m.sites.some(s=>dist2(s,point)<clearance**2))continue
    let first=0, contested=false,blocked=false
    for(const u of m.units){
      if(!u.alive)continue
      const d=dist2(u,point)
      if(d<RADIUS**2){blocked=true;break}
      if(d>reach**2)continue
      const side=m.players[u.team].team
      if(!first)first=side
      else if(first!==side)contested=true
    }
    if(blocked||!contested)continue
    const kind=boostKinds[Math.floor(b.random()*boostKinds.length)]
    b.item={...point,kind,until:m.ticks+PICKUP_LIFE/STEP}
    return
  }
  b.next=m.ticks+1/STEP
}

// Move in substeps shorter than the contact radius. A wave cannot push a
// unit through an enemy, or award kills for knockback alone.
// [TESTED: 2026-12-28 · wave and bomb, testcases/reports/2026-12-28_110.md]
function pushWave(m,source,owner){
  const bomb=source.kind==='biobomb'
  const side=m.players[owner].team
  const steps=Math.ceil(WAVE_PUSH/(CONTACT_DISTANCE/2))
  const moving=[],friends=[]
  for(const u of m.units){
    if(!u.alive)continue
    if(m.players[u.team].team===side){
      if(bomb && dist2(u,source)<(WAVE_RADIUS+CONTACT_DISTANCE)**2)friends.push(u)
      continue
    }
    const d=Math.sqrt(dist2(u,source))
    if(!d||d>=WAVE_RADIUS)continue
    const amount=(1-d/WAVE_RADIUS)*WAVE_PUSH/(steps*d)
    moving.push({u,d,dx:(u.x-source.x)*amount,dy:(u.y-source.y)*amount})
  }
  if(!moving.length)return
  if(bomb){
    // Break ties by the stable replay order. Round to the closest third,
    // so one isolated opponent is displaced and two lose one.
    moving.sort((a,b)=>a.d-b.d)
    const exposed=moving.filter(({u})=>!m.boosts.effects[u.team].immunity)
    const casualties=exposed.slice(0,Math.round(exposed.length/3))
    for(const {u} of casualties)lose(m,u,true)
    m.players[owner].kills+=casualties.length
  }
  const previous=new Map()
  for(let i=0;i<steps;i++){
    previous.clear()
    for(const {u,dx,dy} of moving)if(u.alive){
      const x=clamp(u.x+dx,8,m.w-8),y=clamp(u.y+dy,8,m.h-8)
      // Stop short of the collecting team. Knockback cannot force a
      // friendly casualty or carry the target through a defending line.
      if(bomb && friends.some(v=>(v.x-x)**2+(v.y-y)**2<=CONTACT_DISTANCE**2))continue
      previous.set(u,{x:u.x,y:u.y})
      u.x=x
      u.y=y
    }
    if(previous.size)collide(m,previous)
  }
}

// The closest survivor wins. Equal distances across colonies defer pickup.
function resolveBoost(m){
  const b=m.boosts
  for(const effects of b.effects){
    for(const kind in effects){
      const e=effects[kind]
      if(m.ticks>=e.until)delete effects[kind]
    }
  }
  if(!b.item){
    if(m.ticks>=b.next)placeBoost(m)
    return
  }
  const item=b.item
  if(m.ticks<item.until){
    let owner=null, best=Infinity, tied=false
    for(const u of m.units){
      if(!u.alive)continue
      const d=dist2(u,item)
      if(d>PICKUP_RADIUS**2)continue
      if(d<best){owner=u.team;best=d;tied=false}
      else if(d===best && u.team!==owner)tied=true
    }
    if(owner===null||tied)return
    // One slot per colony and kind. Reset the ring, retain spent charges
    // and add the full new lifetime to the previous deadline.
    const effects=b.effects[owner], previous=effects[item.kind]
    const instant=item.kind==='wave'||item.kind==='biobomb'
    const until=(previous?.until??m.ticks)+(instant?PULSE_SECONDS:BOOST_SECONDS)/STEP
    effects[item.kind]={...item,owner,start:previous?.start??m.ticks,from:m.ticks,until}
    if(instant)pushWave(m,item,owner)
  }
  b.item=null
  // Keep one contested item on the map. A quick pickup leaves time
  // to collect another. An ignored item keeps its longer cooldown.
  const wait=m.ticks<item.until?1+2*b.random():12+8*b.random()
  b.next=m.ticks+Math.round(wait/STEP)
}

// A persistent random walk. The field only biases the next velocity sample.
// No membership, chosen destinations or timers belong to a virus.
export function drift(u, flags, random, weights = [], speedFactor = 1) {
  const speed = Math.sqrt(u.vx*u.vx+u.vy*u.vy)
  let strongest=0, sum=0
  for (let i=0;i<flags.length;i++) {
    const dx=flags[i].x-u.x, dy=flags[i].y-u.y
    const d2=dx*dx+dy*dy
    const strength=1/(1+d2/125**2)
    strongest=Math.max(strongest,strength)
    // Only distance weights the choice. Velocity persists between samples.
    sum+=strength*strength
    weights[i]=sum
  }
  // Diffusion dominates in a broad core. In open water a moving virus
  // tends to continue in its current direction on the next step.
  const bias=.009 + .12*(1-strongest)**4 + .08*(1-speed/CRUISE)**3
  if (sum && random()<bias) {
    const pick=random()*sum
    let i=0
    while(i+1<flags.length && pick>=weights[i])i++
    const dx=flags[i].x-u.x, dy=flags[i].y-u.y
    const d=Math.sqrt(dx*dx+dy*dy)
    const scale=CRUISE*Math.min(1,(d/90)*Math.sqrt(d/90))/Math.max(1,d)
    u.vx=dx*scale
    u.vy=dy*scale
  } else {
    u.vx*=flags.length ? .999 : .9
    u.vy*=flags.length ? .999 : .9
  }
  u.noiseX=(u.noiseX??0)*.85+(random()-.5)*48
  u.noiseY=(u.noiseY??0)*.85+(random()-.5)*48
  u.x+=(u.vx+u.noiseX)*speedFactor*STEP
  u.y+=(u.vy+u.noiseY)*speedFactor*STEP
}

export function step(m) {
  if (m.winner !== null) return
  m.ticks++
  for (const e of m.effects) e.age += STEP
  m.effects = m.effects.filter(e => e.age < .42)
  updateSites(m)
  for(const p of m.players)if(p.role==='ai' && p.count && m.ticks>=p.nextBot)botTurn(m,p)
  const n = m.units.length, weights = []
  for (let i=0; i<n; i++) {
    const u = m.units[i], player = m.players[u.team]
    const effects=m.boosts?.effects[u.team]
    drift(u, player.flags, m.random, weights,effects?.rush?RUSH_FACTOR:1)
    u.x = clamp(u.x,8,m.w-8)
    u.y = clamp(u.y,8,m.h-8)
    const site=nearest(u,m.sites)
    let growth=null
    if(site && dist2(u,site)<=RADIUS**2){
      // A continuously occupied site sustains even the smallest colony.
      // Reset the deadline on a birth, vacancy or a new site.
      site.growth??=[]
      growth=site.growth[u.team]??={seen:-1,by:0}
      if(growth.seen<m.ticks-1)growth.by=m.ticks+GROWTH_WAIT/STEP-1
      growth.seen=m.ticks
    }else if(m.random()<danger && !effects?.reserve){
      lose(m,u,false)
      continue
    }
    // At most one birth per parent per step. Newborns join the loop on
    // the next tick. A split at a site also restarts its growth deadline.
    if(player.count>=CAP)continue
    const chance=effects?.fertility?stimulatedBirth:birth
    const atSite=growth && (m.random()<chance || m.ticks>=growth.by)
    if(atSite || (effects?.budding && m.random()<buddingChance)){
      spawn(m,u.team,u,atSite?24:12)
      player.born++
      if(growth)growth.by=m.ticks+GROWTH_WAIT/STEP
    }
  }
  // Compact before indexing, including after a birth replaced a decayed unit.
  if (m.units.length !== m.players.reduce((n,p)=>n+p.count,0)) m.units = m.units.filter(u => u.alive)
  spread(m)
  engage(m)
  collide(m)
  if(m.boosts)resolveBoost(m)
  if(m.units.length!==m.players.reduce((n,p)=>n+p.count,0))m.units=m.units.filter(u=>u.alive)
  if(m.mode==='survival')for(const p of m.players){
    p.streak=p.count>0 && p.count<=SMALL_LIMIT ? p.streak+1 : 0
    p.longest=Math.max(p.longest,p.streak)
  }
  m.winner=outcome(m)
}
