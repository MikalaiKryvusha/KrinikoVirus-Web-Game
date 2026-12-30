import { RUSH_FACTOR, BOOST_SECONDS, STIMULANT_FACTOR, BUDDING_RATE, PICKUP_RADIUS, BOMB_RADIUS, bombKills, isInstant, throwAt } from './boostrules.js'
import { CLAIM_TICKS, ZONE_RADIUS, TICKS_PER_SECOND } from './objectives.js'
import { artOf } from './skills.js'
import { even } from './strategy.js'

// The imagination of a computer player. Instead of adding up preferences it
// plays each candidate forward with the rules of the game and compares how
// the match would stand. The idea of aims comes from KARMA: a move is worth
// what it does for the way to win, see plans/14_epic12_phases.md.
//
// Whole groups move, not single viruses. Everything here is public: places,
// sizes, planted flags, running boosts, the score. No random stream is read.
// [TESTED: 2026-12-29 · tests/mind.test.mjs, testcases/reports/2026-12-29_200.md]
const STEP_SECONDS=.5
// Fitted to 850 moments of real matches, played on for 20 seconds with the
// flags frozen. See testcases/reports/2026-12-29_200.md.
const BIRTH=.1,HUNGER=Math.LN2/38
// An even fight stays at the front, where both sides fall. A shielded swarm
// runs through the crowd and kills three times as fast.
const FIGHT_RATE=.3,SHIELD_RATE=.9,FIGHT_EDGE=2.5
const PUSH=45
const QUIET_SECONDS=7,QUIET_SHARE=.7
const MOST_GROUPS=4
const ANSWER=.5,ANSWER_COST=1.2
// Beyond any difference in size a colony can have.
const DECIDED=20
// The rules count up to twenty. Imagined sizes are averages, so stay below.
const SMALL_COLONY=17
const CLAIM_SECONDS=CLAIM_TICKS/TICKS_PER_SECOND
const SITE_LASTS=50
const CROWN_WORTH=.7
// The odds of a Hunt that is over, and how little imagined points are trusted.
const SETTLED=8,SURE=.25

const swarmRadius=n=>6*Math.sqrt(n)
const within=v=>Math.max(0,Math.min(1,v))

// In Hunt only the viruses of the rivals are worth points, and the match ends
// with the last of them. How badly does a trailing colony need more of them,
// from 0 to 1? `need` is the gap on the board, `rest` the seconds left. A
// kill closes the gap and takes one prey, so the answer holds during a raid.
// The Queen can fall in a raid and kills stop paying for a while, so ask for
// a fifth more. Without the Queen the first half of a raid only wins her. A
// rival that nears the own size is no prey any more.
// [TESTED: 2026-12-29 · tests/mind.test.mjs, 48 scenes in bugs/65_DONE_hunt_strangle.md]
export function preyShortage(need,prey,own,rest,hunter){
  if(need<0||own<=0)return 0
  return within(((hunter?1.2:2.2)*need+7-prey)/10)*within(2-2.6*prey/own)*within(rest/12)
}

