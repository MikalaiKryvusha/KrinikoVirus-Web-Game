import { decide } from './ai.js'
import { TOP_LEVEL, artOf, often } from './skills.js'
import { rememberArrival } from './strategy.js'
import { PICKUP_RADIUS, bombKills, BLASTS, frontAt, throwAt, isInstant, RUSH_FACTOR, BOOST_SECONDS, STIMULANT_FACTOR, BUDDING_SHARE, EXPIRY_WARNING } from './boostrules.js'
import { createObjective, updateObjective, objectiveView, TICKS_PER_SECOND } from './objectives.js'
export const STEP = 1 / TICKS_PER_SECOND
export const MAX_FLAGS = 10
export const CRUISE = 30
export const DEFAULT_MINUTES=5
export const MAX_MINUTES=10
const standardTime=DEFAULT_MINUTES*60
export const modeSeconds={last:0,time:standardTime,domination:0,ctf:0,growth:standardTime,survival:standardTime,hunt:standardTime}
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
export const DEATH_SECONDS = .24
const CONTACT_DISTANCE = 12
const PHOBIA_RANGE = 44
const PHOBIA_SPEED = 75
const PICKUP_LIFE = 18
// A thrown virus loses this share of its speed per tick and lands when slow.
const AIR_DRAG=.035,LANDING=.8,BOUNCE=.35
const boostKinds = ['rush','reserve','wave','immunity','berserk','biobomb','fertility','budding','phobia']
const BERSERK_CHANCE = .2
const PULSE_SECONDS = 1
const danger = 1 - 2 ** (-STEP / HALF_LIFE)
const birth = 1 - Math.exp(-0.095 * STEP)
const stimulatedBirth = birth * STIMULANT_FACTOR
// The chance of a split in one step for a virus with room to grow. The draw is
// independent of growth sites. These births count like any other.
const buddingChance = 1 - (1 - BUDDING_SHARE) ** (STEP / BOOST_SECONDS)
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

// The score covers the top centre of the map on every screen. Growth sites
// and pickups stay clear of it, with room for a flag planted on them. World
// units keep the rule identical for both sides of a room.
// [TESTED: 2026-12-29 · tests/overlap-browser.mjs, tests/poles.test.mjs, testcases/reports/2026-12-29_200.md]
// Measured on the smallest phones. Three allies stand below each other, three
// or four teams stand side by side.
export function scoreArea(players){
  const teams=new Map()
  for(const p of players)teams.set(p.team,(teams.get(p.team)??0)+1)
  return {depth:Math.max(...teams.values())>2?215:140,half:teams.size>2?.37:.32}
}
export const underScore=(m,p)=>p.y<m.scoreArea.depth && Math.abs(p.x/m.w-.5)<m.scoreArea.half

function placeSite(m) {
  const random=m.siteRandom
  let p
  for (let i = 0; i < 80; i++) {
    const margin = m.ticks === FIRST_SITE ? m.w*.36 : 95
    const spot = { x: margin + random() * (m.w - 2*margin), y: 95 + random() * (m.h - 190) }
    // A very low field lies under the score as a whole. Any spot will do then.
    p ??= spot
    if (underScore(m,spot)) continue
    p = spot
    if (m.sites.every(q => dist2(p,q) > 280 ** 2)) break
  }
  m.sites.push({ ...p, life: SITE_MIN_LIFE + random() * (SITE_MAX_LIFE-SITE_MIN_LIFE) })
  rememberArrival(m.sightings.sites,m.ticks)
  m.spawned++
}

export function updateSites(m) {
  for (let i=m.sites.length-1;i>=0;i--) {
    const before=m.sites[i].life
    if ((m.sites[i].life -= STEP) <= 0) m.sites.splice(i,1)
    // It starts to blink. The better a player, the sooner it plans anew.
    else if(before>EXPIRY_WARNING && m.sites[i].life<=EXPIRY_WARNING)reconsider(m)
  }
  if(m.ticks<m.nextSite)return
  const probability=spawnChance[m.sites.length]??0
  if(m.ticks===FIRST_SITE || (probability>0 && m.siteRandom()<probability))placeSite(m)
}

