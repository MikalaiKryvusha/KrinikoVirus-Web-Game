// Compare identical site seeds and opposing flag orders across slider pairs.
// Confirm each planned goal reached the actual flag list. Its spatial
// order can differ from priority when the bot holds a second pole.
import assert from 'node:assert/strict'
import {createMatch,step,flag,dist2,STEP,RADIUS} from '../web/match.js'
import {decide} from '../web/ai.js'
// A pole may stand a few units beside its goal when the place is taken.
const NEAR=22
const seeds=Number(process.argv[2]??10)
const modes=['last','time','domination','ctf','growth','survival','hunt']
console.log('boost level temper turns attacks retreats sites holds items switches losses kills splits deep staging points flags escorts')
for(const boosts of [false,true])for(let level=1;level<=7;level++)for(let temper=1;temper<=5;temper++){
  const stats={turns:0,attack:0,retreat:0,site:0,hold:0,item:0,changes:0,lost:0,kills:0,splits:0,deep:0,stage:0,point:0,flag:0,escort:0}
  for(let seed=1;seed<=seeds;seed++){
    const m=createMatch(1280,720,seed,modes[(seed-1)%modes.length],true,level,temper,null,boosts)
    const ai=m.players[1],initial=ai.count
    let last
    while(m.ticks<30/STEP && m.winner===null){
      if(m.ticks===180)flag(m,0,m.sites[0])
      const turn=m.ticks+1===ai.nextBot
      if(!turn){step(m);continue}
      step(m)
      const point=ai.plan?.path[0]
      if(!point||!ai.count)continue
      assert.ok(ai.flags.some(q=>dist2(q,point)<=NEAR**2))
      for(const goal of ai.plan.extra)assert.ok(ai.flags.some(q=>dist2(q,goal)<=NEAR**2))
      const kind=point.type
      if(ai.flags.length>1)stats.splits++
      if(ai.plan.path.length===3)stats.deep++
      stats[kind]++
      stats.turns++
      if(last&&dist2(last,point)>RADIUS**2)stats.changes++
      last={...point}
    }
    stats.lost+=initial+ai.born-ai.count
    stats.kills+=ai.kills
  }
  console.log(+boosts,level,temper,...Object.values(stats))
}

// Matched positions. Count decisions changed by only one visible condition.
// A zone item needs nearby opponents. Try both a contested and a clear route.
const kinds=['rush','reserve','wave','immunity','berserk','biobomb','fertility','budding','phobia']
console.log('level temper pickup ownShield enemyShield expiringShield')
for(let level=1;level<=7;level++)for(let temper=1;temper<=5;temper++){
  const delta=[0,0,0,0]
  for(const mode of modes)for(const n of [35,110,210])for(const x of [380,520,690]){
    const m=createMatch(1280,720,5,mode,true,level,temper,null,true)
    m.units=[]
    for(const [team,count] of [n,110].entries()){
      m.players[team].count=count
      for(let j=0;j<count;j++)m.units.push({team,x:team?820:x,y:360})
    }
    m.sites=[{x:910,y:360}]
    const pick=()=>{const p=decide(m,RADIUS,30);return p.x+','+p.y}
    const base=pick()
    for(const kind of kinds)for(const life of [2,18]){
      m.boosts.item={kind,x:580,y:390,until:life/STEP}
      if(pick()!==base)delta[0]++
    }
    m.boosts.item=null
    for(const [i,owner,time] of [[1,1,20],[2,0,20],[3,0,1]]){
      m.boosts.effects[owner].immunity={until:time/STEP}
      if(pick()!==base)delta[i]++
      delete m.boosts.effects[owner].immunity
    }
  }
  console.log(level,temper,...delta)
}