// How good are the odds of a team in Hunt? A logarithm, 0 is even, 2 is seven to
// one. Every rival team counts for itself: the largest one, the leader on the
// board, even when it has died out and nobody can hunt it any more, and all of
// them together as prey. Fitted to the snapshots of real matches of two to four
// strong players, see bugs/68_hunt_last_prey.md. The owner asked on 30 December
// 2026, 00:38, to tell teams and players apart.
// [TESTED: 2026-12-30 · tests/mind.test.mjs, bugs/68_hunt_last_prey.md]
const ODDS={one:-.24,herd:.67,rival:-.35,chief:.22,lead:1.14,leadLate:1.46,crown:.56,short:-.41,shortLate:-.26,herdLate:-1.16,alone:.29}
const DEAD_ODDS={one:-3.57,lead:1.4,leadLate:3.32}
const limit=(v,most)=>Math.max(-most,Math.min(most,v))
export function huntOdds({size,points,rivals,crown,rest}){
  const prey=rivals.reduce((n,r)=>n+r.size,0),largest=Math.max(...rivals.map(r=>r.size))
  const best=Math.max(...rivals.map(r=>r.points)),chief=Math.max(...rivals.filter(r=>r.points===best).map(r=>r.size))
  const lead=points-best,late=1/(1+Math.max(0,rest)/40),over=other=>Math.log((size+6)/(other+6))
  const margin=limit(lead/(20+.5*(size+prey)),3),close=late*limit(lead/12,3)
  // The dead cannot score, but the board keeps their points.
  if(size<1)return DEAD_ODDS.one+DEAD_ODDS.lead*margin+DEAD_ODDS.leadLate*close
  const short=limit(Math.max(0,-lead-prey)/(20+prey),3)
  return ODDS.one+ODDS.herd*over(prey)+ODDS.rival*over(largest)+ODDS.chief*over(chief)+ODDS.lead*margin+ODDS.leadLate*close
    +ODDS.crown*crown*Math.min(1,Math.max(0,rest)/30)+ODDS.short*short+ODDS.shortLate*late*short+ODDS.herdLate*late*over(prey)
    +ODDS.alone*(rivals.filter(r=>r.size>=1).length===1?1:0)
}

const span=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2)

// The one virus of a colony that matters more than the others, the Queen or the
// carrier of the white flag. Everybody sees where it is.
export function wardOf(m,id){
  if(m.queen)return m.queen.player===id?m.queen:null
  const flag=m.objective?.flag
  return flag&&flag.player===id?flag:null
}
// Its nearest companions, and how far from the swarm it counts as alone.
const COMPANY=60,STRAY=40

// Split each colony by the flag every virus is nearest to. A Queen or a carrier
// who strayed from the swarm makes a group of her own with her companions.
export function groupsOf(m){
  const groups=[]
  for(const p of m.players){
    if(!p.count)continue
    const aims=p.flags.length?p.flags:[null]
    const own=aims.map(f=>({player:p.id,team:p.team,n:0,x:0,y:0,aim:f&&{x:f.x,y:f.y}}))
    for(const u of m.units){
      if(u.team!==p.id)continue
      let best=0,near=Infinity
      if(own.length>1)for(let i=0;i<aims.length;i++){
        const d=(aims[i].x-u.x)**2+(aims[i].y-u.y)**2
        if(d<near){near=d;best=i}
      }
      const g=own[best]
      g.n++;g.x+=u.x;g.y+=u.y
    }
    const filled=own.filter(g=>g.n)
    for(const g of filled){g.x/=g.n;g.y/=g.n}
    // A few large groups tell the story. Fold the rest into their neighbours,
    // so ten flags cost no more thought than four.
    filled.sort((a,b)=>b.n-a.n||a.x-b.x||a.y-b.y)
    for(const g of filled.splice(MOST_GROUPS)){
      const host=filled.reduce((a,b)=>span(b,g)<span(a,g)?b:a),n=host.n+g.n
      host.x=(host.x*host.n+g.x*g.n)/n;host.y=(host.y*host.n+g.y*g.n)/n;host.n=n
    }
    const ward=wardOf(m,p.id)
    if(ward){
      const off=g=>span(g,ward)-swarmRadius(g.n),home=filled.reduce((a,b)=>off(b)<off(a)?b:a)
      if(off(home)<=STRAY)home.ward=true
      else{
        const n=Math.min(home.n-1,m.units.reduce((k,u)=>k+(u.team===p.id&&(u.x-ward.x)**2+(u.y-ward.y)**2<COMPANY**2),0))
        if(n<1)home.ward=true
        else{
          home.n-=n
          filled.push({player:p.id,team:p.team,n,x:ward.x,y:ward.y,aim:home.aim,ward:true})
        }
      }
    }
    groups.push(...filled)
  }
  return groups
}

