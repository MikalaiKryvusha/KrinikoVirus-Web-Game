// Matched AI games and a separate, deliberately controlled pickup trial.
// Run one case per process, e.g. node tests/duels-120.mjs kills 24.
import {createMatch,step,dist2,STEP,flag} from '../web/match.js'
import assert from 'node:assert/strict'
const [name,n='24']=process.argv.slice(2)
const seeds=Array.from({length:Number(n)},(_,i)=>i+101)
const roster=levels=>levels.map((level,i)=>({role:'ai',team:i+1,color:i+1,level,temper:3}))
const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)]

if(name==='pickup'){
  // Both sides use one identical central flag. Give one side a pickup
  // immediately before the fronts meet. Repeat with opposite ownership.
  for(const kind of ['none','rush','reserve','wave','immunity','berserk','biobomb','fertility','budding','phobia']){
    let wins=0,grants=0,end=0,loss=0,kills=0
    for(const seed of seeds)for(const id of [0,1]){
      const m=createMatch(1280,720,seed,'growth',false,3,3,null,true,1)
      m.boosts.next=Infinity
      for(const p of m.players)flag(m,p.id,{x:640,y:360})
      let start=0
      while(m.winner===null&&(!start||m.ticks<start+20/STEP)){
        if(!start && m.ticks%12===0 && m.ticks>6/STEP){
          const other=m.units.filter(u=>u.team!==id)
          const lead=m.units.find(u=>u.team===id&&other.some(v=>dist2(u,v)<80**2))
          if(lead){
            start=m.ticks
            if(kind!=='none')m.boosts.item={x:lead.x,y:lead.y,kind,until:start+1080}
          }
        }
        step(m)
        if(start&&m.ticks===start+1){
          if(kind!=='none')assert.equal(m.boosts.active?.owner,id)
          grants++
          m.boosts.next=Infinity
        }
      }
      assert.ok(start)
      const us=m.players[id],them=m.players[1-id]
      if(us.count>them.count)wins++
      if(!them.count)end++
      loss+=them.kills
      kills+=us.kills
    }
    console.log(kind,{grants,wins,end,loss,kills})
  }
}else{
  const skill=name==='skill',mode=skill?'time':name
  for(const boosts of [false,true]){
    const results=[]
    for(const seed of seeds)for(const levels of skill?[[1,7],[7,1]]:[[4,4]]){
      const m=createMatch(1280,720,seed,mode,true,3,3,roster(levels),boosts,mode==='last'?undefined:1)
      let first=0,near=0,items=0
      while(m.winner===null&&m.ticks<180/STEP){
        const item=m.boosts?.item
        step(m)
        if(m.ticks===180){
          const s=m.sites[0]
          near=dist2(s,{x:.21*m.w,y:.79*m.h})<dist2(s,{x:.79*m.w,y:.21*m.h})?1:2
        }
        if(item&&!m.boosts.item&&m.ticks<item.until)items++
        if(!first&&m.players.some(p=>p.born))first=m.players.find(p=>p.born).team
      }
      const [a,b]=m.players
      results.push({winner:m.winner,fast:m.winner===levels.indexOf(7)+1,first,near,
        seconds:m.ticks*STEP,tied:a.kills===b.kills,scoreless:!a.kills&&!b.kills,items})
    }
    const count=f=>results.filter(f).length
    console.log(name,+boosts,JSON.stringify({n:results.length,one:count(r=>r.winner===1),
      two:count(r=>r.winner===2),draws:count(r=>r.winner===-1),open:count(r=>r.winner===null),
      stronger:skill?count(r=>r.fast):undefined,nearWins:count(r=>r.winner===r.near),
      births:count(r=>r.first),firstWins:count(r=>r.winner===r.first),
      under30:count(r=>r.seconds<30),median:median(results.map(r=>r.seconds)),
      killTies:count(r=>r.tied),zeroKills:count(r=>r.scoreless),noPickup:count(r=>!r.items)}))
  }
}