function spawn(m, team, p, spread) {
  const a = m.random() * 2 * Math.PI
  const r = Math.sqrt(m.random()) * spread
  // Every virus is born with all the fields it can ever get. Viruses of one
  // shape make the whole simulation run twice as fast.
  m.units.push({ team, x: clamp(p.x + Math.round(r * Math.cos(a)*1e6)/1e6, 8, m.w - 8),
    y: clamp(p.y + Math.round(r * Math.sin(a)*1e6)/1e6, 8, m.h - 8), vx: 0, vy: 0,
    phase: m.random() * 6.28, alive: true,
    noiseX: 0, noiseY: 0, thrown: undefined, flight: null, spentAt: undefined })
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
    legal(p.team,4) && legal(p.color,palette.length) && legal(p.level,TOP_LEVEL) && legal(p.temper,5)) &&
    new Set(entries.map(p=>p.color)).size===entries.length &&
    new Set(entries.map(p=>p.team)).size>=2 &&
    entries.filter(p=>p.role==='human'&&p.control).every((p,i,list)=>list.findIndex(q=>q.control===p.control)===i)
}

const contactGrid=(w,h)=>new Int32Array((Math.ceil(w/16)+2)*(Math.ceil(h/16)+2))
export function createMatch(w,h,seed=Date.now(),mode='last',bot=true,level=4,temper=3,roster=null,boosts=false,minutes,target) {
  if(!Object.hasOwn(modeSeconds,mode))throw new RangeError('Invalid rule')
  if(minutes!==undefined && (!modeSeconds[mode]||!Number.isInteger(minutes)||minutes<1||minutes>MAX_MINUTES))
    throw new RangeError('Invalid minutes')
  const limitSeconds=minutes===undefined?modeSeconds[mode]:minutes*60
  if(typeof boosts!=='boolean')throw new TypeError('Invalid boost setting')
  const entries=roster??[
    {role:'human',color:1,team:1,level:4,temper:3},
    {role:bot?'ai':'manual',color:2,team:2,level,temper}
  ]
  if(!validRoster(entries))throw new RangeError('Invalid colony setup')
  const players=entries.map((p,id)=>({
    ...p, control:p.role==='ai'?null:p.control, id, seat:p.seat??id, flags:[], count:0, born:0, kills:0,
    lostTo:entries.map(()=>0),streak:0, longest:0, nextBot:artOf('ticks',p.level)
  }))
  const m={w,h,mode,limitSeconds,players,human:players.findIndex(p=>p.role==='human'),
    random:randomSource(seed),units:[],sites:[],ticks:0,nextSite:FIRST_SITE,boosts:null,
    sightings:{sites:[],items:[]},scoreArea:scoreArea(players),objective:createObjective(mode,players,w,h,target),
    siteRandom:randomSource(Math.imul(seed,2654435761)),spawned:0,winner:null,effects:[],
    grid:contactGrid(w,h),
    chain:new Int32Array(1024),pairs:[]}
  if(boosts){
    // Items never draw from the site or movement streams, including on retries.
    const random=randomSource(seed^0xb0057)
    m.boosts={random,fearRandom:randomSource(seed^0xfea70),combatRandom:randomSource(seed^0xbe75),
      item:null,blasts:[],effects:players.map(()=>({})),next:Math.round((6+4*random())/STEP),
      // Older command clients read one effect. Keep the latest live pickup.
      get active(){
        return this.effects.flatMap(Object.values).reduce((last,e)=>!last||last.from<e.from?e:last,null)
      }}
  }
  for(const p of players) {
    const [x,y]=positions[players.length][p.id]
    for(let i=0;i<(mode==='survival'?12:INITIAL);i++)spawn(m,p.id,{x:x*w,y:y*h},60)
  }
  if(mode==='hunt'){
    for(const p of players)p.huntScore=0
    // A separate stream keeps movement, pickups and sites on the original seed.
    m.hunt={random:randomSource(Math.imul(seed,2246822519)),queen:null,killer:null,dna:{x:w/2,y:h/2}}
  }
  return m
}

