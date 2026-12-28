// Seeded control-point and flag races. Each worker prints one JSON record per match.
import {createMatch,step,teamScores} from '../web/match.js'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
if(isMainThread){
 const jobs=[]
 for(let seed=101;seed<107;seed++)for(const boosts of [false,true])for(const layout of ['12','123','1212','1234'])for(const mode of ['domination','ctf'])jobs.push({seed,boosts,layout,mode})
 for(let i=0;i<6;i++)new Worker(new URL(import.meta.url),{workerData:jobs.filter((_,k)=>k%6===i)}).on('message',r=>console.log(JSON.stringify(r)))
}else for(const j of workerData){
 const roster=Array.from(j.layout,(c,i)=>({role:'ai',team:+c,color:i+1,level:4,temper:3}))
 const m=createMatch(1280,720,j.seed,j.mode,true,4,3,roster,j.boosts)
 const o=m.objective
 let changes=0,prev=null,hold=0,first=0
 while(m.winner===null&&m.ticks<60*360){
  step(m)
  const now=o.flag?o.flag.team:o.points.find(p=>p.team)?.team??null
  if(now!==prev){if(now!==null){changes++;first||=m.ticks}prev=now}
  if(now!==null)hold++
 }
 parentPort.postMessage({...j,w:m.winner,seconds:Math.round(m.ticks/60),alive:m.players.map(p=>p.count),scores:[...teamScores(m).values()],changes,hold:Math.round(hold/60),first:first/60})
}
