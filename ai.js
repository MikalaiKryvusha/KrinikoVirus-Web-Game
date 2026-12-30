import { PICKUP_RADIUS, BOMB_RADIUS, BLASTS, blastRadius, bombKills, throwAt, isInstant, RUSH_FACTOR, BOOST_SECONDS, STIMULANT_FACTOR, BUDDING_RATE } from './boostrules.js'
import { readiness, observations, routePlan, even } from './strategy.js'
import { ZONE_RADIUS, CLAIM_TICKS } from './objectives.js'
import { foresee, preyShortage, wardOf } from './mind.js'
import { artOf, artDraw, often } from './skills.js'

// One decision per colony. How well a level masters each art stands in
// skills.js, temperament sets the appetite for risk.
export const appetite = [-.67,-.32,0,.32,.67]

// Fall straight back while there is open water behind the swarm. Near a
// wall or a corner compare the ways around the threat, using only visible
// units and flags. Foresight extends the look ahead, so a strong player
// turns before the wall, while a novice turns once the way back is blocked.
//
// Walls and above all corners are traps. The stronger the player, the more
// they cost. Once a swarm is pinned, a flag on the rim flattens it against
// the wall to about half its depth. The better the player, the closer to the
// rim it plants that flag and slips out.
// [TESTED: 2026-12-29 · tests/edge-retreat.test.mjs, testcases/reports/2026-12-29_200.md]
const HEADINGS=24
// One growth site feeds about this many viruses. The rest go hungry.
const SITE_FEEDS=170
const FIGHT_SECONDS=4
const SITE_PULL=.8
const RESOLVE=1
const DETOUR_SECONDS=20
// Measured on a held site. Biophobia clears an equal swarm in about seven
// seconds, a shield needs three. See testcases/reports/2026-12-29_200.md.
const EVICT_SECONDS=7
const SHIELD_SECONDS=3
// Count the open water a swarm would reach before any rival, starting from
// a given place. Walls, corners and a nearby enemy all shrink it, so one
// measure covers the options a position keeps. Nearer water counts more.
const COLUMNS=14,ROWS=8,OUTLINE=240
function openWater(m,hostile,radius){
  const cells=[]
  // A crowd is dense. A few hundred of its viruses outline it well enough.
  const stride=Math.ceil(hostile.length/OUTLINE)
  for(let i=0;i<COLUMNS;i++)for(let j=0;j<ROWS;j++){
    const x=(i+.5)*m.w/COLUMNS,y=(j+.5)*m.h/ROWS
    let rival=Infinity
    for(let k=0;k<hostile.length;k+=stride)rival=Math.min(rival,(hostile[k].x-x)**2+(hostile[k].y-y)**2)
    cells.push({x,y,rival:Math.sqrt(rival)})
  }
  return (p,travelled)=>{
    // Two walls at once leave a single way out. Price that beyond the area.
    const near=(v,size)=>Math.max(0,1-Math.min(v,size-v)/(2*radius))
    const a=near(p.x,m.w),b=near(p.y,m.h)
    let free=0,all=0
    for(const c of cells){
      const d=Math.hypot(c.x-p.x,c.y-p.y),weight=1/(1+(d/(2*radius))**2)
      all+=weight
      if(d+travelled<c.rival)free+=weight
    }
    return free/all-.15*(a+b+2*a*b)
  }
}
function retreatPoint(m,origin,threat,range,radius,hostile,water,rivals,foresight,glide,previous){
  const {x,y}=origin
  const away=Math.hypot(x-threat.x,y-threat.y)>1e-6
    ? Math.atan2(y-threat.y,x-threat.x) : Math.atan2(m.h/2-y,m.w/2-x)
  const body=radius*.7
  const room=Math.max(range,radius*(.6+1.6*foresight))
  const bx=x+Math.cos(away)*room,by=y+Math.sin(away)*room
  if(bx>=body&&bx<=m.w-body&&by>=body&&by<=m.h-body)
    return {x:x+Math.cos(away)*range,y:y+Math.sin(away)*range}
  const length=Math.max(range,radius*(1.4+1.4*foresight))
  const freedom=water()
  let best,score=-Infinity
  function consider(angle,margin){
    const goal={x:Math.max(margin,Math.min(m.w-margin,x+Math.cos(angle)*length)),
      y:Math.max(margin,Math.min(m.h-margin,y+Math.sin(angle)*length))}
    const gx=goal.x-x,gy=goal.y-y,far=Math.hypot(gx,gy)
    // A flag under the swarm pulls nobody out of a trap.
    if(far<radius)return
    const dx=gx/far,dy=gy/far
    // Clearance along the whole path, then at its end.
    let path=Infinity,end=Infinity
    for(const u of hostile){
      const a=u.x-x,b=u.y-y
      const along=Math.max(0,Math.min(far,a*dx+b*dy))
      path=Math.min(path,(a-along*dx)**2+(b-along*dy)**2)
      end=Math.min(end,(u.x-goal.x)**2+(u.y-goal.y)**2)
    }
    let value=2*Math.sqrt(path)+Math.sqrt(end)
    for(const r of rivals)
      value-=foresight*Math.max(0,length-Math.hypot(goal.x-r.aim.x,goal.y-r.aim.y))
    // The strongest players value the ways onward as much as the distance.
    value+=foresight*5*radius*freedom(goal,far)
    // Hold a chosen side. Dithering between two exits loses both.
    if(previous?.type==='retreat'){
      const px=previous.x-x,py=previous.y-y,d=Math.hypot(px,py)
      if(d>1)value+=radius*.3*(px*dx+py*dy)/d
    }
    value=even(value)
    if(value>score){best=goal;score=value}
  }
  const rim=radius*(.7-.6*glide)
  const pinned=Math.min(x,m.w-x,y,m.h-y)<1.2*radius
  for(let i=0;i<HEADINGS;i++){
    const angle=away+i*2*Math.PI/HEADINGS
    consider(angle,body)
    if(pinned)consider(angle,rim)
  }
  return best??origin
}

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
    case 'budding':return surplus?0:1.5+.35*hunger-.35*risk
    case 'phobia':return (surplus?1.55:1.2)-.58*risk
  }
}

