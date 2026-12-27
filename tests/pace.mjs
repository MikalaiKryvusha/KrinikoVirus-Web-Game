// Repeatable playtest. Both pilots only use the normal flag command.
import { createMatch, step, flag, STEP, nearest } from '../web/match.js'
const times=[]
const count=Number(process.argv[2]??10)
for(let seed=1;seed<=count;seed++){
  const m=createMatch(1280,720,seed,'last',true,3,3)
  let first=0,sites=0,kill=0
  for(let tick=0;tick<360/STEP && m.winner===null;tick++){
    if(tick%60===0 && m.sites.length) {
      const me=m.players[0]
      const u=m.units.find(v=>v.team===0)
      const target=nearest(u,m.sites)
      const old=me.flags[0]
      if(!old||target.x!==old.x||target.y!==old.y) {
        if(old)flag(m,0,old)
        flag(m,0,target)
      }
    }
    const before=m.nextSite
    step(m)
    if(m.nextSite!==before)sites++
    if(!first && m.units.some(u=>u.contact===m.ticks)) first=m.ticks*STEP
    if(!kill && m.players[0].kills>0) kill=m.ticks*STEP
  }
  times.push(m.ticks*STEP)
  console.log(seed,'first contact',Math.round(first),'first loss',Math.round(kill),'seconds',Math.round(m.ticks*STEP),'sites',sites,'winner',m.winner)
}
times.sort((a,b)=>a-b)
console.log('Median', (times[Math.floor(count/2)]+times[Math.ceil(count/2)-1])/2,'under 30s',times.filter(t=>t<30).length)
