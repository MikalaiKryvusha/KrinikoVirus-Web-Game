// A study of the rules before 2.0.0. Flags may now step aside and one colony
// thinks per tick, so repeat it on tag v1.6.1.
// [TESTED: 2026-12-28 · fixed centre trials, balance report]
// TC_120 #4. Paired follow-up to duels-120.mjs pickup 12.
// --pursue sends the holder to the visible retreat pole one second later.
// --save writes a JSON trace for the selected series in .work/b71.
import assert from 'node:assert/strict'
import {mkdirSync, writeFileSync} from 'node:fs'
import {createMatch, dist2, flag, moveFlag, step, STEP, INITIAL} from '../web/match.js'
import {BOOST_SECONDS} from '../web/boostrules.js'
import {gameBuild} from '../web/version.js'

const centre={x:640,y:360}
const homes=[{x:1280*.21,y:720*.79},{x:1280*.79,y:720*.21}]
const kinds=['none','immunity','berserk','phobia']
const pursue=process.argv.includes('--pursue')
const tactics=pursue?['immediate','late']:['dense','immediate','late']
const seeds=first=>Array.from({length:12},(_,i)=>first+i)
const delays={dense:Infinity,immediate:0,late:5/STEP}

// Keep the original sampling order and fixture. Only the single item is
// staged. The engine resolves its owner, hunger, growth and every contact.
function trial(seed,id,kind,tactic){
  const m=createMatch(1280,720,seed,'growth',false,3,3,null,true,1)
  const [holder,defender]=[m.players[id],m.players[1-id]]
  m.boosts.next=Infinity
  for(const p of m.players)assert.equal(flag(m,p.id,centre),'add')
  let point
  while(!point && m.winner===null){
    if(m.ticks%12===0 && m.ticks>6/STEP){
      const other=m.units.filter(u=>u.team!==id)
      const lead=m.units.find(u=>u.team===id && other.some(v=>dist2(u,v)<80**2))
      if(lead){
        point={x:lead.x,y:lead.y}
        if(kind!=='none')m.boosts.item={...point,kind,until:m.ticks+18/STEP}
      }
    }
    step(m)
  }
  assert.ok(point)
  const grant=m.ticks, expiry=grant+BOOST_SECONDS/STEP
  assert.ok(expiry<m.limitSeconds/STEP)
  if(kind==='none')assert.equal(m.boosts.active,null)
  else {
    const active=m.boosts.active
    assert.equal(active.owner,id)
    assert.equal(active.kind,kind)
    assert.equal(active.from,grant)
    assert.equal(active.until,expiry)
  }
  m.boosts.next=Infinity

  // Capture both sides in role order. Contact losses equal enemy kills,
  // and the remainder of deaths comes from hunger in these four conditions.
  const side=(p,q)=>({living:p.count,born:p.born,contact:q.kills,
    hunger:INITIAL+p.born-p.count-q.kills})
  const snapshot=()=>({tick:m.ticks,holder:side(holder,defender),defender:side(defender,holder)})
  const initial=snapshot()
  let retreat=null,returned=null,prior=null,lastHit=null,firstAfter=null,chase=null
  function move(target,player=defender){
    assert.equal(moveFlag(m,player.id,player.flags[0],target),true)
    assert.deepEqual(player.flags,[target])
    return m.ticks
  }
  // resolveBoost runs AFTER combat. The older fixture ends one tick before
  // removal. The defender can turn back after the expiry step has completed.
  while(m.ticks<expiry && m.winner===null){
    if(m.ticks===grant+delays[tactic])retreat=move(homes[defender.id])
    if(pursue && retreat!==null && m.ticks===retreat+1/STEP)chase=move(defender.flags[0],holder)
    if(m.ticks===expiry-1)prior=snapshot()
    const kills=holder.kills
    step(m)
    if(holder.kills>kills)lastHit=m.ticks
  }
  const boundary=snapshot()
  prior??=boundary
  if(m.winner===null){
    assert.equal(m.boosts.active,null)
    if(retreat!==null)returned=move(centre)
    if(chase!==null)move(centre,holder)
  }
  while(m.winner===null){
    step(m)
    if(holder.kills>boundary.defender.contact)firstAfter??=m.ticks
  }
  const final=snapshot()
  assert.equal(final.defender.contact-boundary.defender.contact,
    final.holder.contact-boundary.holder.contact)
  assert.equal(m.winner,holder.count===defender.count?-1:holder.count>defender.count?holder.team:defender.team)
  return {seed,recipient:holder.team,kind,tactic,point,grant,expiry,retreat,returned,chase,
    lastHit,firstAfter,initial,prior,boundary,final,winner:m.winner}
}

function summary(rows){
  const count=f=>rows.filter(f).length
  const sum=f=>rows.reduce((n,r)=>n+f(r),0)
  return {n:rows.length,moved:count(r=>r.retreat!==null),
    alive:count(r=>r.boundary.defender.living>0),returned:count(r=>r.returned!==null),
    contactLoss:sum(r=>r.boundary.defender.contact-r.initial.defender.contact),
    hunger:sum(r=>r.boundary.defender.hunger-r.initial.defender.hunger),
    born:sum(r=>r.boundary.defender.born-r.initial.defender.born),
    holderLoss:sum(r=>r.boundary.holder.contact-r.initial.holder.contact),
    postHit:count(r=>r.firstAfter!==null),postLoss:sum(r=>r.final.defender.contact-r.boundary.defender.contact),
    holderWins:count(r=>r.winner===r.recipient),draw:count(r=>r.winner===-1),
    defenderWins:count(r=>r.winner===3-r.recipient)}
}

const rows=[]
for(const seed of [...seeds(101),...seeds(501)])for(const id of [0,1]){
  let reference
  for(const kind of kinds)for(const tactic of tactics){
    const r=trial(seed,id,kind,tactic)
    reference??=r
    assert.deepEqual(r.initial,reference.initial)
    assert.deepEqual(r.point,reference.point)
    rows.push(r)
  }
}
for(const first of [101,501,0]){
  const group=rows.filter(r=>!first||seeds(first).includes(r.seed))
  console.log(first||'combined')
  console.table(kinds.flatMap(kind=>tactics.map(tactic=>({kind,tactic,
    ...summary(group.filter(r=>r.kind===kind && r.tactic===tactic))}))))
}
if(process.argv.includes('--save')){
  mkdirSync('.work/b71',{recursive:true})
  writeFileSync(pursue?'.work/b71/pursue.json':'.work/b71/avoid.json',JSON.stringify({gameBuild,centre,homes,rows})+'\n')
}