// What a bomb or a Push is worth by its real toll, for a player who knows the
// blast. `toll` counts expected kills, or throws in units of the longest one.
// A shove of a few steps changes nothing.
const SHOVE=60
// Who guards a Queen or a carrier, and how many of them are enough.
const GUARD_RANGE=80,GUARDS=30
const blastValue=(kind,toll,risk)=>kind==='biobomb'
  ?toll/(toll+6)*(2.5+.45*risk):toll/(toll+12)*(1.95-.5*risk)

// Each further pole draws off a stream of viruses. The errands go by their
// worth and by the size of the group each of them needs. `can` tells whether
// the player thinks of a technique now, `blur` how neatly it places a pole.
const FLANK_CREW=SITE_FEEDS+40,PINCER_CREW=220,DECOY_CREW=50
// The distance at which a pole has lost half of its pull, see drift().
const FLAG_REACH=125,LURE=.15
function split(first,options,{m,self,origin,level,foresight,radius,distance,rivals,remaining,can,blur,ward}){
  if(!first)return []
  const chosen=[first.point],extra=[]
  // Every virus feels all poles. One outside the swarm and near the own Queen
  // or flag carrier would lead her away from her guards.
  const pull=p=>1/(1+((p.x-ward.x)**2+(p.y-ward.y)**2)/FLAG_REACH**2)**2
  const lures=p=>ward && distance(p)>6*Math.sqrt(self.count) &&
    pull(p)>LURE*chosen.reduce((sum,q)=>sum+pull(q),0) && can('ward')
  const apart=p=>chosen.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>radius)
  // The imagination weighs a move of the whole swarm. A stream is cheap.
  const worth=o=>o.habit??o.score
  const add=p=>{chosen.push(p);extra.push({x:p.x,y:p.y})}
  const errands=options.filter(o=>['site','item','point','flag','escort'].includes(o.type) && o!==first).sort((a,b)=>worth(b)-worth(a))
  // Now and then a player grabs a second goal without counting its viruses.
  // The weaker, the more often.
  const second=errands.find(o=>apart(o.point))
  if(second && can('slips',self.turns??0)){
    add(second.point)
    return extra
  }
  if(m.mode==='survival')return extra
  let limit=often(m,self.id,'streams',level)
  let crew=self.count
  // One site feeds about 170 viruses. A strong planner sends out only the
  // surplus, a weaker one splits too soon and slows its own growth.
  const reserve=SITE_FEEDS*(.35+.65*foresight)
  const cost={item:14,site:45,point:28,flag:35,escort:35}
  if(first.type==='retreat'){
    if(crew>=DECOY_CREW && rivals.length && can('decoy')){
      const a=Math.atan2(first.point.y-origin.y,first.point.x-origin.x)
      const goal=[1,-1].map(k=>({x:origin.x+Math.cos(a+k*1.9)*1.8*radius,y:origin.y+Math.sin(a+k*1.9)*1.8*radius}))
        .filter(p=>p.x>20&&p.y>20&&p.x<m.w-20&&p.y<m.h-20)
        .map(p=>({...p,gap:even(Math.min(...rivals.map(r=>Math.hypot(r.x-p.x,r.y-p.y))))}))
        .sort((p,q)=>q.gap-p.gap)[0]
      // A second lane draws part of the pursuit away from the main group.
      if(goal)add(blur(goal,'decoy'))
    }
    return extra
  }
  if(first.type==='attack' && crew>=FLANK_CREW && first.value>.3){
    // Close the open side of a weaker swarm, then its other flank.
    // The point is a virus of the rival, or its Queen with a player and a team.
    const r=rivals.find(r=>r.id===(first.point.player??first.point.team))??rivals.find(r=>Math.hypot(r.x-first.point.x,r.y-first.point.y)<2*radius)
    if(r && can('flank')){
      const a=Math.atan2(r.y-origin.y,r.x-origin.x)
      const open=even((m.h/2-r.y)*Math.cos(a)-(m.w/2-r.x)*Math.sin(a))>0?1:-1
      const both=crew>=PINCER_CREW && can('pincer')
      limit=Math.max(limit,both?2:1)
      for(const k of both?[1,-1]:[open]){
        const p=blur({x:r.x+Math.cos(a+k*.9)*1.2*radius,y:r.y+Math.sin(a+k*.9)*1.2*radius},'flank')
        if(extra.length<limit && p.x>0&&p.y>0&&p.x<m.w&&p.y<m.h && apart(p) && !lures(p)){add(p);crew-=50}
      }
    }
  }
  for(const o of errands){
    if(extra.length>=limit)break
    // Viruses beyond the capacity of the first site starve without another.
    const hungry=o.type==='site'?.5*foresight*Math.max(0,Math.min(1,crew/SITE_FEEDS-1)):0
    if(!apart(o.point) || worth(o)+hungry<.5-.35*foresight || o.eta>Math.min(remaining,o.deadline) || o.danger>o.eta)continue
    if(distance(o.point)>radius*(2+3*foresight) && o.type!=='point')continue
    if(crew-cost[o.type]<reserve*(o.type==='item'||o.type==='point'?.35:1))continue
    // Do not feed a small stream to a strong group already waiting there.
    // A bomb and a Push are made for exactly that place.
    if(o.contested && o.type==='item' && !isInstant(o.point.kind) && can('restraint'))continue
    if(lures(o.point))continue
    add(o.point)
    crew-=cost[o.type]
  }
  return extra
}

