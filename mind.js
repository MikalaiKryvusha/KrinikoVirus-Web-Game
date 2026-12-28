import { RUSH_FACTOR, BOOST_SECONDS } from './boostrules.js'
import { CLAIM_TICKS, ZONE_RADIUS, TICKS_PER_SECOND } from './objectives.js'

// The imagination of a strong player. Instead of adding up preferences it
// plays each candidate forward with the rules of the game and compares how
// the match would stand. The idea of aims comes from KARMA: a move is worth
// what it does for the way to win, see plans/14_epic12_D_mind.md.
//
// Whole groups move, not single viruses. Everything here is public: places,
// sizes, planted flags, running boosts, the score. No random stream is read.
// [NOT-TESTED]
const STEP_SECONDS=.5
const BIRTH=.095,HUNGER=Math.LN2/38,BUDDING=.0144
const FIGHT_RATE=.7
const PUSH=45
const CLAIM_SECONDS=CLAIM_TICKS/TICKS_PER_SECOND
const SITE_LASTS=50
// Seconds a level looks ahead, and how much it trusts what it sees there.
export const HORIZON=[0,0,0,6,10,15,20]
export const TRUST=[0,0,0,.5,1,1.6,2.2]

const swarmRadius=n=>6*Math.sqrt(n)
const span=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2)

// Split each colony by the flag every virus is nearest to.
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
    for(const g of own)if(g.n){g.x/=g.n;g.y/=g.n;groups.push(g)}
  }
  return groups
}

