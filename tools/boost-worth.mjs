// What is a pickup worth? Two equal computer players meet, and the first
// pickup of the match is swapped for each kind in turn. Everything up to the
// pickup is the same, so the difference comes from the kind alone.
//
//   node tools/boost-worth.mjs --seeds 1-60 --mode last --level 5 [--kinds wave,biobomb]
//
// Prints how often the collector wins, and its share of all viruses 5, 15 and
// 30 seconds later.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {parseArgs} from 'node:util'
import {createMatch,step,STEP} from '../web/match.js'
const ALL=['rush','reserve','wave','immunity','berserk','biobomb','fertility','budding','phobia'],AFTER=[5,15,30],LIMIT=150/STEP
if(!isMainThread){
  const {mode,level}=workerData
  parentPort.on('message',({seed,kind})=>{
    const m=createMatch(1280,760,seed,mode,true,3,3,[1,2].map(i=>({role:'ai',team:i,color:i,level,temper:3})),true)
    const shares=[];let owner=null,at=0
    while(m.winner===null&&m.ticks<LIMIT){
      if(m.boosts.item&&owner===null)m.boosts.item.kind=kind
      // One pickup only, the rest of the match is played without.
      if(owner!==null){m.boosts.item=null;m.boosts.next=Infinity}
      step(m)
      if(owner===null){
        owner=[0,1].find(i=>m.boosts.effects[i][kind])??null
        at=m.ticks
      }
      if(owner!==null&&AFTER.includes((m.ticks-at)*STEP))shares.push(m.players[owner].count/(m.players[0].count+m.players[1].count))
    }
    if(owner===null)return parentPort.postMessage(null)
    const [a,b]=[m.players[owner],m.players[1-owner]]
    while(shares.length<AFTER.length)shares.push(a.count/Math.max(1,a.count+b.count))
    parentPort.postMessage({kind,win:m.winner===null?Number(a.count>b.count):Number(m.winner===a.team),shares})
  })
}else{
  const {values:o}=parseArgs({options:{seeds:{type:'string',default:'1-60'},mode:{type:'string',default:'last'},level:{type:'string',default:'5'},workers:{type:'string',default:'8'},kinds:{type:'string',default:ALL.join()}}})
  const KINDS=o.kinds.split(',')
  const [from,to]=o.seeds.split('-').map(Number),jobs=[],results=[]
  for(let seed=from;seed<=to;seed++)for(const kind of KINDS)jobs.push({seed,kind})
  await Promise.all(Array.from({length:Number(o.workers)},()=>new Promise((done,fail)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:{mode:o.mode,level:Number(o.level)}}),next=()=>jobs.length?w.postMessage(jobs.shift()):(w.terminate(),done())
    w.on('message',r=>{if(r)results.push(r);next()});w.on('error',fail);next()
  })))
  console.log(o.mode+', level '+o.level+', maps '+o.seeds)
  const mean=l=>l.reduce((a,b)=>a+b,0)/l.length
  for(const kind of KINDS){
    const l=results.filter(r=>r.kind===kind)
    if(l.length)console.log(kind.padEnd(10),String(l.length).padStart(3),'wins',(100*mean(l.map(r=>r.win))).toFixed(0).padStart(3)+'% ±'+(196*Math.sqrt(.25/l.length)).toFixed(0),' share',AFTER.map((s,i)=>s+'s '+(100*mean(l.map(r=>r.shares[i]))).toFixed(0)+'%').join('  '))
  }
}
