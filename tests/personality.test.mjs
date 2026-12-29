import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,CRUISE,flag,RADIUS,STEP,step} from '../web/match.js'
import {decide} from '../web/ai.js'
import {arts} from '../web/skills.js'

// Same map and information for both axes. Test a range of population
// ratios, not just the two extreme settings in a single duel.
function duel(level,temper,ours=200,theirs=200){
  const m=createMatch(1280,720,5,'last',true,level,temper)
  m.units=[]
  for(const [team,n] of [theirs,ours].entries()){
    m.players[team].count=n
    for(let i=0;i<n;i++)m.units.push({team,x:team?820:460,y:360})
  }
  return m
}
const choose=m=>decide(m,RADIUS,CRUISE)

test('all 35 combinations have distinct attack thresholds and reaction times',()=>{
  for(let level=1;level<=7;level++){
    // How large a rival does each temperament attack, beside a free growth
    // site and in open water with nothing to gain elsewhere?
    const attacks=[],hunts=[]
    for(let temper=1;temper<=5;temper++){
      for(const [sites,found] of [[[{x:970,y:360,life:50}],attacks],[[],hunts]]){
        let n=0
        for(let rivals=20;rivals<=540;rivals+=20){
          const m=duel(level,temper,230,rivals)
          m.sites=sites
          if(choose(m).team===0)n++
        }
        found.push(n)
      }
      const m=createMatch(1280,720,5,'last',true,level,temper)
      const delay=arts.ticks[level-1]
      for(let tick=1;tick<delay;tick++)step(m)
      assert.equal(m.players[1].flags.length,0)
      step(m)
      assert.ok(m.players[1].flags.length>=1)
      if(level>1)assert.ok(delay<arts.ticks[level-2])
    }
    console.log('attack thresholds',level,attacks,hunts)
    for(const list of [attacks,hunts])for(let i=1;i<5;i++)assert.ok(list[i]>=list[i-1],'level '+level+' '+list)
    if(level<=3)for(let i=1;i<5;i++)assert.ok(attacks[i]>=attacks[i-1]+2)
    // In open water the cautious wait, everybody else goes for the rival.
    assert.ok(hunts[0]<=hunts[1] && hunts[2]>=hunts[1]+10,'caution by temperament '+hunts)
    // Strong players foresee whom they can wipe out. The boldest accept a
    // costly fight, the most cautious want a margin. Nobody seeks its own end.
    assert.ok(attacks[4]>=attacks[2]+3 && attacks[0]<attacks[2],'boldness by temperament '+attacks)
  }
})

test('every temperament weighs the visible match deadline against travel time',()=>{
  for(let temper=1;temper<=5;temper++){
    const counts=[]
    for(let level=1;level<=7;level++){
      let picked=0
      const m=duel(level,temper,40,400)
      for(let distance=100;distance<=680;distance+=10){
        m.mode='growth'
        m.limitSeconds=60
        m.ticks=50/STEP
        m.sites=[{x:820-distance,y:190,life:60}]
        if(choose(m)===m.sites[0])picked++
      }
      counts.push(picked)
    }
    console.log('late trips',temper,counts)
    // Ten seconds are left, enough for about 300 units and the edge of the
    // swarm. Weak players set out for sites they can never reach.
    for(let i=1;i<5;i++)assert.ok(counts[i]<=counts[i-1],'trips '+counts)
    assert.ok(counts[4]<=45,'trips '+counts)
    for(const n of counts.slice(5))assert.ok(n>=5 && n<=36,'trips '+counts)
  }
})

test('hidden site expiry cannot change a flag, even on a Stimulant detour',()=>{
  for(let level=1;level<=7;level++)for(let temper=1;temper<=5;temper++){
    const m=duel(level,temper,40,400)
    m.ticks=41/STEP
    for(const key of ['nextSite','siteRandom','spawned'])
      Object.defineProperty(m,key,{get(){assert.fail('read hidden '+key)}})
    m.sites=[{x:820,y:360},{x:650,y:190}]
    for(const item of [null,{kind:'fertility',x:700,y:360,until:m.ticks+18/STEP}]){
      m.boosts={item,effects:[{},{}]}
      const before=choose(m)
      m.sites.reverse()
      for(const s of m.sites)for(const key of ['life','appeared','growth'])
        Object.defineProperty(s,key,{configurable:true,get(){assert.fail('read hidden '+key)}})
      assert.equal(choose(m),before)
    }
  }
})