// Play one plan forward. `route` holds the destinations of the thinking
// colony, `reply` the assumed behaviour of the rivals.
export function imagine(world,route,reply){
  const {m,id,seconds,radius,cruise,left}=world
  const groups=world.groups.map(g=>({...g}))
  const team=m.players[id].team,o=m.objective
  const count=m.players.map(p=>p.count),kills=m.players.map(()=>0),born=m.players.map(()=>0)
  const points=o?.points?.map(p=>({...p,claim:p.progress*CLAIM_SECONDS}))
  const flag=o?.flag&&{x:o.flag.x,y:o.flag.y,player:o.flag.player}
  const gained={}
  const hunted=m.players.map(()=>0)
  let queen=m.queen?.player??null
  let leg=0,wait=0,item=m.boosts?.item??null,mine=null
  const has=(player,kind,t)=>left(player,kind)>t || player===id && mine?.kind===kind && t<mine.until
  for(let t=0;t<seconds;t+=STEP_SECONDS){
    const dt=STEP_SECONDS
    // The main group follows the route. Smaller ones close in behind it.
    const lead=groups.reduce((a,g)=>g.player===id&&(!a||g.n>a.n)?g:a,null)
    if(!lead)break
    // Without a route everybody keeps to the planted flags.
    const stop=route?.[Math.min(leg,route.length-1)]
    const target=!stop||stop.follow===undefined?stop:groups.find(g=>g.player===stop.follow&&g.n>1)??stop
    if(target && span(lead,target)<(stop.reach??18)){
      wait+=dt
      if(stop.kind&&!mine){mine={kind:stop.kind,until:t+BOOST_SECONDS};item=null}
      if(wait>=(stop.stay??0) && leg<route.length-1){leg++;wait=0}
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
    // Growth on the sites, hunger everywhere else.
    const life=Math.exp(-t/SITE_LASTS)
    for(const g of groups){
      const r=swarmRadius(g.n)
      let fed=0
      for(const s of m.sites){
        const d=span(g,s),reach=Math.max(0,Math.min(1,(radius+r-d)/(2*Math.min(radius,r))))
        fed=Math.max(fed,reach*Math.min(1,(radius/r)**2))
      }
      fed*=life
      const rate=fed*BIRTH*(has(g.player,'fertility',t)?1.25:1)+(has(g.player,'budding',t)?BUDDING:0)
      const births=count[g.player]>=m.capacity?0:g.n*rate*dt
      const hungry=has(g.player,'reserve',t)?0:g.n*(1-fed)*HUNGER*dt
      g.n+=births-hungry
      born[g.player]+=births
    }
    // Contact costs both sides the same, unless a shield or fear forbids it.
    for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
      const a=groups[i],b=groups[j]
      if(a.team===b.team||a.n<.5||b.n<.5)continue
      const d=span(a,b),ra=swarmRadius(a.n),rb=swarmRadius(b.n),depth=ra+rb-d
      const fearA=has(a.player,'phobia',t),fearB=has(b.player,'phobia',t)
      if(fearA||fearB){
        // One side with Biophobia drives the other away, two hold their ground.
        const near=depth+44
        if(near<=0)continue
        const [mover,rock]=fearA&&fearB?(span(a,a.aim??a)>span(b,b.aim??b)?[a,b]:[b,a]):fearA?[b,a]:[a,b]
        const push=PUSH*dt*Math.min(1,near/40)
        mover.x+=(mover.x-rock.x)/Math.max(1,d)*push
        mover.y+=(mover.y-rock.y)/Math.max(1,d)*push
        continue
      }
      if(depth<=0)continue
      const front=Math.min(1,depth/Math.min(ra,rb))
      const clash=Math.min(a.n,b.n,(FIGHT_RATE*Math.min(a.n,b.n)+3)*front*dt)
      const safeA=has(a.player,'immunity',t),safeB=has(b.player,'immunity',t)
      const lossA=safeA?0:clash*(has(a.player,'berserk',t)?.8:1)
      const lossB=safeB?0:clash*(has(b.player,'berserk',t)?.8:1)
      a.n-=lossA;b.n-=lossB
      kills[a.player]+=lossB;kills[b.player]+=lossA
      if(queen===a.player)hunted[queen]+=lossB
      else if(queen===b.player)hunted[queen]+=lossA
      // The Queen falls with her share of the losses.
      if(queen===a.player&&lossA>a.n*.5)queen=b.player
      else if(queen===b.player&&lossB>b.n*.5)queen=a.player
    }
    count.fill(0)
    for(const g of groups){if(g.n<.5)g.n=0;count[g.player]+=g.n}
    if(points){
      for(const p of points){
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
      // The flag travels with the largest group of its carrier.
      let holder=null
      for(const g of groups)if(g.n&&g.player===flag.player&&(!holder||g.n>holder.n))holder=g
      if(holder){flag.x=holder.x;flag.y=holder.y}
      else{
        flag.player=null
        let near=16
        for(const g of groups)if(g.n){const d=span(g,flag)-swarmRadius(g.n);if(d<near){near=d;flag.player=g.player}}
      }
      if(flag.player!==null){const side=m.players[flag.player].team;gained[side]=(gained[side]??0)+dt}
    }
  }
  return {count,worth:value({m,team,count,kills,born,hunted,gained})}
}

// What the imagined end is worth, in terms of the way this mode is won.
function value({m,team,count,kills,born,hunted,gained}){
  let own=0,theirs=0,points=0,rival=0
  const side={}
  for(const p of m.players){
    if(p.team===team)own+=count[p.id]
    else theirs+=count[p.id]
    const gain=m.mode==='hunt'?hunted[p.id]:kills[p.id]+born[p.id]
    side[p.team]=(side[p.team]??0)+gain
  }
  for(const t in side)if(Number(t)===team)points=side[t];else rival=Math.max(rival,side[t])
  // Growth multiplies, so compare sizes by their ratio.
  const power=Math.log(own+6)-Math.log(theirs+6)
  if(own<1)return -4
  switch(m.mode){
    case 'domination':
    case 'ctf':{
      let best=0
      for(const t in gained)if(Number(t)!==team)best=Math.max(best,gained[t])
      const lead=(gained[team]??0)-best
      return .8*power+lead/12+(m.mode==='ctf'&&theirs<1?2:0)
    }
    case 'time':return .7*power+(points-rival)/140
    case 'hunt':return .8*power+(points-rival)/45
    default:return power+(theirs<1&&m.mode==='last'?2:0)
  }
}

// Compare the candidates by their imagined ends. The best gets zero.
export function foresee(m,id,options,{level,radius,cruise,left}){
  const seconds=Math.min(HORIZON[level-1],m.limitSeconds?Math.max(1,m.limitSeconds-m.ticks/TICKS_PER_SECOND):Infinity)
  if(!HORIZON[level-1]||options.length<2)return null
  const groups=groupsOf(m)
  for(const g of groups){
    let near=420
    for(const s of m.sites){const d=span(g,s);if(d<near){near=d;g.food=s}}
  }
  const world={m,id,seconds,radius,cruise,left,groups}
  const food=from=>{
    let best,near=Infinity
    for(const s of m.sites){const d=span(from,s);if(d<near){near=d;best=s}}
    return best?{x:best.x,y:best.y}:null
  }
  const ends=options.map(o=>{
    const first={x:o.point.x,y:o.point.y,stay:o.stay??0}
    if(o.type==='item'){first.kind=o.point.kind;first.reach=30}
    if(o.type==='point')first.reach=40
    if(o.type==='attack')first.follow=o.point.player??o.point.team
    const next=['item','point','attack'].includes(o.type)?food(o.point):null
    const route=next?[first,next]:[first]
    const calm=imagine(world,route,false).worth
    // Strong players also expect an answer.
    return level<6?calm:.5*calm+.5*imagine(world,route,true).worth
  })
  // Browsers can differ in the last bit of a logarithm.
  const best=Math.max(...ends)
  return ends.map(v=>Math.round(TRUST[level-1]*Math.max(-2.5,v-best)*1e6)/1e6)
}