// Play one plan forward. `route` holds the destinations of the thinking
// colony, `reply` the assumed behaviour of the rivals.
export function imagine(world,route,reply){
  const {m,sites=m.sites,id,seconds,radius,cruise,left,risk,clarity=1,blast=1,quiet=QUIET_SECONDS}=world
  const groups=world.groups.map(g=>({...g,crown:0}))
  const team=m.players[id].team,o=m.objective
  const count=m.players.map(p=>p.count),kills=m.players.map(()=>0),born=m.players.map(()=>0)
  const points=o?.points?.map(p=>({...p,claim:p.progress*CLAIM_SECONDS}))
  const flag=o?.flag&&{x:o.flag.x,y:o.flag.y,player:o.flag.player}
  const gained={},calm=m.players.map(()=>0)
  let elapsed=0
  // Nobody knows which virus of a swarm falls next, so the Queen is a matter of
  // odds. Each loss of her group hands a part of the role to the one who dealt
  // it. Alone she falls with her few companions.
  const hunted=m.players.map(()=>0),role=m.players.map(p=>p.id===m.queen?.player?1:0)
  const largest=player=>groups.reduce((a,g)=>g.player===player&&g.n&&(!a||g.n>a.n)?g:a,null)
  let keeper=groups.find(g=>g.ward)??largest(m.queen?.player??flag?.player)
  if(m.queen&&keeper)keeper.crown=1
  const pass=(from,to,lost,size)=>{
    const part=from.crown*Math.min(1,lost/Math.max(1,size))
    if(!part)return
    from.crown-=part;role[from.player]-=part
    to.crown+=part;role[to.player]+=part
  }
  let leg=0,wait=0,mine=null
  // A weak player sees the future as people do. It counts on births, forgets
  // the hunger, hopes to come out of a fight unhurt and overlooks the timers.
  const has=(player,kind,t)=>left(player,kind)*clarity>t || player===id && mine?.kind===kind && t<mine.until
  // A bomb kills a share of the exposed groups, less towards its edge, then the
  // front throws everybody who does not belong to the owner. A weak player
  // hardly counts on either.
  let loose=isInstant(m.boosts?.item?.kind)?m.boosts.item:null,spent=false
  const goOff=(at,owner,t)=>{
    const side=m.players[owner].team
    loose=null;spent=true
    for(const g of groups)if(g.team!==side&&g.n){
      const d=span(g,at),r=swarmRadius(g.n)
      if(at.kind==='biobomb'&&!has(g.player,'immunity',t)){
        const small=Math.min(r,BOMB_RADIUS)
        const caught=g.n*within((BOMB_RADIUS+r-d)/(2*small))*Math.min(1,(BOMB_RADIUS/Math.max(1,r))**2)
        // Two thirds of the radius is the average distance within a disc.
        const lost=blast*caught*bombKills(Math.min(.85*BOMB_RADIUS,Math.sqrt(d*d+(small*2/3)**2)))
        if(m.queen){hunted[owner]+=lost*role[owner];pass(g,largest(owner)??g,lost,g.n)}
        g.n-=lost;kills[owner]+=lost
      }
      const far=blast*throwAt(at.kind,d)/Math.max(1,d)
      g.x=Math.max(8,Math.min(m.w-8,g.x+(g.x-at.x)*far))
      g.y=Math.max(8,Math.min(m.h-8,g.y+(g.y-at.y)*far))
    }
  }
  // Like a quiescence search in chess. Never stop in the middle of a fight or
  // on the last second of a shield, look on until the swarms part.
  let contact=false
  let decided=null
  while(decided===null && (elapsed<seconds || contact&&elapsed<seconds+quiet)){
    const t=elapsed
    const dt=Math.min(STEP_SECONDS,(t<seconds?seconds:seconds+quiet)-t)
    // The main group follows the route. Smaller ones close in behind it.
    const lead=groups.reduce((a,g)=>g.player===id&&(!a||g.n>a.n)?g:a,null)
    if(!lead)break
    // Without a route everybody keeps to the planted flags.
    const stop=route?.[Math.min(leg,route.length-1)]
    const target=!stop||stop.follow===undefined?stop:groups.find(g=>g.player===stop.follow&&g.n>1)??stop
    // The edge of the swarm touches a pickup or a zone long before its centre.
    if(target && span(lead,target)-(stop.reach?.85*swarmRadius(lead.n):0)<(stop.reach??18)){
      wait+=dt
      // A bomb or a Push works once. After a rival has set it off, the own
      // swarm finds nothing there.
      if(stop.kind&&!mine&&!(spent&&isInstant(stop.kind))){
        mine={kind:stop.kind,until:t+BOOST_SECONDS}
        if(isInstant(stop.kind))goOff(stop,id,t)
      }
      if(wait>=(stop.stay??0) && leg<route.length-1){leg++;wait=0}
    }
    // A rival that walks over a loose bomb or Push sets it off as well.
    if(loose&&loose.until>m.ticks+t*TICKS_PER_SECOND){
      const taker=groups.find(g=>g.team!==team&&g.n>=1&&span(g,loose)-.85*swarmRadius(g.n)<PICKUP_RADIUS)
      if(taker)goOff(loose,taker.player,t)
    }
    for(const g of groups){
      let aim=g.aim
      if(g.player===id)aim=target??aim
      else if(reply && g.team!==team){
        // A careful rival heads for the nearest food, a stronger one attacks.
        const strong=count[g.player]>1.15*count[id]
        aim=strong&&span(g,lead)<260?lead:g.food??aim
      }
      if(!aim)continue
      const d=span(g,aim)
      if(d<4)continue
      const step=Math.min(d,cruise*(has(g.player,'rush',t)?RUSH_FACTOR:1)*.9*dt)
      g.x+=(aim.x-g.x)/d*step
      g.y+=(aim.y-g.y)/d*step
    }
    // Back in the swarm the Queen or the carrier is one of many again.
    if(keeper?.n&&keeper.ward){
      const host=largest(keeper.player)
      if(host!==keeper&&span(host,keeper)<swarmRadius(host.n)){
        host.n+=keeper.n;host.crown+=keeper.crown;host.ward=true
        keeper.n=keeper.crown=0
        keeper=host
      }
    }
    // Growth on the sites, hunger everywhere else.
    const life=Math.exp(-t/SITE_LASTS)
    for(const g of groups){
      const r=swarmRadius(g.n)
      let fed=0
      for(const s of sites){
        const d=span(g,s),reach=Math.max(0,Math.min(1,(radius+r-d)/(2*Math.min(radius,r))))
        // Everybody sees a site blink and knows when it goes.
        const lasts=s.fading===undefined?life:Number(t<s.fading)
        fed=Math.max(fed,reach*Math.min(1,(radius/r)**2)*lasts)
      }
      const rate=fed*BIRTH*(has(g.player,'fertility',t)?STIMULANT_FACTOR:1)+(has(g.player,'budding',t)?BUDDING_RATE:0)
      const births=count[g.player]>=m.capacity?0:g.n*rate*dt
      const hungry=has(g.player,'reserve',t)?0:g.n*(1-fed)*HUNGER*dt*(g.player===id?clarity:1)
      g.n+=births-hungry
      born[g.player]+=births
    }
    // Contact costs both sides the same, unless a shield or fear forbids it.
    contact=false
    for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
      const a=groups[i],b=groups[j]
      if(a.team===b.team||a.n<.5||b.n<.5)continue
      const d=span(a,b),ra=swarmRadius(a.n),rb=swarmRadius(b.n),depth=ra+rb-d
      const fearA=has(a.player,'phobia',t),fearB=has(b.player,'phobia',t)
      if(fearA||fearB){
        // One side with Biophobia drives the other away, two hold their ground.
        const near=depth+44
        if(near<=0)continue
        contact||=a.team===team||b.team===team
        const [mover,rock]=fearA&&fearB?(span(a,a.aim??a)>span(b,b.aim??b)?[a,b]:[b,a]):fearA?[b,a]:[a,b]
        const push=PUSH*dt*Math.min(1,near/40)
        mover.x+=(mover.x-rock.x)/Math.max(1,d)*push
        mover.y+=(mover.y-rock.y)/Math.max(1,d)*push
        continue
      }
      if(depth<=0)continue
      contact||=a.team===team||b.team===team
      const front=Math.min(1,depth/Math.min(ra,rb))
      const safeA=has(a.player,'immunity',t),safeB=has(b.player,'immunity',t)
      const pace=safeA===safeB?FIGHT_RATE:SHIELD_RATE
      const clash=Math.min(a.n,b.n,(pace*Math.min(a.n,b.n)+FIGHT_EDGE)*front*dt)
      const pain=player=>player===id?.3+.7*clarity:1
      const lossA=safeA?0:clash*(has(a.player,'berserk',t)?.8:1)*pain(a.player)
      const lossB=safeB?0:clash*(has(b.player,'berserk',t)?.8:1)*pain(b.player)
      if(m.queen){
        hunted[a.player]+=lossB*role[a.player];hunted[b.player]+=lossA*role[b.player]
        pass(a,b,lossA,a.n);pass(b,a,lossB,b.n)
      }
      a.n-=lossA;b.n-=lossB
      kills[a.player]+=lossB;kills[b.player]+=lossA
    }
    count.fill(0)
    for(const g of groups){
      if(g.n<.5){
        // The last of a group hands on what is left of the role.
        const heir=g.crown&&largest(g.player)
        if(heir&&heir!==g){heir.crown+=g.crown;g.crown=0}
        g.n=0
      }
      count[g.player]+=g.n
    }
    // Survival pays for the time a colony spends small and alive.
    if(m.mode==='survival')for(const p of m.players)if(count[p.id]>=1){
      // Multiply. Browsers compute a fourth power each in their own way.
      const ease=Math.min(1,(SMALL_COLONY/count[p.id])**2)
      calm[p.id]+=dt*ease*ease
    }
    elapsed+=dt
    if(points){
      for(const p of points){
        // A zone cannot serve a team that has died out.
        if(p.team!==null&&!m.players.some(q=>q.team===p.team&&count[q.id])){p.team=p.claimant=null;p.claim=0}
        let who=null,shared=false
        for(const g of groups)if(g.n&&span(g,p)<ZONE_RADIUS+.8*swarmRadius(g.n)){
          if(who!==null&&who!==g.team)shared=true
          who=g.team
        }
        if(!shared&&who!==null&&who!==p.team){
          if(p.claimant!==who){p.claimant=who;p.claim=0}
          p.claim+=dt
          if(p.claim>=CLAIM_SECONDS){p.team=p.team===null?who:null;p.claim=0}
        }else if(!shared)p.claim=Math.max(0,p.claim-dt)
        if(!shared&&p.team!==null)gained[p.team]=(gained[p.team]??0)+dt
      }
    }else if(flag){
      // The flag travels with the group of its carrier and falls with it.
      if(flag.player!==null&&keeper?.n){flag.x=keeper.x;flag.y=keeper.y}
      else{
        flag.player=null
        let near=16
        for(const g of groups)if(g.n){const d=span(g,flag)-swarmRadius(g.n);if(d<near){near=d;flag.player=g.player;keeper=g}}
      }
      if(flag.player!==null){const side=m.players[flag.player].team;gained[side]=(gained[side]??0)+dt}
    }
    // The race ends on the target, whatever the sizes are.
    if(o){
      const ahead=Object.keys(gained).filter(t=>o.scores[t]+gained[t]>=o.target).sort((a,b)=>o.scores[b]+gained[b]-o.scores[a]-gained[a])[0]
      if(ahead!==undefined)decided=Number(ahead)
    }
  }
  if(decided!==null)return {count,hunted,gained,elapsed,worth:decided===team?DECIDED:-DECIDED}
  const hunter=m.players.reduce((sum,p)=>sum+(p.team===team?role[p.id]:0),0)>.5
  // From -1, a rival has the Queen, to 1, she is ours.
  const crown=m.players.reduce((sum,p)=>sum+(p.team===team?role[p.id]:-role[p.id]),0)
  return {count,hunted,gained,elapsed,worth:value({m,team,count,kills,born,hunted,gained,risk,calm,elapsed,hunter,crown,herding:world.herding??0})}
}