// The owner, 30 December 2026, 00:28: a computer player knows what the screen
// shows. A site blinks for its last five seconds, so nobody sails to it in vain.
// The better, the more often it notices, later the same day, 00:34.
test('players notice a growth site blink by their level and then do not set out for it',()=>{
  const missed=[]
  for(let level=1;level<=7;level++){
    const goal=(life,y=360)=>{
      const m=createMatch(1280,720,1,'last',true,level,3)
      const own=m.units.filter(u=>u.team===1).slice(0,60),foe=m.units.filter(u=>u.team===0).slice(0,60)
      own.forEach((u,i)=>Object.assign(u,{x:900+5*Math.sqrt(i)*Math.cos(i*2.4),y:360+5*Math.sqrt(i)*Math.sin(i*2.4)}))
      foe.forEach((u,i)=>Object.assign(u,{x:120+5*Math.sqrt(i)*Math.cos(i*2.4),y:600+5*Math.sqrt(i)*Math.sin(i*2.4)}))
      m.units=[...foe,...own];m.players[0].count=m.players[1].count=60
      m.sites=[{x:600,y,life}];m.nextSite=Infinity
      m.players[1].nextBot=0
      step(m)
      assert.equal(m.players[1].plan.tick,m.ticks)
      return m.players[1].plan.path[0]
    }
    const to=p=>p&&p.type==='site'
    assert.ok(to(goal(40)),'level '+level+' goes for a lasting site')
    assert.ok(to(goal(5.5)),'level '+level+' cannot know that this one has five and a half seconds')
    // The place seeds the draw, so ask in a hundred places.
    missed.push(Array.from({length:100},(_,i)=>goal(3,310+i)).filter(to).length)
  }
  console.log('sailed to a blinking site',missed.join(' '),'of 100')
  assert.equal(missed[6],0,'a Grandmaster never does')
  for(let i=1;i<7;i++)assert.ok(missed[i]<=missed[i-1]+6,'fewer with every level '+missed)
  assert.ok(missed[0]>70&&missed[0]<100&&missed[3]>30&&missed[3]<70,missed.join())
})

test('a cautious swarm holds in open water, an aggressive one pursues the same enemy',()=>{
  for(let level=1;level<=7;level++){
    const safe=duel(level,1,100,150),bold=duel(level,5,100,150)
    assert.ok(choose(safe).x>=820)
    assert.equal(choose(bold).team,0)
  }
})

test('a master considers actual enemy protection and arrival time before committing',()=>{
  const m=duel(7,5,300,100)
  m.sites=[{x:960,y:360,life:50}]
  assert.equal(choose(m).team,0)
  m.boosts={item:null,effects:[{immunity:{until:20/STEP}},{}]}
  assert.equal(choose(m),m.sites[0])
  m.boosts.effects[0].immunity.until=1
  assert.equal(choose(m).team,0)
})

test('all levels recognize every pickup, skill controls timing and tactical use',()=>{
  const kinds=['rush','reserve','wave','immunity','berserk','biobomb','fertility','budding','phobia']
  for(let level=1;level<=7;level++){
    const m=duel(level,3,100,250)
    m.boosts={effects:[{},{}]}
    for(const kind of kinds){
      const item=m.boosts.item={kind,x:545,y:360,until:18/STEP}
      assert.equal(choose(m),item,level+' '+kind)
    }
    m.boosts.item={kind:'immunity',x:640,y:360,until:5.5/STEP}
    if(level===1)assert.equal(choose(m),m.boosts.item)
    if(level===7)assert.notEqual(choose(m),m.boosts.item)
  }
  const m=duel(7,3,100,200)
  // The Push reaches further since 29 December 2026, 20:19. From here it moves
  // nobody, so food comes first.
  const pickup=m.boosts={effects:[{},{}],item:{kind:'wave',x:1000,y:360,until:18/STEP}}
  const grow=m.sites=[{x:940,y:360,life:40}]
  assert.equal(choose(m),grow[0])
  Object.assign(pickup.item,{kind:'budding',x:720})
  assert.equal(choose(m),pickup.item)
  // Survival counts 1 to 20 viruses. A colony inside that range skips births
  // and welcomes twenty seconds without hunger.
  const small=duel(7,3,100,11)
  small.mode='survival'
  small.boosts={effects:[{},{}],item:pickup.item}
  assert.notEqual(choose(small),pickup.item)
  pickup.item.kind='reserve'
  assert.equal(choose(small),pickup.item)
})

