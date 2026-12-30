// Every art of the computer players, from the Silly one to the Grandmaster.
// No technique switches on at some level. Each row grows from almost nothing
// to perfection, so neighbours differ in degree and never in kind. The owner
// asked for this scale on 29 December 2026, 02:30, see GOAL.md.
//
// A share from 0 to 1 is either how much of a thing a player takes into
// account, or how often it thinks of a technique at all. Other units are
// named. tools/ai-log.mjs counts the real use of each technique.
export const arts={
  // Ticks between two decisions, and the share of overlong pauses.
  ticks:    [720,510,365,255,175,125,55],
  daze:     [.5,.36,.25,.16,.09,.05,0],
  // Travel, hunger and danger in quick estimates.
  foresight:[.04,.12,.23,.36,.52,.68,1],
  // Imagination. Seconds ahead, belief in what it shows, how true it is, and
  // the weight of an answer by the rival.
  look:     [1.5,2.8,4.5,6.5,9.5,13,20],
  trust:    [.15,.35,.65,1.1,1.8,2.7,4.4],
  clarity:  [.08,.19,.33,.48,.64,.78,1],
  answer:   [.03,.08,.16,.28,.44,.62,1],
  // Memory of arrivals, seconds a rival is read ahead, further legs of a route.
  memory:   [.02,.07,.16,.29,.46,.65,1],
  reading:  [.15,.5,1.1,2,3.2,4.7,8],
  legs:     [.1,.25,.47,.75,1.08,1.42,2],
  prospect: [.01,.03,.06,.1,.16,.25,.43],
  // Streams beside the main goal, and goals grabbed without counting.
  streams:  [.15,.32,.6,.98,1.48,2,3],
  slips:    [.12,.1,.08,.06,.04,.022,0],
  // Techniques. How often a player thinks of each one.
  flank:    [.03,.08,.17,.3,.46,.63,1],
  pincer:   [.02,.05,.11,.21,.36,.6,1],
  decoy:    [.03,.08,.17,.3,.46,.63,1],
  restraint:[.05,.13,.25,.4,.57,.72,1],
  caution:  [.05,.12,.24,.38,.55,.7,1],
  thrift:   [.06,.15,.29,.45,.62,.77,1],
  quiet:    [.1,.25,.43,.6,.75,.85,1],
  // How far a swarm is led ahead of a moving rival and along a wall.
  lead:     [.04,.12,.23,.36,.52,.68,1],
  glide:    [.03,.1,.21,.35,.52,.68,1],
  // A trailing Hunter lets the last rivals breed instead of ending a lost
  // match. New arts go last, the place in the table seeds their draws.
  herding:  [.02,.07,.16,.3,.48,.7,1],
  // How well a player foresees whom a bomb kills and where a Push throws
  // everybody, in the own hands and in those of a rival.
  blast:    [.03,.1,.21,.35,.53,.74,1],
  // The own Queen or flag carrier. Keep the swarm around her and plant no
  // pole that leads her out of it.
  ward:     [.03,.1,.21,.35,.53,.74,1],
  // Growth sites and pickups blink before they go out. How often a player
  // notices it. The better also answer sooner, see reconsider() in match.js.
  notice:   [.1,.2,.33,.48,.65,.82,1],
  // How many secondary destinations can stay supplied while taking A or B.
  fronts:   [.15,.58,1.22,1.98,2.38,2.72,3]
}
export const TOP_LEVEL=arts.ticks.length
export const artOf=(name,level)=>arts[name][level-1]

// Whether a player thinks of something now. The answer holds for a few
// seconds, otherwise the swarm would jitter between two plans. It depends
// only on public numbers, so all members of a room get the same one, and no
// random stream of the match moves.
const SPELL_TICKS=480
const artNames=Object.keys(arts)
export function artDraw(m,id,name,turn){
  const spell=turn??Math.floor(m.ticks/SPELL_TICKS)
  let n=Math.imul(spell+1,2654435761)^Math.imul(id+1,1597334677)^Math.imul(artNames.indexOf(name)+1,3812015801)
  // The time of the last arrival and the place of a growth site make the draw
  // differ from match to match. The order of the sites plays no part.
  let place=0
  for(const s of m.sites??[])place=Math.max(place,Math.round(s.x))
  n^=Math.imul((m.sightings?.sites.at(-1)??0)*4096+place+1,2246822519)
  n=Math.imul(n^n>>>15,2246822507)
  n=Math.imul(n^n>>>13,3266489909)
  return ((n^n>>>16)>>>0)/4294967296
}
// Whole part always, the rest now and then. 1.2 streams are one, sometimes two.
export function often(m,id,name,level,turn){
  const value=artOf(name,level),whole=Math.floor(value)
  return whole+(artDraw(m,id,name,turn)<value-whole?1:0)
}