// What the imagined end is worth, in terms of the way this mode is won.
function value({m,team,count,kills,born,hunted,gained,risk,calm,elapsed,hunter,crown=0,herding}){
  let own=0,theirs=0,points=0,rival=0
  const sizes={},side={},lasting=m.mode==='survival'
  for(const p of m.players){
    if(p.team===team)own+=count[p.id]
    else theirs+=count[p.id]
    sizes[p.team]=(sizes[p.team]??0)+count[p.id]
    // Count the score on the board too. It decides when the match ends.
    const gain=m.mode==='hunt'?p.huntScore+hunted[p.id]:p.kills+p.born+kills[p.id]+born[p.id]
    side[p.team]=lasting?Math.max(side[p.team]??0,p.longest,p.streak+calm[p.id]*TICKS_PER_SECOND):(side[p.team]??0)+gain
  }
  for(const t in side)if(Number(t)===team)points=side[t];else rival=Math.max(rival,side[t])
  const alive=new Set(m.players.filter(p=>count[p.id]>=1).map(p=>p.team))
  const rest=m.limitSeconds-m.ticks/TICKS_PER_SECOND-elapsed
  const plain=()=>bySize({m,team,own,theirs,points,rival,alive,gained,risk,calm,elapsed,hunter,crown,herding,rest,lasting})
  if(m.mode!=='hunt'||!herding)return plain()
  // The better a player, the more it goes by the odds of the Hunt and the less
  // by the sizes. The last kill ends the match on the board. The imagined points
  // are a guess, so a lead has to stand out against them.
  const over=theirs<1||own<1&&alive.size<2||rest<=0
  const rivals=Object.keys(side).filter(t=>Number(t)!==team).map(t=>({size:sizes[t],points:side[t]}))
  const odds=over?limit(3*(points-rival)/(1+SURE*hunted.reduce((a,b)=>a+b,0)),SETTLED)
    // Temperament still leans towards the own size or the losses of the rivals.
    :huntOdds({size:own,points,rivals,crown,rest})-risk*(.3*Math.log(own+6)+.5*Math.log(theirs+6))
  return herding*odds+(1-herding)*plain()
}
function bySize({m,team,own,theirs,points,rival,alive,gained,risk,calm,elapsed,hunter,crown,herding,rest,lasting}){
  // Growth multiplies, so compare sizes by their ratio. Temperament sets what
  // matters more, the losses of the rival or the own colony.
  const power=(1-.45*risk)*Math.log(own+6)-(1+.75*risk)*Math.log(theirs+6)
  // Nothing is worse than to die out and nothing better than to win now. A
  // match for points ends when one team is left, and the board names the
  // winner, even if that team has died out. While two rivals are alive the
  // match goes on without the dead.
  if(own<1&&alive.size>1)return -DECIDED
  if(own<1||theirs<1){
    const board=lasting||m.mode==='hunt'||m.mode==='time'
    return DECIDED*(board?Math.sign(points-rival):own>=1?1:theirs<1?-.5:-1)
  }
  switch(m.mode){
    case 'domination':
    case 'ctf':{
      let best=0
      for(const t in gained)if(Number(t)!==team)best=Math.max(best,gained[t])
      const lead=(gained[team]??0)-best
      // The closer somebody is to the target, the dearer every second.
      const top=Math.max(...Object.values(m.objective.scores))/m.objective.target
      return .8*power+lead/12*(1+2*top*top)
    }
    case 'survival':{
      let mine=0,rival=0
      for(const p of m.players)if(p.team===team)mine=Math.max(mine,calm[p.id]);else rival=Math.max(rival,calm[p.id])
      return (2*mine-rival)/elapsed
    }
    case 'time':return .7*power+(points-rival)/140
    case 'hunt':{
      const breed=herding&&herding*preyShortage(rival-points,theirs,own,rest,hunter)
      // Only the colony of the Queen scores, so she is worth the points of the
      // time that is left.
      return .8*(power+breed*(2.4+.75*risk)*Math.log(theirs+6))+(points-rival)/45*(1-.8*breed)+CROWN_WORTH*crown*Math.min(1,Math.max(0,rest)/30)
    }
    default:return power
  }
}