// A rival sits on the near site, a free one is further away. The better move
// of each case was measured over 26 seconds of play, see
// testcases/reports/2026-12-29_200.md.
test('strong players know what every boost does for them and for a rival',()=>{
  const near={x:700,y:360},far={x:330,y:560},start={x:480,y:300}
  const kinds=['rush','reserve','immunity','berserk','fertility','budding','phobia']
  // Boosts are lists of [kind, seconds left].
  const goes=(level,mine,theirs,own=[],rival=[])=>{
    const m=createMatch(1280,720,1,'last',true,level,3,null,true),size=[theirs,mine]
    m.units=[near,start].flatMap((c,team)=>m.units.filter(u=>u.team===team).slice(0,size[team])
      .map((u,i)=>Object.assign(u,{x:c.x+5.5*Math.sqrt(i)*Math.cos(i*2.4),y:c.y+5.5*Math.sqrt(i)*Math.sin(i*2.4)})))
    m.players.forEach((p,i)=>{p.count=size[i]})
    flag(m,0,near)
    for(const [owner,list] of [[1,own],[0,rival]])for(const [kind,seconds=20] of list)
      m.boosts.effects[owner][kind]={kind,owner,start:0,from:0,until:seconds/STEP}
    m.sites=[{...near},{...far}]
    // Going for the defenders on the site is the same decision.
    const goal=choose(m),to=p=>Math.hypot(goal.x-p.x,goal.y-p.y)
    return to(near)<RADIUS?'take':to(far)<RADIUS?'free':'other'
  }
  const phobia=['phobia'],shield=['immunity']
  for(const level of [6,7]){
    for(const [mine,theirs] of [[90,90],[60,110]]){
      const where=[level,mine,theirs].join()
      assert.equal(goes(level,mine,theirs),'free',where)
      for(const kind of kinds){
        const taking=kind==='immunity'||kind==='phobia'
        const own=goes(level,mine,theirs,[[kind]])
        // Since 3.0.0 a colony grows by four tenths under Budding in 20 seconds, so
        // an even fight for the site is worth it, a free site is as good.
        if(kind==='budding')assert.ok(own==='free'||own==='take'&&mine===theirs,'own budding '+where)
        else assert.equal(own,taking?'take':'free','own '+kind+' '+where)
        assert.equal(goes(level,mine,theirs,[],[[kind]]),'free','rival '+kind+' '+where)
      }
      // Biophobia of the rival stops both. Two shields cancel out.
      for(const own of [phobia,shield])assert.equal(goes(level,mine,theirs,[own],[phobia]),'free',own+' against phobia '+where)
      assert.equal(goes(level,mine,theirs,[shield],[shield]),'free','two shields '+where)
      assert.equal(goes(level,mine,theirs,[phobia,shield],[phobia]),'free','both against phobia '+where)
    }
    // An advantage in numbers shortens the push, little time left forbids it.
    assert.equal(goes(level,110,60,[phobia]),'take')
    assert.equal(goes(level,90,90,[phobia],[['berserk']]),'take')
    assert.equal(goes(level,90,90,[phobia],[shield]),'take')
    assert.equal(goes(level,90,90,[['phobia',8]]),'free')
    // Fourteen seconds look long enough to a player who sees fifteen ahead.
    if(level===7)assert.equal(goes(level,60,110,[['phobia',14]]),'free')
    assert.equal(goes(level,90,90,[['immunity',10]]),'take')
    // Six seconds are just enough. A Master does not trust such a short shield.
    if(level===7)assert.equal(goes(level,90,90,[['immunity',6]]),'take')
  }
  // Weak players miss the chance.
  const correct=level=>[phobia,shield].filter(own=>goes(level,60,110,[own])==='take').length
  assert.equal(correct(7),2)
  assert.equal(correct(1),0)
})

test('farmers weigh a detour, shielded defenders and time already banked',()=>{
  const m=duel(7,3,100,200)
  m.mode='growth'
  m.limitSeconds=60
  const site={x:820,y:360}
  m.sites=[site]
  const item={kind:'budding',x:580,y:360,until:18/STEP}
  m.boosts={item,effects:[{},{}]}
  assert.equal(choose(m),site)
  item.x=710
  assert.equal(choose(m),item)
  m.boosts.effects[1].budding={until:65/STEP}
  assert.equal(choose(m),site)
  m.boosts.effects[1]={}
  // Nine seconds away from the food cost more than a shield brings home.
  item.kind='immunity'
  item.x=555
  assert.equal(choose(m),site)
  m.boosts.effects[0].immunity={until:20/STEP}
  assert.equal(choose(m),site)
})

test('experienced bots react earlier to a pickup without bypassing the flag command',()=>{
  const hurry=[]
  for(let level=1;level<=7;level++){
    const m=createMatch(1280,720,5,'last',true,level,3,null,true)
    const ai=m.players[1]
    m.boosts.item={kind:'immunity',x:m.units[0].x,y:m.units[0].y,until:500}
    step(m)
    assert.equal(m.boosts.active.owner,0)
    assert.equal(ai.flags.length,0)
    hurry.push(ai.nextBot/arts.ticks[level-1])
  }
  // The share of the usual pause that is left. A novice hardly hurries.
  for(let i=1;i<7;i++)assert.ok(hurry[i]<hurry[i-1],'pause '+hurry)
  assert.ok(hurry[0]>.95 && hurry[0]<1 && hurry[6]<.25)
})
