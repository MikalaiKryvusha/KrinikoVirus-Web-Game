// One decision per colony. Intelligence changes reaction and travel estimates.
export const skill = [
  { ticks: 480, foresight: 0 },
  { ticks: 300, foresight: .25 },
  { ticks: 195, foresight: .5 },
  { ticks: 117, foresight: .75 },
  { ticks: 65, foresight: 1 }
]
export const appetite = [-.67,-.32,0,.32,.67]

export function decide(m, radius, cruise, id=1, secondsPerTick=1/60) {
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
  const intent={last:.25,time:.05,kills:.6,growth:-.5,survival:-1.3}[m.mode]
  const pressure=count=>1.8*(self.count-count)/(self.count+count)+risk+(1-hunger)*.9+intent
  let target,best=-Infinity
  function consider(p,value){
    const current=self.flags[0]
    const keep=current && Math.hypot(current.x-p.x,current.y-p.y)<25
    const utility=value-distance(p)*.00065+(keep ? .12 : 0)
    if(utility>best){best=utility;target=p}
  }
  // Score one reachable target per opposing colony, ignoring allies.
  const closest=[], reach=[]
  for(const u of m.units)if(enemy(u)){
    const d=(u.x-x)**2+(u.y-y)**2
    if(d<(reach[u.team]??Infinity)){closest[u.team]=u;reach[u.team]=d}
  }
  if(m.mode==='survival' && self.count>=10)consider({x,y},.85)
  for(const u of closest)if(u)consider(u,pressure(m.players[u.team].count))
  // Area effects need an enemy near the pickup, which may be on the
  // far side of the nearest swarm.
  const item=m.boosts?.item
  if(item && distance(item)/cruise<(item.until-m.ticks)*secondsPerTick){
    const area=item.kind==='wave'||item.kind==='biobomb'
    if(!area||m.units.some(u=>enemy(u)&&(u.x-item.x)**2+(u.y-item.y)**2<(2*radius)**2)){
      consider(item,(item.kind==='reserve' ? .9+hunger*.3 : 1.15)+risk*.2)
    }
  }
  for(const site of m.sites){
    let rivals=0,enemySize=0,seen=0
    for(const u of m.units)if(enemy(u) && (u.x-site.x)**2+(u.y-site.y)**2<radius**2){
      rivals++
      if(!(seen & (1<<u.team)))enemySize+=m.players[u.team].count
      seen|=1<<u.team
    }
    const afterTravel=site.life-distance(site)/cruise
    const useful=1-foresight*(1-Math.max(0,Math.min(1,afterTravel/7)))
    const growth=(.16+hunger)*useful
    const contest=Math.min(1,rivals/Math.max(1,enemySize*.2))
    consider(site,growth + contest*(pressure(enemySize)-.44))
  }
  return target
}