// Compare the candidates by their imagined ends. The best gets zero.
export function foresee(m,id,options,{sites=m.sites,level,radius,cruise,left,risk,herding=0}){
  if(options.length<2)return null
  const trust=artOf('trust',level),clarity=artOf('clarity',level),answer=ANSWER*artOf('answer',level)
  const seconds=Math.min(artOf('look',level),m.limitSeconds?Math.max(0,m.limitSeconds-m.ticks/TICKS_PER_SECOND):Infinity)
  // The final tick has no future interval over which to compare actions.
  if(seconds===0)return null
  const groups=groupsOf(m),lasting=sites.filter(s=>s.fading===undefined)
  for(const g of groups){
    let near=420
    for(const s of lasting){const d=span(g,s);if(d<near){near=d;g.food=s}}
  }
  // A short look has a short tail, and nobody looks past the final whistle.
  const rest=m.limitSeconds?Math.max(0,m.limitSeconds-m.ticks/TICKS_PER_SECOND-seconds):Infinity
  const quiet=Math.min(QUIET_SECONDS,QUIET_SHARE*seconds,rest)
  const world={m,sites,id,seconds,radius,cruise,left,groups,risk,clarity,quiet,blast:artOf('blast',level),herding:artOf('herding',level)}
  const food=from=>{
    let best,near=Infinity
    for(const s of lasting){const d=span(from,s);if(d<near){near=d;best=s}}
    return best?{x:best.x,y:best.y}:null
  }
  const routes=options.map(o=>{
    const first={x:o.point.x,y:o.point.y,stay:o.stay??0}
    if(o.type==='item'){first.kind=o.point.kind;first.reach=PICKUP_RADIUS}
    if(o.type==='point')first.reach=ZONE_RADIUS
    if(o.type==='attack')first.follow=o.point.player??o.point.team
    const next=['item','point','attack'].includes(o.type)?food(o.point):null
    return next?[first,next]:[first]
  })
  // Frozen flags show nothing of a herd that is left alone. Expect it to feed.
  const graze=herding>.3
  const ends=routes.map(route=>imagine(world,route,graze))
  // Expect an answer of the rival too. It never helps, and the player can
  // still react to it, so it costs no more than a part of the prospects. A
  // weak player hardly gives it a thought. Hopeless plans need no second look.
  // In Survival time counts in half seconds, so a plan can lie exactly on the
  // line. Every browser has to see it there.
  const hope=even(Math.max(...ends.map(e=>e.worth))-answer*ANSWER_COST)
  if(!graze)for(const [i,end] of ends.entries())if(even(end.worth)>=hope){
    const answered=imagine(world,routes[i],true).worth
    end.worth-=answer*Math.max(0,Math.min(ANSWER_COST,end.worth-answered))
  }
  // Browsers can differ in the last bit of a logarithm.
  const best=Math.max(...ends.map(e=>e.worth))
  return {seconds,elapsed:ends.map(e=>e.elapsed),until:seconds+quiet,count:ends.map(e=>e.count),gain:ends.map(e=>Math.round(trust*Math.max(-2.5,e.worth-best)*1e6)/1e6)}
}