// The centre leaves the most room for drift. With one front in sight, meet
// it on the near side if we can hold it, or keep a foothold across the zone.
export function zoneRally(m,point,team,radius){
  let dx=0,dy=0,ours=0,theirs=0
  for(const u of m.units){
    const x=u.x-point.x,y=u.y-point.y
    if(x*x+y*y>=radius*radius)continue
    if(m.players[u.team].team===team)ours++
    else{dx+=x;dy+=y;theirs++}
  }
  const d=Math.hypot(dx,dy)
  // Opposite approaches cancel. Never pull the rally outside the ring.
  if(even(d)<=theirs)return {goal:point,threat:theirs>0}
  const k=ZONE_RADIUS*.5*(ours>=theirs?1:-1)/d
  return {goal:{x:point.x+dx*k,y:point.y+dy*k},threat:true}
}

// Keep a growth route open while the main force fights. Spare flags can
// contest a second point without waiting for a full colony to grow first.
function supplyZones(m,self,first,extra,options,radius){
  const limit=often(m,self.id,'fronts',self.level)
  const clear=p=>[first.point,...extra].every(f=>(f.x-p.x)**2+(f.y-p.y)**2>radius*radius)
  if(first.type!=='retreat'&&extra.length<limit){
    const sites=options.filter(o=>o.type==='site'&&o.danger<=o.eta&&o.value>0)
    for(const o of sites.sort((a,b)=>even(b.value)-even(a.value))){
      if(clear(o.point))extra.push({x:o.point.x,y:o.point.y})
      if(extra.length>=limit)break
    }
  }
  for(const point of m.objective.points){
    const {goal,threat}=zoneRally(m,point,self.team,radius)
    const slot=extra.findIndex(f=>f.x===point.x&&f.y===point.y)
    if(first.point===point)first.point=goal
    else if(slot!==-1)extra[slot]=goal
    else if(first.type!=='retreat'&&extra.length<limit&&clear(goal)&&
      (point.team!==self.team||threat||point.contested)&&
      !m.players.some(p=>p!==self&&p.team===self.team&&p.flags.some(f=>(f.x-point.x)**2+(f.y-point.y)**2<ZONE_RADIUS**2))){
      extra.push({x:goal.x,y:goal.y})
    }
  }
}

// Feelings, after KARMA. Losses frighten the cautious and the outnumbered,
// they enrage the bold and the strong. A won fight lifts the spirit. The
// feeling shifts the appetite for risk and cools down within seconds. It
// carries a novice away and hardly touches a Grandmaster. Besides, a colony
// remembers who hurt it and picks that rival first when there is a choice.
// [TESTED: 2026-12-29 · tests/mind.test.mjs, testcases/reports/2026-12-29_200.md]
const EMOTION=[.6,.5,.4,.3,.2,.1,.04]
const NERVE_SECONDS=9,GRUDGE_SECONDS=30,HARD_BLOW=.25,HUNGER_HALF_LIFE=38
function feel(m,self,x,y,appetite,secondsPerTick){
  const old=self.plan?.feelings
  const now={count:self.count,born:self.born,kills:self.kills,tick:m.ticks,nerve:0,
    lostTo:self.lostTo?.slice(),grudge:m.players.map(()=>0)}
  if(!old)return now
  const seconds=(m.ticks-old.tick)*secondsPerTick,exact=v=>Math.round(v*1e4)/1e4
  now.nerve=old.nerve*Math.exp(-seconds/NERVE_SECONDS)
  // Only actual enemy kills create a grudge. Starvation can change nerve
  // but cannot implicate whichever rival happens to be nearest.
  now.grudge=old.grudge.map((g,id)=>{
    const lost=(now.lostTo?.[id]??0)-(old.lostTo?.[id]??0)
    return Math.min(1,exact(g*Math.exp(-seconds/GRUDGE_SECONDS)+lost/(HARD_BLOW*old.count)))
  })
  const starved=old.count*(1-2**(-seconds/HUNGER_HALF_LIFE))
  const blow=Math.max(0,old.count+self.born-old.born-self.count-starved)/(HARD_BLOW*old.count)
  const success=(self.kills-old.kills)/(HARD_BLOW*old.count)
  let rival=null,near=Infinity
  if(blow>.1||success>.1)for(const u of m.units){
    if(m.players[u.team].team===self.team)continue
    const d=(u.x-x)**2+(u.y-y)**2
    if(d<near){near=d;rival=m.players[u.team]}
  }
  if(rival){
    // Anger dominates, fear submits. Boldness and numbers decide which it is.
    const spirit=1.5*appetite+(self.count-rival.count)/(self.count+rival.count)
    now.nerve+=Math.min(1,blow)*Math.max(-1,Math.min(1,2.5*spirit-.15))+Math.min(1,Math.max(0,success-blow))*.5
  }
  now.nerve=exact(Math.max(-1,Math.min(1,now.nerve)))
  return now
}

