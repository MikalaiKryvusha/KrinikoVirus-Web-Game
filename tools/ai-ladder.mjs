// The ladder of the seven levels. Every pair of levels meets on the same maps
// and swaps seats, then one rating per level is fitted to all results at once
// (Bradley and Terry, the model behind Elo). Ratings are read in points of
// Elo, 100 points mean 64% of the matches.
//
//   node tools/ai-ladder.mjs --modes last,hunt --seeds 6001-6010
//   node tools/ai-ladder.mjs --pairs 7:4,7:1 --seeds 6001-6040
//   node tools/ai-ladder.mjs --core .work/old/web        measure another build
//
// --players 4 fills a match with four different levels. See tools/README.md.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'

const MODES=['last','time','domination','ctf','growth','survival','hunt'],LEVELS=[1,2,3,4,5,6,7]
if(!isMainThread){
  const {createMatch,step,STEP,teamScores}=await import(workerData.core)
  parentPort.on('message',({mode,seed,seats,minutes})=>{
    const m=createMatch(1280,760,seed,mode,true,3,3,seats.map((level,i)=>({role:'ai',team:i+1,color:i+1,level,temper:3})),true,
      ['last','domination','ctf'].includes(mode)?undefined:minutes)
    while(m.winner===null&&m.ticks<200/STEP)step(m)
    // A match cut short goes to the larger score, or to the larger colony.
    const scores=teamScores(m)
    const place=m.players.map(p=>m.winner===null?(mode==='last'?p.count:scores.get(p.team)):Number(m.winner===p.team))
    parentPort.postMessage({mode,seats,place,seconds:m.ticks*STEP,cut:m.winner===null})
  })
}else{
  const {values:o}=parseArgs({options:{modes:{type:'string',default:MODES.join()},seeds:{type:'string',default:'6001-6010'},pairs:{type:'string'},
    players:{type:'string',default:'2'},minutes:{type:'string',default:'2'},workers:{type:'string',default:'6'},core:{type:'string',default:'web'}}})
  const [from,to=from]=o.seeds.split('-').map(Number),jobs=[]
  const pairs=o.pairs?o.pairs.split(',').map(p=>p.split(':').map(Number)):LEVELS.flatMap(a=>LEVELS.filter(b=>b<a).map(b=>[a,b]))
  for(let seed=from;seed<=to;seed++)for(const mode of o.modes.split(','))
    if(o.players==='4')for(let turn=0;turn<7;turn++)jobs.push({mode,seed,seats:[0,1,2,3].map(i=>LEVELS[(turn+(i+seed)%4*2)%7])})
    else for(const [a,b] of pairs)for(const seats of [[a,b],[b,a]])jobs.push({mode,seed,seats})
  const total=jobs.length,results=[],core=pathToFileURL(resolve(o.core,'match.js')).href,t0=Date.now()
  await Promise.all(Array.from({length:Number(o.workers)},()=>new Promise((done,fail)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:{core}})
    const next=()=>{const job=jobs.shift();if(job)w.postMessage({...job,minutes:Number(o.minutes)});else{w.terminate();done()}}
    w.on('message',r=>{results.push(r);next()})
    w.on('error',fail)
    next()
  })))
  console.log(`${total} matches in ${((Date.now()-t0)/1000).toFixed(0)} s, maps ${from}-${to}, ${o.core}`)
  for(const mode of o.modes.split(',')){
    const won=LEVELS.map(()=>LEVELS.map(()=>0)),met=LEVELS.map(()=>LEVELS.map(()=>0)),list=results.filter(r=>r.mode===mode)
    for(const {seats,place} of list)seats.forEach((a,i)=>seats.forEach((b,j)=>{
      if(i===j||a===b)return
      met[a-1][b-1]++
      won[a-1][b-1]+=place[i]>place[j]?1:place[i]===place[j]?.5:0
    }))
    const share=(a,b)=>met[a-1][b-1]?100*won[a-1][b-1]/met[a-1][b-1]:NaN
    if(o.pairs){
      console.log(mode.padEnd(11)+pairs.map(([a,b])=>{
        const p=share(a,b)/100
        return `${a}:${b} ${(100*p).toFixed(0)}% ±${(196*Math.sqrt(Math.max(p*(1-p),.02)/met[a-1][b-1])).toFixed(0)}`
      }).join('   ')+`   cut ${list.filter(r=>r.cut).length}/${list.length}`)
      continue
    }
    // Half a win and half a loss against an average player keep a clean
    // sweep finite.
    let rate=LEVELS.map(()=>1)
    for(let round=0;round<500;round++){
      rate=rate.map((r,i)=>(won[i].reduce((n,v)=>n+v,0)+.5)/(met[i].reduce((n,v,j)=>n+(j===i?0:v/(r+rate[j])),0)+1/(r+1)))
      const middle=Math.exp(rate.reduce((n,r)=>n+Math.log(r),0)/7)
      rate=rate.map(r=>r/middle)
    }
    const elo=rate.map(r=>400*Math.log10(r))
    const error=rate.map((r,i)=>196*4/Math.LN10/Math.sqrt(met[i].reduce((n,v,j)=>n+(j===i?0:v*r*rate[j]/(r+rate[j])**2),0)))
    console.log(mode.padEnd(11)+'rating '+elo.map((v,i)=>`${i+1}: ${v.toFixed(0).padStart(4)}`).join('  ')+`  ±${(error.reduce((n,v)=>n+v,0)/7).toFixed(0)}`+
      `   7:4 ${share(7,4).toFixed(0)}%  4:1 ${share(4,1).toFixed(0)}%  7:1 ${share(7,1).toFixed(0)}%   ${(list.reduce((n,r)=>n+r.seconds,0)/list.length).toFixed(0)} s, cut ${list.filter(r=>r.cut).length}`)
  }
}