// Give a running match the shape of a new screen. Everything keeps its place
// relative to the field, while sizes, speeds and distances of the rules stay
// the same, so nothing is drawn stretched. The result depends on the shape
// alone and not on the way to it. A room shares one field and never calls this.
// [TESTED: 2026-12-29 · tests/reshape.test.mjs, tests/viewport-browser.mjs]
export function reshapeField(m,w,h){
  const kx=w/m.w,ky=h/m.h
  if(kx===1 && ky===1)return
  const move=p=>{if(p){p.x*=kx;p.y*=ky}}
  m.w=w;m.h=h
  m.grid=contactGrid(w,h)
  for(const u of m.units){
    move(u)
    u.x=clamp(u.x,8,w-8);u.y=clamp(u.y,8,h-8)
  }
  m.sites.forEach(move)
  m.effects.forEach(move)
  move(m.hunt?.dna)
  m.objective?.points?.forEach(move)
  const white=m.objective?.flag
  if(m.objective?.carrier)Object.assign(white,{x:m.objective.carrier.x,y:m.objective.carrier.y})
  else move(white)
  move(m.boosts?.item)
  for(const blast of m.boosts?.blasts??[]){move(blast);blast.victims.forEach(move)}
  for(const effects of m.boosts?.effects??[])Object.values(effects).forEach(move)
  for(const p of m.players){
    p.flags.forEach(move)
    // A plan holds places on the old field. Keep the feelings, think anew.
    if(p.plan)p.plan={tick:p.plan.tick,rivals:[],feelings:p.plan.feelings}
  }
  // The squeeze can bring two poles closer than the rule allows.
  for(const p of m.players){
    for(const f of p.flags){const {x,y}=freeSpot(m,f,f);f.x=x;f.y=y}
    p.flags.sort(spatialOrder)
  }
  reconsider(m)
}

// The DNA is separate from optional boosts. It starts in the centre and
// disappears on a mutation. A Queen who dies of hunger, always the last of her
// colony, drops it where she stood. A killed Queen is replaced at once.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_rules220.md]
export function dnaView(m){
  return m.hunt&&!m.hunt.queen&&m.winner===null?{x:m.hunt.dna.x,y:m.hunt.dna.y}:null
}

// Resolve after contact and blasts, using only live units. Within a tick
// the closest arrival wins, with the seeded Hunt stream breaking exact ties.
function selectQueen(m){
  const h=m.hunt,previous=h.queen
  const pick=list=>list.length===1?list[0]:list[Math.floor(h.random()*list.length)]
  if(!previous){
    const dna=dnaView(m),arrivals=[]
    let best=PICKUP_RADIUS**2
    for(const u of m.units){
      const d=dist2(u,dna)
      if(d>best)continue
      if(d<best){arrivals.length=0;best=d}
      arrivals.push(u)
    }
    if(!arrivals.length)return
    h.queen=pick(arrivals)
  }else if(h.killer===null){
    h.queen=null
    h.dna={x:previous.x,y:previous.y}
  }else{
    const team=m.players[h.killer]?.team
    h.killer=null
    let pool=m.units.filter(u=>m.players[u.team].team===team)
    if(!pool.length){
      // The elimination of the attacking team passes the role to a
      // surviving rival colony, as in the original Hunt.
      const live=m.players.filter(p=>p.count)
      if(!live.length){h.queen=null;h.dna={x:previous.x,y:previous.y};return}
      const rivals=live.filter(p=>p.team!==m.players[previous.team].team)
      const next=pick(rivals.length?rivals:live)
      pool=m.units.filter(u=>u.team===next.id)
    }
    const nearby=pool.filter(u=>dist2(u,previous)<=RADIUS**2)
    if(nearby.length)h.queen=pick(nearby)
    else{
      const closest=pool.reduce((best,u)=>Math.min(best,dist2(u,previous)),Infinity)
      h.queen=pick(pool.filter(u=>dist2(u,previous)===closest))
    }
  }
  reconsider(m)
}

