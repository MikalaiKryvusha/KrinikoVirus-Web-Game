import { decide, skill, appetite } from './ai.js'
export const STEP = 1 / 60
export const MAX_FLAGS = 10
export const CRUISE = 30
export const CAP = 720
export const INITIAL = 110
export const FIRST_SITE = 180
export const SITE_MIN_LIFE = 40
export const SITE_MAX_LIFE = 75
// Birth hazard per tick by active site count. A sparse field recovers sooner.
const spawnChance = [6,26,46,68].map(mean=>1-Math.exp(-STEP/mean))
export const RADIUS = 82
export const HALF_LIFE = 38
export const CONTACT_HALF_LIFE = 3
const combatRisk = 1 - 2 ** (-STEP / CONTACT_HALF_LIFE)
const danger = 1 - 2 ** (-STEP / HALF_LIFE)
const birth = 1 - Math.exp(-0.095 * STEP)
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
  m.units.push({ team, x: clamp(p.x + r * Math.cos(a), 8, m.w - 8),
    y: clamp(p.y + r * Math.sin(a), 8, m.h - 8), vx: 0, vy: 0,
    phase: m.random() * 6.28, alive: true, contact: -1 })
  m.players[team].count++
}

export function createMatch(w, h, seed = Date.now(), mode = 'last', bot = true, level = 3, temper = 3) {
  if (!Number.isInteger(level) || !skill[level-1]) throw new RangeError('Level must be 1–5')
  if (!Number.isInteger(temper) || appetite[temper-1] === undefined) throw new RangeError('Temper must be 1–5')
  const m = { w, h, capacity:CAP, mode, bot, level, temper, random: randomSource(seed), units: [], sites: [],
    players: [0, 1].map(() => ({ flags: [], count: 0, born: 0, kills: 0 })),
    ticks: 0, nextSite:FIRST_SITE, siteRandom:randomSource(Math.imul(seed,2654435761)), spawned:0, winner: null, effects: [], nextBot: skill[level-1].ticks,
    grid: new Int32Array((Math.ceil(w/16)+2)*(Math.ceil(h/16)+2)),
    chain: new Int32Array(CAP*2) }
  for (const t of [0,1]) {
    const f = t ? 0.79 : 0.21
    const site = { x: w * f, y: h * (1-f), life: 13 }
    for (let i = 0; i < INITIAL; i++) spawn(m, t, site, 60)
  }
  return m
}

// Assign the same random intervals to equal arrangements, even after moving a flag.
const spatialOrder=(a,b)=>a.x-b.x || a.y-b.y

export function flag(m, team, p, reach = 25) {
  const player = m.players[team]
  if (!player || m.winner !== null || !(p.x >= 0 && p.y >= 0 && p.x <= m.w && p.y <= m.h)) return 'invalid'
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
  if(m.winner!==null || !flags?.includes(source) || !end ||
    !Number.isFinite(end.x) || !Number.isFinite(end.y) ||
    end.x<0 || end.y<0 || end.x>m.w || end.y>m.h ||
    flags.some(q=>q!==source && dist2(q,end)<=25**2))return false
  source.x=end.x
  source.y=end.y
  flags.sort(spatialOrder)
  return true
}

function botTurn(m) {
  const target=decide(m, RADIUS, CRUISE)
  if (target) {
    const old=m.players[1].flags[0]
    if (old) flag(m,1,old)
    flag(m,1,target)
  }
  m.nextBot=m.ticks+skill[m.level-1].ticks
}

export function score(p) { return p.kills + p.born }
export const duration = 90

function lose(m, u, collision) {
  u.alive = false
  m.players[u.team].count--
  if (collision) m.players[1-u.team].kills++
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

// Each virus gets one contact at most per tick, independent of crowd density.
function collide(m) {
  const { grid, chain, units } = m
  grid.fill(-1)
  const stride = Math.ceil(m.w / 16) + 2
  for (let i=0; i<units.length; i++) {
    const u = units[i]
    if (u.team !== 1) continue
    const key = (1 + Math.floor(u.y/16))*stride + 1 + Math.floor(u.x/16)
    chain[i] = grid[key]
    grid[key] = i
  }
  for (let i=0; i<units.length; i++) {
    const u = units[i]
    if (u.team !== 0) continue
    const key = (1 + Math.floor(u.y/16))*stride + 1 + Math.floor(u.x/16)
    search: for (let y=-1; y<=1; y++) {
      for (let x=-1; x<=1; x++) {
        for (let j=grid[key + y*stride+x]; j>=0; j=chain[j]) {
          const v = units[j]
          if (v.contact !== m.ticks && dist2(u,v) < 8.5 ** 2) {
            v.contact = u.contact = m.ticks
            if (m.random() < combatRisk) {
              lose(m, u, true)
              lose(m, v, true)
            }
            break search
          }
        }
      }
    }

  }
}

// A persistent random walk. The field only biases the next velocity sample.
// No membership, chosen destinations or timers belong to a virus.
export function drift(u, flags, random, weights = []) {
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
    const scale=CRUISE*Math.min(1,(d/90)**1.5)/Math.max(1,d)
    u.vx=dx*scale
    u.vy=dy*scale
  } else {
    u.vx*=flags.length ? .999 : .9
    u.vy*=flags.length ? .999 : .9
  }
  u.noiseX=(u.noiseX??0)*.85+(random()-.5)*48
  u.noiseY=(u.noiseY??0)*.85+(random()-.5)*48
  u.x+=(u.vx+u.noiseX)*STEP
  u.y+=(u.vy+u.noiseY)*STEP
}

export function step(m) {
  if (m.winner !== null) return
  m.ticks++
  for (const e of m.effects) e.age += STEP
  m.effects = m.effects.filter(e => e.age < .42)
  updateSites(m)
  if (m.bot && m.ticks >= m.nextBot) botTurn(m)
  const n = m.units.length, weights = []
  for (let i=0; i<n; i++) {
    const u = m.units[i], player = m.players[u.team]
    drift(u, player.flags, m.random, weights)
    u.x = clamp(u.x,8,m.w-8)
    u.y = clamp(u.y,8,m.h-8)
    if (m.sites.length && dist2(u,nearest(u,m.sites)) <= RADIUS ** 2) {
      if (player.count < CAP && m.random() < birth) {
        spawn(m,u.team,u,24)
        player.born++
      }
    } else if (m.random() < danger) lose(m,u,false)
  }
  // Compact before indexing, including after a birth replaced a decayed unit.
  if (m.units.length !== m.players[0].count + m.players[1].count) m.units = m.units.filter(u => u.alive)
  spread(m)
  collide(m)
  const [a,b] = m.players
  if (m.units.length !== a.count + b.count) m.units = m.units.filter(u => u.alive)
  if ((!a.count || !b.count) || (m.mode === 'time' && m.ticks >= duration / STEP)) {
    const diff = m.mode === 'time' ? score(a)-score(b) : a.count-b.count
    m.winner = diff === 0 ? -1 : diff > 0 ? 0 : 1
  }
}