export function decide(m, radius, cruise, id=1, secondsPerTick=1/60, trace) {
  const self=m.players[id]
  if(!self?.count)return
  const level=self.level,foresight=artOf('foresight',level)
  // Techniques are a matter of practice. A weak player rarely thinks of one
  // and places it roughly, a Grandmaster never misses it. The trace counts
  // the chances and the uses.
  const practice={}
  const can=(name,turn)=>{
    const yes=artDraw(m,id,name,turn)<artOf(name,level),count=practice[name]??=[0,0]
    count[0]++
    if(yes)count[1]++
    return yes
  }
  const blur=(p,name)=>{
    const a=6.28*artDraw(m,id,'lead'),r=.6*radius*(1-artOf(name,level))
    return {x:Math.max(9,Math.min(m.w-9,p.x+r*Math.cos(a))),y:Math.max(9,Math.min(m.h-9,p.y+r*Math.sin(a)))}
  }
  // Four productive sites reduce the need for another. This is a preference,
  // never a ceiling on actual or predicted births.
  const hunger=m.mode==='survival' ? Math.max(-.6,1-self.count/10) : Math.max(0,1-self.count/(4*SITE_FEEDS))
  let x=0,y=0
  for(const u of m.units) if(u.team===id){x+=u.x;y+=u.y}
  x/=self.count; y/=self.count
  const feelings=feel(m,self,x,y,appetite[self.temper-1],secondsPerTick)
  const risk=Math.max(-1,Math.min(1,appetite[self.temper-1]+EMOTION[self.level-1]*feelings.nerve))
  // Revenge needs a choice of rivals.
  const several=m.players.filter(p=>p.count&&p.team!==self.team).length>1
  const revenge=other=>several?feelings.grudge[other]*(.3+.2*risk)*(1.2-foresight):0
  const distance=p=>Math.hypot(p.x-x,p.y-y)
  const enemy=u=>m.players[u.team].team!==self.team
  const intent={last:.25,time:.05,domination:-.15,ctf:-.25,growth:-.5,survival:-1.3,
    hunt:m.queen?.player===id ? .55 : 0}[m.mode]
  const pressure=(theirs,ours=self.count)=>1.8*(ours-theirs)/(ours+theirs)+risk*1.25+(1-hunger)*.9+intent
  const active=m.boosts?.effects
  // Everyone sees the same timers. Early levels give them less weight.
  const awareness=.15+.85*foresight
  // Every second away from a site costs a tenth of the swarm. Strong players
  // know it, so only a real gain pulls them off. The bold need less.
  const pull=m.mode==='survival'?0:SITE_PULL*foresight*(1-.6*risk)
  const left=(team,kind)=>Math.max(0,((active?.[team]?.[kind]?.until??0)-m.ticks)*secondsPerTick)
  const at=(team,kind,travel)=>left(team,kind)>travel
  const eta=d=>{
    const normal=Math.max(0,d)/cruise
    return normal-Math.min(left(id,'rush'),normal/RUSH_FACTOR)*(RUSH_FACTOR-1)*awareness
  }
  const remaining=m.limitSeconds?m.limitSeconds-m.ticks*secondsPerTick:Infinity
  // Everybody can see a site or a pickup blink, not everybody notices. Who
  // misses it, still counts on it. The answer holds for each of them.
  const notices=p=>can('notice',Math.round(7*p.x+p.y))
  // Break ties spatially so even the
  // order in which the markers appeared cannot influence the decision.
  const sites=m.sites.map(s=>s.fading===undefined||notices(s)?s:{x:s.x,y:s.y}).sort((a,b)=>a.x-b.x||a.y-b.y)
  const stays=site=>site.fading===undefined
  // A colony on a growth site multiplies while the attack is on its way, and
  // the attackers starve in open water. Strong players plan for the sizes on
  // arrival, a novice compares the numbers it sees now.
  const resident=[]
  if(foresight)for(const u of m.units)if(sites.some(s=>(u.x-s.x)**2+(u.y-s.y)**2<radius**2))
    resident[u.team]=(resident[u.team]??0)+1
  function onArrival(team,travel){
    const {count}=m.players[team],share=Math.min(resident[team]??0,SITE_FEEDS)/count
    const breeding=share*.095*(at(team,'fertility',0)?STIMULANT_FACTOR:1)+(at(team,'budding',0)?BUDDING_RATE:0)
    const hungry=team===id||share?(1-share)*(at(team,'reserve',0)?0:.018):0
    const change=Math.exp((breeding-hungry)*Math.min(20,Math.max(0,travel)+FIGHT_SECONDS))
    return count*(1+foresight*(change-1))
  }
  function edge(other,travel){
    if(!active)return 0
    const shield=left(id,'immunity')-travel>SHIELD_SECONDS
    const protectedEnemy=at(other,'immunity',travel)
    const threat=protectedEnemy?3.7-risk:0
    // A shield kills on contact. A swarm with Biophobia never lets it touch.
    const repelled=at(other,'phobia',travel)
    const advantage=shield&&!repelled?1.55+1.1*risk:at(id,'berserk',travel)?.34+.23*risk:0
    const resistance=at(other,'berserk',travel)?.38-.27*risk:0
    const separation=repelled?.9-.44*risk:0
    const reinforcements=at(other,'budding',travel)?.4-.2*risk:0
    return awareness*(advantage-threat-resistance-separation-reinforcements)
  }
  const origin={x,y}
  // The own Queen or flag carrier needs company. How much of it is missing?
  const ward=wardOf(m,id)
  let bare=0
  if(ward && self.count>1){
    let guards=-1
    for(const u of m.units)if(u.team===id && (u.x-ward.x)**2+(u.y-ward.y)**2<GUARD_RANGE**2)guards++
    bare=artOf('ward',level)*Math.max(0,1-guards/Math.min(GUARDS,.5*(self.count-1)))
  }
  const rivals=observations(m,id,origin,self.plan,secondsPerTick,cruise)
  const growthDue=readiness(m.sightings?.sites,m.ticks,level)
  const itemDue=active&&!m.boosts.item?readiness(m.sightings?.items,m.ticks,level):0
  const options=[]
  const hostile=m.units.filter(enemy)
  let map
  const water=()=>map??=openWater(m,hostile,radius)
  function consider(p,value,type='hold',details={}){
    const keep=self.flags.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<25)
    const inertia=.12+.28*(1-foresight)**2*Math.sqrt(1-foresight)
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
  // Waiting beside a wall invites a trap. Better planners wait further in.
  const clear=1.12*radius*foresight**2
  const post={x:Math.max(clear,Math.min(m.w-clear,x)),y:Math.max(clear,Math.min(m.h-clear,y))}
  // Survival rewards 1 to 20 viruses. Feed when few, then leave the site in
  // time. A weak planner leaves late and outgrows the limit.
  const few=8,many=12+Math.round(14*(1-foresight))
  if(m.mode==='survival' && self.count>few){
    let quiet=post
    const near=sites.find(s=>Math.hypot(s.x-post.x,s.y-post.y)<1.7*radius)
    if(near && can('quiet')){
      const a=Math.atan2(post.y-near.y,post.x-near.x)
      let best=-Infinity
      for(let i=0;i<16;i++){
        const p={x:near.x+Math.cos(a+i*Math.PI/8)*1.9*radius,y:near.y+Math.sin(a+i*Math.PI/8)*1.9*radius}
        if(p.x<radius*.5||p.x>m.w-radius*.5||p.y<radius*.5||p.y>m.h-radius*.5||sites.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<1.6*radius))continue
        const v=even(water()(p,distance(p))-distance(p)/(6*radius))
        if(v>best){best=v;quiet=p}
      }
    }
    // Leaving a site in time comes first. Elsewhere a useful pickup may win.
    consider(quiet,near && self.count>=many?1.9:.85)
  }else if(risk<0 || remaining<30)consider(post,.08)
  // Expect the next site or pickup in the middle. The pull grows with the
  // memory of the player and with the time since the last arrival.
  const due=Math.max(growthDue,itemDue)
  if(!sites.length && !m.boosts?.item && due>0 && m.mode!=='survival'){
    const centre={x:m.w/2,y:m.h/2}
    consider(centre,due*Math.min(1,4*due)*(.86-.48*risk),'stage')
  }
  // Who trails in Hunt cannot win by killing the last rivals, the match would
  // end on the board as it stands. Step aside from them and from the food next
  // to them, then come back for the harvest.
  let herding=0,harvest=0,pasture=null
  if(m.queen && can('herding')){
    const board={}
    for(const p of m.players)board[p.team]=(board[p.team]??0)+p.huntScore
    const best=Math.max(...Object.keys(board).filter(t=>Number(t)!==self.team).map(t=>board[t]))
    const hunter=m.queen.team===self.team,need=best-board[self.team]
    const short=preyShortage(need,hostile.length,self.count,remaining,hunter)
    herding=artOf('herding',level)*short
    // Enough of them for the win. Strike before the Queen falls or they
    // outgrow the swarm.
    if(need>=0 && !short && self.count>1.3*hostile.length)harvest=artOf('herding',level)
    if(herding>0 && hostile.length){
      const herd={x:hostile.reduce((n,u)=>n+u.x,0)/hostile.length,y:hostile.reduce((n,u)=>n+u.y,0)/hostile.length}
      const gap=p=>Math.hypot(p.x-herd.x,p.y-herd.y)
      pasture=sites.slice().sort((a,b)=>gap(a)-gap(b))[0]
      const food=pasture??herd
      const berth=2.2*radius+6*Math.sqrt(self.count)
      let aside=post,most=-Infinity
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12,p={x:x+berth*Math.cos(a)*(i%2?.6:1.2),y:y+berth*Math.sin(a)*(i%2?.6:1.2)}
        if(p.x<radius||p.x>m.w-radius||p.y<radius||p.y>m.h-radius)continue
        const v=even(Math.min(berth,gap(p))+Math.min(berth,Math.hypot(p.x-food.x,p.y-food.y))-.1*distance(p))
        if(v>most){most=v;aside=p}
      }
      consider(aside,.6+1.4*herding,'aside')
    }
  }
  for(const u of closest)if(u){
    const d=distance(u)
    const travel=eta(d-radius)
    const danger=at(u.team,'immunity',travel)
    // Biophobia drives rivals away before contact. It wins ground, not kills.
    const chase=at(id,'phobia',travel)?-1.2*awareness:0
    const attack=pressure(onArrival(u.team,travel),onArrival(id,travel))+edge(u.team,travel)+chase+revenge(u.team)-3*herding+2*harvest
    const wary=danger && can('caution')
    if(wary)consider(post,.1)
    const rival=rivals.find(r=>r.id===u.team)
    const aim=rival?.aim
    // The further a rival is seen moving, the more the attack goes where it
    // will be. Below fifteen units the shift fades out evenly.
    const lead=aim?artOf('lead',level)*Math.min(1,Math.hypot(aim.x-rival.x,aim.y-rival.y)/15):0
    const intercept=lead && d>radius*1.5
      ? {x:u.x+(aim.x-u.x)*lead,y:u.y+(aim.y-u.y)*lead,team:u.team}:u
    consider(intercept,attack,'attack',{danger:left(u.team,'immunity')})
    if(d<radius*(2-risk) && (attack<0 || wary)){
      const point=retreatPoint(m,origin,u,radius*(1-risk),radius,hostile,water,rivals,foresight,artOf('glide',level),self.plan?.path?.[0])
      consider(point,.45-attack*.45,'retreat')
    }
  }
  // Area effects need an enemy near the pickup, which may be on the
  // far side of the nearest swarm.
  const item=m.boosts?.item
  if(item){
    const travel=eta(distance(item)-PICKUP_RADIUS)
    const lasts=(item.until-m.ticks)*secondsPerTick
    // Every pickup lies equally long, and at the end it blinks. Who keeps no eye
    // on that counts on it as if it stayed.
    const budget=Math.min(remaining,notices(item)?lasts:Infinity)
    // Poor planners underestimate the trip. The best reserve a margin
    // for the turn and spread of the swarm before committing.
    if(travel*(.7+.55*foresight)<budget){
      let nearby=0,exposed=0,toll=0
      const instant=isInstant(item.kind),blast=instant?artOf('blast',level):0
      // The crowd moves on until the swarm arrives.
      const shift=[]
      for(const r of rivals)shift[r.id]={x:blast*(r.aim.x-r.x),y:blast*(r.aim.y-r.y)}
      for(const u of m.units)if(enemy(u)){
        const open=!at(u.team,'immunity',travel)
        if((u.x-item.x)**2+(u.y-item.y)**2<blastRadius(item.kind)**2){
          nearby++
          if(open)exposed++
        }
        if(!instant)continue
        const s=shift[u.team],d=Math.sqrt((u.x+s.x-item.x)**2+(u.y+s.y-item.y)**2)
        toll+=item.kind==='wave'?Math.max(0,throwAt('wave',d)-SHOVE)/(BLASTS.wave.throws-SHOVE):open?bombKills(d):0
      }
      const onward=Math.min(...sites.filter(stays).map(s=>eta(Math.hypot(s.x-item.x,s.y-item.y)-radius)))
      const hasSite=onward<BOOST_SECONDS && travel+onward<remaining
      const rough=pickupValue(item.kind,m.mode,risk,hunger,nearby,exposed,hasSite)
      const payoff=instant?rough+blast*(blastValue(item.kind,toll,risk)-rough):rough
      const stacked=left(id,item.kind)>travel
      const wasted=stacked&&left(id,item.kind)>=remaining
      // A long detour can cost a producing site. Experienced farmers
      // value that lost growth most. A shielded rival can block the route.
      const leaving=sites.some(s=>stays(s) && distance(s)<=radius && Math.hypot(s.x-item.x,s.y-item.y)>radius)
      const lostGrowth=leaving && m.mode!=='survival'
        ? foresight*Math.min(1,travel/10)*((m.mode==='growth'||m.mode==='time'?.55:.32)-risk*.18) : 0
      const danger=nearby>exposed && !at(id,'immunity',travel) ? foresight*(1-risk*.4) : 0
      const value=1.05+awareness*(payoff-1.05+(nearby?risk*.26:0)-(stacked?.24:0))-lostGrowth-danger
      // A useful pickup on the way to a site keeps most of its growth.
      const detour=payoff>1&&hasSite?pull*Math.max(0,1-(travel+onward)/DETOUR_SECONDS):0
      const race=predicted(item).some(r=>Math.hypot(r.x-item.x,r.y-item.y)<distance(item))
      // A beginner takes whatever glitters.
      if((payoff>0 && !wasted) || !can('thrift'))
        consider(item,value+detour-(race?foresight*(.52-.38*risk):0),'item',
          {eta:travel,deadline:budget,contested:nearby>0||race})
    }
  }
  // A rival heads for a bomb beside the swarm and is nearer to it. Step out of
  // its reach in time.
  const heading=item?.kind==='biobomb' && !left(id,'immunity') &&
    rivals.some(r=>Math.hypot(r.aim.x-item.x,r.aim.y-item.y)<Math.hypot(r.x-item.x,r.y-item.y)-1)
  if(heading){
    let first=Infinity,own=Infinity,hit=0
    for(const u of m.units){
      const d=Math.sqrt((u.x-item.x)**2+(u.y-item.y)**2)
      if(u.team===id){own=Math.min(own,d);hit+=bombKills(d)}
      else if(enemy(u))first=Math.min(first,d)
    }
    if(first<own && first<BOMB_RADIUS && hit>2 && can('blast')){
      const d=distance(item),berth=BOMB_RADIUS+7*Math.sqrt(self.count),k=berth/Math.max(1,d)
      const aside={x:Math.max(clear,Math.min(m.w-clear,item.x+(x-item.x)*k)),y:Math.max(clear,Math.min(m.h-clear,item.y+(y-item.y)*k))}
      consider(aside,.35+1.8*hit/(hit+8),'aside')
    }
  }
  for(const site of sites){
    const travel=eta(distance(site)-radius)
    // Nobody sets out for a site that goes out on the way.
    if(travel>=site.fading)continue
    let opponents=0,enemySize=0,seen=0,opposition=0,residents=0,danger=0,repelled=false,defenders=0
    for(const u of m.units)if((u.x-site.x)**2+(u.y-site.y)**2<radius**2){
      if(u.team===id)residents++
      if(!enemy(u))continue
      opponents++
      danger=Math.max(danger,left(u.team,'immunity'))
      if(!(seen & (1<<u.team))){
        enemySize+=onArrival(u.team,travel)
        repelled||=at(u.team,'phobia',travel)
        defenders+=m.players[u.team].count
        opposition=Math.min(opposition,edge(u.team,travel))
        if(at(u.team,'fertility',travel))opposition+=risk*awareness*.4
      }
      seen|=1<<u.team
    }
    const afterTravel=Math.min(remaining,site.fading??Infinity)-travel
    const useful=1-foresight*(1-Math.max(0,Math.min(1,afterTravel/7)))
    const growth=(.16+hunger+pull)*useful
    const contest=Math.min(1,opponents/Math.max(1,enemySize*.2))
    // Long trips expose the colony to hunger before the first birth.
    const cost=foresight*Math.max(0,travel-left(id,'reserve'))*.022
    const farm=at(id,'fertility',travel)&&m.mode!=='survival'?.68-.35*risk:0
    const incoming=predicted(site).length?foresight*(.42*risk-.17):0
    const flexibility=(itemDue+growthDue)*foresight*Math.min(1,travel/18)*.12
    // With Biophobia even a small swarm walks in and the defenders bounce off.
    // Immunity clears the site as well, unless a defender shares it. Neither
    // works against Biophobia, and both need time left after the arrival.
    // Taking the birthplace of a rival is worth more than a free one.
    const evict=opponents>0 && !repelled && (
      left(id,'phobia')-travel>EVICT_SECONDS*defenders/self.count ||
      left(id,'immunity')-travel>SHIELD_SECONDS && danger<=travel)
    const ours=evict||!opponents
    const defend=ours && at(id,'phobia',travel)?.56-.4*risk:0
    const shelter=ours && at(id,'immunity',travel)?Math.max(0,-risk):0
    const dispute=evict ? awareness*1.35+(1-awareness)*(pressure(enemySize)-.44)
      : contest*(pressure(enemySize,onArrival(id,travel))-.44+opposition)
    const value=growth-cost+awareness*(farm+defend+shelter)+dispute
    const diet=m.mode==='survival'?(self.count<=few?1:self.count>=many?-1.5:0):0
    // A swarm of several times their number needs that meal less than they do.
    const graze=site===pasture?2.2*herding*Math.max(0,Math.min(1,self.count/Math.max(1,hostile.length)-2)):0
    consider(site,value+incoming-flexibility+diet-graze,'site',{residents,danger})
  }
  // Call the swarm and the own Queen or carrier together. Both walk, so they
  // meet between them, nearer to the swarm. Any goal that she would reach
  // before the swarm can wait.
  function regroup(value){
    for(const o of options){
      const ahead=distance(o.point)-Math.hypot(o.point.x-ward.x,o.point.y-ward.y)
      o.score-=1.5*bare*Math.max(0,Math.min(1,ahead/150))
    }
    consider({x:ward.x+.6*(x-ward.x),y:ward.y+.6*(y-ward.y)},value+2.2*bare,'escort')
  }
  const objective=m.objective
  // The first crown is available to every colony, even without boosts.
  if(m.dna)consider(m.dna,2.4+.5*foresight,'dna',{eta:eta(distance(m.dna)-PICKUP_RADIUS),contested:true})
  if(m.queen){
    const q=m.queen
    if(q.team!==self.team){
      const danger=left(q.player,'immunity')
      const rebuild=self.count<45&&sites.length
      const theirs=m.players[q.player].count
      // Rushing the Queen with a smaller swarm only feeds her Hunter.
      const outnumbered=Math.max(0,(theirs-self.count)/(theirs+self.count))
      consider(q,1.65+risk*.32-(rebuild?.9:0)-3*foresight*outnumbered-(danger>eta(distance(q))?foresight:0),'attack',{danger})
    }else if(q.player!==id){
      consider(q,1.3,'escort')
    }else if(bare>.1)regroup(1)
  }
  if(objective?.points){
    // Let allies take different routes. A zone stays captured when vacated.
    const allies=m.players.filter(p=>p.team===self.team && p.count)
    for(const point of objective.points){
      const travel=eta(distance(point)-ZONE_RADIUS)
      const owned=point.team===self.team
      const reserved=allies.some(p=>p!==self&&p.flags.some(f=>Math.hypot(f.x-point.x,f.y-point.y)<28))
      const incoming=rivals.some(r=>Math.hypot(r.aim.x-point.x,r.aim.y-point.y)<radius)
      const urgency=!owned && point.team!==null && objective.scores[point.team]>=objective.target-15
      // A zone keeps paying without its viruses. Strong players leave it for
      // the next goal and come back when a rival starts to take it. Novices
      // idle there and walk off a capture they have almost finished.
      const threatened=point.contested || point.claimant!==null && point.claimant!==self.team
      const held=(1-foresight)*.52+foresight*(threatened?1.4+.4*point.progress:incoming?.9:0)
      const taking=point.claimant===self.team?point.progress:0
      const value=owned?held:1.57+risk*.24+(urgency?.6:0)+foresight*.5*taking
      const stay=owned?1:((point.team===null?1:2)-taking)*CLAIM_TICKS*secondsPerTick
      const rebuild=self.count<60&&sites.length&&!urgency?.95:0
      consider(point,value-rebuild-(reserved?.65:0),'point',{eta:travel,stay})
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
      if(bare>.1)regroup(1.16)
      else consider(f,1.16,'escort')
    }
  }
  // The score so far is a habit, quick and rough. Every player also plays its
  // options forward and lets the outcome correct the habit. A novice sees a
  // blink ahead and hardly believes it, a Grandmaster twenty seconds.
  const future=foresee(m,id,options,{sites,level,radius,cruise,left,risk,herding})
  if(future)options.forEach((o,i)=>{o.habit=o.score;o.foresight=future.gain[i];o.score+=future.gain[i]})
  // Events change a plan, the clock does not. Until something visible happens
  // a strong player stays with the goal it has chosen.
  const {plan:old}=self,goal=old?.path?.[0]
  const situation=JSON.stringify([sites.map(s=>[s.x,s.y,stays(s)]),m.boosts?.item?.kind,active?.map(e=>Object.keys(e)),m.queen?.player,
    m.objective?.points?.map(p=>[p.team,p.contested,p.claimant]),m.objective?.flag?.team])
  const strength=self.count/Math.max(1,m.players.reduce((n,p)=>p.team===self.team?n:n+p.count,0))
  const steady=goal && old.situation===situation && Math.abs(Math.log(strength/old.strength))<.25
  if(steady && goal.type!=='retreat')for(const o of options)
    if(o.type===goal.type && (o.type==='attack'?(o.point.player??o.point.team)===goal.rival:Math.hypot(o.point.x-goal.x,o.point.y-goal.y)<25))
      o.score+=RESOLVE*foresight
  const route=routePlan(options,{m,id,origin,level,risk,remaining,radius,cruise,left:kind=>left(id,kind)})
  const extra=split(route.path[0],options,{m,self,origin,level,foresight,radius,distance,rivals,remaining,can,blur,ward})
  if(objective?.points&&route.path[0])supplyZones(m,self,route.path[0],extra,options,radius)
  // A large swarm hunts with a stream and keeps the own Queen or carrier at
  // home. Without a pole of her own she would lead the stream, since a pole far
  // away pulls everybody alike.
  if(ward && self.count>=120 && route.path[0]){
    const poles=[route.path[0].point,...extra],pull=p=>1/(1+((p.x-ward.x)**2+(p.y-ward.y)**2)/FLAG_REACH**2)**2
    let out=0,all=0
    for(const p of poles){all+=pull(p);if(distance(p)>6*Math.sqrt(self.count))out+=pull(p)}
    const prey=hostile.reduce((n,u)=>n+((u.x-poles[0].x)**2+(u.y-poles[0].y)**2<(2*radius)**2),0)
    if(out>.25*all && self.count>3*prey && can('ward')){
      const k=Math.min(1,60/Math.max(1,distance(ward)))
      const beside={x:ward.x+k*(x-ward.x),y:ward.y+k*(y-ward.y)}
      // A second flag within reach of another one would take that one away.
      if(poles.every(p=>Math.hypot(p.x-beside.x,p.y-beside.y)>30))extra.push(beside)
    }
  }
  // The trace explains the decision to tools/ai-log.mjs. The game reads only
  // the extra poles and the first step of the path.
  if(trace)Object.assign(trace,{tick:m.ticks,feelings,practice,situation,strength:steady?old.strength:strength,rivals,growthDue,itemDue,extra,options,
    expect:future&&{horizon:future.seconds,seconds:future.elapsed[options.indexOf(route.path[0])],until:future.until,count:future.count[options.indexOf(route.path[0])]},
    path:route.path.map(({type,point})=>({type,x:point.x,y:point.y,rival:type==='attack'?point.player??point.team:undefined}))})
  return route.path[0]?.point
}