export function queenView(m){
  const q=m.hunt?.queen
  return q?{x:q.x,y:q.y,player:q.team,team:m.players[q.team].team}:null
}

export function metric(m,p) {
  switch(m.mode){
    case 'hunt':return p.huntScore
    case 'domination':
    case 'ctf':return m.objective.scores[p.team]
    case 'growth':return p.count
    case 'survival':return p.longest
    default:return score(p)
  }
}

export function teamScores(m) {
  if(m.objective)return new Map(m.players.map(p=>[p.team,metric(m,p)]))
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
  if(m.objective){
    let winner=null
    for(const id in m.objective.scores)if(m.objective.scores[id]>=m.objective.target){
      if(winner!==null)return -1
      winner=Number(id)
    }
    // The last team on the field wins Capture the Flag at once. In
    // Domination it still needs the target. Total extinction is a draw.
    if(winner!==null)return winner
    if(team===null)return -1
    return m.mode==='ctf'&&!contested?team:null
  }
  if(contested && (!m.limitSeconds||m.ticks<m.limitSeconds/STEP))return null
  if(m.mode==='last')return team??-1
  let best=-1,result=-1
  for(const [id,value] of teamScores(m)){
    if(value>best){best=value;result=id}
    else if(value===best)result=-1
  }
  return result
}

// Assign the same random intervals to equal arrangements, even after moving a flag.
const spatialOrder=(a,b)=>a.x-b.x || a.y-b.y

// Two poles never share a spot. Computer players all aim at the centre of
// a site, so a later flag stands right beside the first one. Integer offsets
// give every browser the same result during a replay. The white flag keeps its
// place while it stands free. In the hands of a virus it moves with its carrier.
// [TESTED: 2026-12-29 · tests/poles.test.mjs, testcases/reports/2026-12-29_200.md]
const POLE_GAP=5
export const POLE_SHIFT=3*POLE_GAP
const beside=[1,2,3].flatMap(ring=>[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
  .map(([x,y])=>[x*ring*POLE_GAP,y*ring*POLE_GAP]))
function freeSpot(m,p,source){
  const poles=m.players.flatMap(o=>o.flags)
  if(m.objective?.flag && !m.objective.carrier)poles.push(m.objective.flag)
  const taken=q=>poles.some(f=>f!==source && dist2(f,q)<POLE_GAP**2)
  if(!taken(p))return p
  for(const [dx,dy] of beside){
    const q={x:p.x+dx,y:p.y+dy}
    if(q.x>=0 && q.y>=0 && q.x<=m.w && q.y<=m.h && !taken(q))return q
  }
  return p
}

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
  const spot=freeSpot(m,p)
  flags.push({x:spot.x,y:spot.y})
  flags.sort(spatialOrder)
  return 'add'
}

// Check each sample before queuing it online and again during replay.
export function validFlagMove(m,flags,source,end){
  return end && Number.isFinite(end.x) && Number.isFinite(end.y) &&
    end.x>=0 && end.y>=0 && end.x<=m.w && end.y<=m.h &&
    !flags.some(q=>q!==source && dist2(q,end)<=25**2)
}

// Each valid sample moves the existing attractor, even at the ten-flag limit.
export function moveFlag(m,team,source,end) {
  const flags=m.players[team]?.flags
  if(m.winner!==null || !m.players[team]?.count || !flags?.includes(source) || !end ||
    !validFlagMove(m,flags,source,end))return false
  const spot=freeSpot(m,end,source)
  source.x=spot.x
  source.y=spot.y
  flags.sort(spatialOrder)
  return true
}

