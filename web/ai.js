// One decision per colony. Each parameter has an observable effect on a flag.
export const skill = [
  { ticks: 480, foresight: 0 },
  { ticks: 300, foresight: .25 },
  { ticks: 195, foresight: .5 },
  { ticks: 117, foresight: .75 },
  { ticks: 65, foresight: 1 }
]
export const appetite = [-.67,-.32,0,.32,.67]

export function decide(m, radius, cruise) {
  const { foresight } = skill[m.level-1]
  const [enemy, self] = m.players
  if (!enemy.count || !self.count) return
  const risk = appetite[m.temper-1]
  const strength = (self.count-enemy.count)/(self.count+enemy.count)
  const hunger = 1 - self.count/m.capacity
  const pressure = 1.8*strength + risk + (1-hunger)*.9 + (m.mode==='time' ? .05 : .25)
  let x=0, y=0
  for (const u of m.units) if (u.team) { x+=u.x; y+=u.y }
  x/=self.count; y/=self.count
  const distance = p => Math.hypot(p.x-x,p.y-y)
  let target, best=-Infinity, closest, reach=Infinity
  function consider(p, value) {
    const current = self.flags[0]
    const keep = current && Math.hypot(current.x-p.x,current.y-p.y)<25
    const utility = value - distance(p)*.00065 + (keep ? .12 : 0)
    if (utility > best) { best=utility; target=p }
  }
  for(const u of m.units) if (!u.team && distance(u)<reach) {
    closest=u; reach=distance(u)
  }
  if (closest) consider(closest,pressure)
  for(const site of m.sites) {
    let rivals=0
    for(const u of m.units) if(!u.team && (u.x-site.x)**2+(u.y-site.y)**2 < radius**2) rivals++
    const afterTravel=site.life-distance(site)/cruise
    const useful=1-foresight*(1-Math.max(0, Math.min(1,afterTravel/7)))
    const growth=(.16+hunger)*useful
    const contest=Math.min(1,rivals/Math.max(1,enemy.count*.2))
    consider(site,growth + contest*(pressure-.44))
  }
  return target
}
