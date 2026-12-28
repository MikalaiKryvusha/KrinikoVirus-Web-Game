// Extract the published engine locally. No network or service credentials.
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as current from '../web/match.js'
mkdirSync('.work/build42',{recursive:true})
for(const file of ['ai.js','match.js'])writeFileSync('.work/build42/'+file,
  execFileSync('git',['show','57f617e:web/'+file]))
const old=await import('../.work/build42/match.js')
for(const [name,rules,enabled] of [['plain',current,false],['old',old,true],['new',current,true]]){
  let crossed=0,attackers=0,defenders=0
  for(let n=0;n<200;n++){
    const m=rules.createMatch(1280,720,Math.imul(n+1,2654435761),'last',false,3,3,null,enabled)
    const unit=(team,x,y)=>({team,x,y,vx:team?0:30,vy:0,alive:true})
    m.units=[unit(0,420,360),unit(0,402,360),unit(1,500,354),unit(1,516,366),unit(1,800,550)]
    m.players[0].count=2
    m.players[1].count=3
    m.random=()=>.5
    m.nextSite=Infinity
    if(enabled){
      m.boosts.next=Infinity
      m.boosts.effects[0].berserk={owner:0,kind:'berserk',start:0,from:0,until:1200}
    }
    rules.flag(m,0,{x:900,y:360})
    while(m.ticks<600&&m.winner===null)rules.step(m)
    if(m.units.some(u=>u.team===0&&u.x>550))crossed++
    attackers+=m.players[1].kills
    defenders+=m.players[0].kills
  }
  console.log(name,{crossed,attackers,defenders})
  if(name==='new')assert.ok(crossed>0&&crossed<120)
  if(!enabled)continue
  for(const chase of [false,true]){
    let spawns=0,picked=0,ticks=0
    for(let seed=1;seed<=12;seed++){
      const m=rules.createMatch(1280,720,seed,'time',false,3,3,null,true)
      while(m.ticks<5400&&m.winner===null){
        const last=m.boosts.item
        rules.step(m)
        const item=m.boosts.item
        if(!last&&item){
          spawns++
          if(chase){
            const pole=m.players[0].flags[0]
            if(pole)rules.moveFlag(m,0,pole,item)
            else rules.flag(m,0,item)
          }
        }
        if(last&&!item&&m.ticks<last.until)picked++
      }
      ticks+=m.ticks
    }
    console.log(name,chase?'chase':'idle',{spawns,picked,minutes:ticks/3600})
  }
}