function botTurn(m,player) {
  // Pass only what the screen shows. A site that blinks tells everybody when
  // it goes. The random stream, the next spawn, the life of all other sites and
  // the per-site birth history stay in the simulation.
  const {w,h,mode,limitSeconds,ticks,players,units,sightings}=m
  const sites=m.sites.map(({x,y,life})=>life<=EXPIRY_WARNING?{x,y,fading:life}:{x,y})
  const boosts=m.boosts && {effects:m.boosts.effects,item:m.boosts.item}
  const plan={}
  player.turns=(player.turns??0)+1
  const target=decide({w,h,mode,limitSeconds,ticks,players,units,boosts,sites,sightings,objective:objectiveView(m),queen:queenView(m),dna:dnaView(m)},
    RADIUS,CRUISE,player.id,STEP,plan)
  player.plan=plan
  // Browsers differ in the last bit of sines and arctangents. Rounded goals
  // keep a room identical in all of them.
  const exact=p=>({x:Math.round(p.x*1000)/1000,y:Math.round(p.y*1000)/1000})
  if(target){
    // Reuse the nearest pole for each goal, release the rest and only then
    // plant what is missing. Every change is an ordinary player command.
    const spare=player.flags.slice(),moves=[],missing=[]
    for(const goal of [target,...(plan.extra??[])].map(exact)){
      const old=nearest(goal,spare)
      if(old){spare.splice(spare.indexOf(old),1);moves.push([old,goal])}
      else missing.push(goal)
    }
    for(const old of spare)flag(m,player.id,old,0)
    for(const [old,goal] of moves)moveFlag(m,player.id,old,goal)
    for(const goal of missing)flag(m,player.id,goal)
  }
  // An inattentive player often stops to watch after an order.
  const distracted=often(m,player.id,'daze',player.level,player.turns)
  player.nextBot=ticks+Math.round(artOf('ticks',player.level)*(1+distracted/2))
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
// its flag. Each near pair moves apart equally, preserving the centre. One
// full push per tick threw a dense crowd back and forth. Several gentle passes
// over the same pairs settle at the same size, and the crowd stays calm.
// [TESTED: 2026-12-29 · tests/crowd.test.mjs, testcases/reports/2026-12-29_200.md]
const PERSONAL_SPACE=12
const SPREAD_PASSES=3
const SPREAD_PUSH=.25
// Neighbours that may come into range between the passes.
const SPREAD_REACH=PERSONAL_SPACE+2
function spread(m) {
  // Every spatial pass rebuilds the links. Grow before indexing newborns,
  // without copying stale links or restricting how many can be born.
  if(m.units.length>m.chain.length)m.chain=new Int32Array(Math.max(m.units.length,m.chain.length*2))
  const { grid, chain, units, pairs }=m
  grid.fill(-1)
  const stride=Math.ceil(m.w/16)+2
  let size=0
  for (let i=0;i<units.length;i++) {
    const u=units[i]
    const key=(1+Math.floor(u.y/16))*stride+1+Math.floor(u.x/16)
    for (let y=-1;y<=1;y++) for (let x=-1;x<=1;x++) {
      for (let j=grid[key+y*stride+x];j>=0;j=chain[j]) {
        if (u.team!==units[j].team || dist2(u,units[j])>=SPREAD_REACH**2) continue
        pairs[size++]=i
        pairs[size++]=j
      }
    }
    chain[i]=grid[key]
    grid[key]=i
  }
  for(let pass=0;pass<SPREAD_PASSES;pass++)for(let k=0;k<size;k+=2){
    const u=units[pairs[k]],v=units[pairs[k+1]]
    const dx=u.x-v.x, dy=u.y-v.y, d2=dx*dx+dy*dy
    if (d2>=PERSONAL_SPACE**2 || !d2) continue
    const move=SPREAD_PUSH*(PERSONAL_SPACE/Math.sqrt(d2)-1)
    u.x+=dx*move; u.y+=dy*move
    v.x-=dx*move; v.y-=dy*move
  }
  for(const u of units) {
    u.x=clamp(u.x,8,m.w-8)
    u.y=clamp(u.y,8,m.h-8)
  }
}

// Only the explicit Biophobia effect repels nearby enemies. A contact
// already made takes priority. Sample every threat before moving anyone.
function repel(m){
  const {units,players,grid,chain,boosts}=m
  if(!m.fear||m.fear.distance2.length<units.length){
    m.fear={distance2:new Float64Array(chain.length),dx:new Float64Array(chain.length),dy:new Float64Array(chain.length)}
  }
  const {distance2,dx,dy}=m.fear
  const stride=Math.ceil(m.w/PHOBIA_RANGE)+2
  grid.fill(-1,0,stride*(Math.ceil(m.h/PHOBIA_RANGE)+2))
  distance2.fill(PHOBIA_RANGE**2,0,units.length)
  function threat(i,x,y,d2,source){
    if(d2>=distance2[i])return
    if(d2>CONTACT_DISTANCE**2 && !boosts.effects[source].phobia)return
    distance2[i]=d2;dx[i]=x;dy[i]=y
  }
  for(let i=0;i<units.length;i++){
    const u=units[i],side=players[u.team].team
    const key=(1+Math.floor(u.y/PHOBIA_RANGE))*stride+1+Math.floor(u.x/PHOBIA_RANGE)
    for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
      for(let j=grid[key+y*stride+x];j>=0;j=chain[j]){
        const v=units[j]
        if(players[v.team].team===side)continue
        const vx=v.x-u.x,vy=v.y-u.y,d2=vx*vx+vy*vy
        threat(i,vx,vy,d2,v.team)
        threat(j,-vx,-vy,d2,u.team)
      }
    }
    chain[i]=grid[key]
    grid[key]=i
  }
  for(let i=0;i<units.length;i++){
    if(distance2[i]>=PHOBIA_RANGE**2 || distance2[i]<=CONTACT_DISTANCE**2)continue
    const u=units[i]
    const boost=boosts.effects[u.team].rush?RUSH_FACTOR:1
    const scale=PHOBIA_SPEED*boost*STEP/Math.sqrt(distance2[i])
    const kick=1.1+boosts.fearRandom()*.35
    const jitter=boosts.fearRandom()-.5
    u.x=clamp(u.x-scale*(kick*dx[i]+jitter*dy[i]),8,m.w-8)
    u.y=clamp(u.y-scale*(kick*dy[i]-jitter*dx[i]),8,m.h-8)
  }
}

// One independent roll at the first unshielded contact. Extending an
// activation preserves the original start tick and never renews the roll.
function survivesContact(u,boosts){
  const effects=boosts?.effects[u.team]
  if(effects?.immunity)return true
  const charge=effects?.berserk
  if(!charge || u.spentAt===charge.start)return false
  u.spentAt=charge.start
  return boosts.combatRandom()<BERSERK_CHANCE
}

function kill(m,victim,killer,hunter){
  const player=m.players[killer]
  player.kills++
  m.players[victim.team].lostTo[killer]++
  if(killer===hunter)player.huntScore++
  if(m.hunt?.queen===victim)m.hunt.killer=killer
  lose(m,victim,true)
}

// Each actual loss gives one kill to the opposing colony. A shielded
// attacker can clear several neighbours, regardless of iteration order.
// [TESTED: 2026-12-28 · protected contact, testcases/reports/2026-12-28_front.md]
function collide(m) {
  const {grid,chain,units,players,ticks}=m
  grid.fill(-1)
  const stride=Math.ceil(m.w/16)+2
  // Rotate priority when several enemies share a cell. Check each unordered
  // pair only once. The spatial grid is rebuilt after friendly separation.
  const length=units.length
  for(let offset=0;offset<length;offset++){
    const i=(offset+ticks)%length
    const u=units[i]
    // Nobody touches a virus in the air. It fights again after the landing.
    if(!u.alive||u.flight)continue
    const key=(1+Math.floor(u.y/16))*stride+1+Math.floor(u.x/16)
    const alliance=players[u.team].team
    search: for(let y=-1;y<=1;y++) for(let x=-1;x<=1;x++){
      for(let j=grid[key+y*stride+x];j>=0;j=chain[j]){
        const v=units[j]
        if(!v.alive || players[v.team].team===alliance || dist2(u,v)>CONTACT_DISTANCE**2)continue
        // A mutual hit is one event. Array order cannot change who scores.
        const hunter=m.hunt?.queen?.alive?m.hunt.queen.team:null
        if(!survivesContact(v,m.boosts))kill(m,v,u.team,hunter)
        if(!survivesContact(u,m.boosts)){
          kill(m,u,v.team,hunter)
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
    if(underScore(m,point) || m.sites.some(s=>dist2(s,point)<clearance**2))continue
    const dna=dnaView(m)
    if(dna&&dist2(dna,point)<(2*PICKUP_RADIUS)**2)continue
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
    rememberArrival(m.sightings.items,m.ticks)
    return
  }
  b.next=m.ticks+1/STEP
}

// The BioBomb kills at once, three of four exposed enemies in its centre and
// one of four at the edge of its cloud. Then a front runs outwards, see
// boostrules.js, and throws the enemies it reaches. The colony that took the
// pickup and its allies feel nothing.
// [TESTED: 2026-12-29 · tests/boosts.test.mjs, tests/blast-browser.mjs, testcases/reports/2026-12-29_bomb.md]
function explode(m,source,owner){
  const side=m.players[owner].team,blast={kind:source.kind,x:source.x,y:source.y,owner,from:m.ticks,front:0,victims:[]}
  m.boosts.blasts.push(blast)
  if(source.kind!=='biobomb')return
  const hunter=m.hunt?.queen?.alive?m.hunt.queen.team:null
  for(const u of m.units){
    if(!u.alive||m.players[u.team].team===side||m.boosts.effects[u.team].immunity)continue
    const chance=bombKills(Math.sqrt(dist2(u,source)))
    // Whoever stands outside costs no draw of chance.
    if(!chance||m.boosts.combatRandom()>=chance)continue
    // The picture shows them flying off in flames.
    blast.victims.push({x:u.x,y:u.y,team:u.team,phase:u.phase??0})
    kill(m,u,owner,hunter)
  }
}
const spill=v=>v-Math.floor(v)
function rollBlasts(m){
  for(const b of m.boosts.blasts){
    const front=frontAt(b.kind,(m.ticks-b.from)*STEP),side=m.players[b.owner].team
    for(const u of m.units){
      if(!u.alive||u.thrown===b.from||m.players[u.team].team===side)continue
      const dx=u.x-b.x,dy=u.y-b.y,d=Math.sqrt(dx*dx+dy*dy)
      // Who walks in behind the front is safe.
      if(d>front||d<b.front-40)continue
      u.thrown=b.from
      // No two fly alike. The spread comes from the virus itself.
      const luck=u.phase??0,far=throwAt(b.kind,d)*(.75+.5*spill(luck*3.7)),lean=.5*(spill(luck*7.3)-.5)
      if(far<5)continue
      const nx=d?dx/d:1,ny=d?dy/d:0,x=nx-ny*lean,y=ny+nx*lean,pace=far*AIR_DRAG/Math.sqrt(x*x+y*y)
      u.flight={x:x*pace,y:y*pace}
      u.vx=u.vy=0
    }
    b.front=front
  }
  m.boosts.blasts=m.boosts.blasts.filter(b=>(m.ticks-b.from)*STEP<BLASTS[b.kind].seconds)
}
// Units per tick. The rim of the field throws a virus back a little.
function glide(m,u){
  const f=u.flight
  u.x+=f.x;u.y+=f.y
  if(u.x<8&&f.x<0||u.x>m.w-8&&f.x>0)f.x*=-BOUNCE
  if(u.y<8&&f.y<0||u.y>m.h-8&&f.y>0)f.y*=-BOUNCE
  f.x*=1-AIR_DRAG;f.y*=1-AIR_DRAG
  if(f.x*f.x+f.y*f.y<LANDING**2)u.flight=null
}

// React to visible changes through the normal flag decision, never by
// steering individual units. A novice hardly hurries.
function reconsider(m){
  for(const p of m.players)if(p.role==='ai'&&p.count)
    p.nextBot=Math.min(p.nextBot,m.ticks+Math.ceil(artOf('ticks',p.level)*(1-.8*artOf('foresight',p.level))))
}

// The closest survivor wins. Equal distances across colonies defer pickup.
function resolveBoost(m){
  const b=m.boosts
  rollBlasts(m)
  for(const effects of b.effects){
    for(const kind in effects){
      const e=effects[kind]
      if(m.ticks>=e.until){delete effects[kind];reconsider(m)}
    }
  }
  if(!b.item){
    if(m.ticks>=b.next){
      placeBoost(m)
      if(b.item)reconsider(m)
    }
    return
  }
  const item=b.item
  if(m.ticks===item.until-Math.round(EXPIRY_WARNING/STEP))reconsider(m)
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
    activateBoost(m,item,owner)
  }
  b.item=null
  reconsider(m)
  // Keep one contested item on the map. A quick pickup leaves time
  // to collect another. An ignored item keeps its longer cooldown.
  const wait=m.ticks<item.until?2+2*b.random():14+8*b.random()
  b.next=m.ticks+Math.round(wait/STEP)
}

// Ordinary matches resolve contact above. The benchmark scripts the place
// and owner, then uses the same effects, flight, damage and kill accounting.
export function activateBoost(m,item,owner){
  const effects=m.boosts.effects[owner],previous=effects[item.kind]
  const instant=isInstant(item.kind)
  const until=(previous?.until??m.ticks)+(instant?PULSE_SECONDS:BOOST_SECONDS)/STEP
  effects[item.kind]={...item,owner,start:previous?.start??m.ticks,from:m.ticks,until}
  if(instant)explode(m,item,owner)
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
  m.effects = m.effects.filter(e => e.age < DEATH_SECONDS)
  updateSites(m)
  // One plan per tick. Four strong players thinking at once would drop a frame.
  const thinker=m.players.find(p=>p.role==='ai' && p.count && m.ticks>=p.nextBot)
  if(thinker)botTurn(m,thinker)
  const n = m.units.length, weights = []
  for (let i=0; i<n; i++) {
    const u = m.units[i], player = m.players[u.team]
    const effects=m.boosts?.effects[u.team]
    drift(u, player.flags, m.random, weights,effects?.rush?RUSH_FACTOR:1)
    if(u.flight)glide(m,u)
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
    }else if(m.random()<danger && !effects?.reserve && !(u===m.hunt?.queen && player.count>1)){
      // The Queen eats first. She starves only as the last of her colony.
      lose(m,u,false)
      continue
    }
    // At most one birth per parent per step. Newborns join the loop on
    // the next tick. A split at a site also restarts its growth deadline.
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
  if(m.boosts?.effects.some(e=>e.phobia))repel(m)
  collide(m)
  if(m.boosts)resolveBoost(m)
  if(m.units.length!==m.players.reduce((n,p)=>n+p.count,0))m.units=m.units.filter(u=>u.alive)
  if(m.objective){
    const {flag:white,carrier}=m.objective
    updateObjective(m)
    // A carrier often dies right at the pole that its colony gathers around.
    if(carrier && !m.objective.carrier){
      const {x,y}=freeSpot(m,white,white)
      Object.assign(white,{x,y})
    }
  }
  if(m.hunt && !m.hunt.queen?.alive)selectQueen(m)
  if(m.mode==='survival')for(const p of m.players){
    p.streak=p.count>0 && p.count<=SMALL_LIMIT ? p.streak+1 : 0
    p.longest=Math.max(p.longest,p.streak)
  }
  m.winner=outcome(m)
  m.history?.record(m)
}
