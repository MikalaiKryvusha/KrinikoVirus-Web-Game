// Does a change of the computer players make them stronger? The present mind
// plays against the one of a commit, under the present rules, on the same maps
// with rotating seats. With three or four colonies one new player meets the old
// ones, so an even result is a third or a quarter.
//
//   node tools/ai-duel.mjs --base HEAD --modes hunt,ctf --players 3 --seeds 1-100
//
// Take a hundred maps or more before you believe a number. Forty matches showed
// 42% where a hundred and sixty showed 25%, see EXP-0044. --core reads the
// present side from another folder than web/, --level sets the level of all.
// Every run rotates through all seats, alternates the levels in --level 4,7
// across maps and counts only victories declared by the real engine.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {execFileSync} from 'node:child_process'
import {mkdirSync,rmSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'
const load=(dir,file)=>import(pathToFileURL(resolve(dir,file)).href)
if(!isMainThread){
  const {now,old,players,levels,control}=workerData
  const {createMatch,step,STEP}=await load(now,'match.js')
  const fresh=(await load(now,'ai.js')).decide,baseline=(await load(old,'ai.js')).decide
  // Older brains expect their original population parameter when estimating
  // hunger. Preserve their input without constraining either player's births.
  const {CAP}=await load(old,'match.js')
  const former=CAP===undefined?baseline:(m,...args)=>baseline({...m,capacity:CAP},...args)
  parentPort.on('message',({mode,seed,seat})=>{
    const level=levels[seed%levels.length]
    globalThis.brains=Array.from({length:players},(_,i)=>i===seat&&!control?fresh:former)
    const m=createMatch(1280,760,seed,mode,true,3,3,Array.from({length:players},(_,i)=>({role:'ai',team:i+1,color:i+1,level,temper:1+(seed+i)%5})),true)
    while(m.winner===null&&m.ticks<330/STEP)step(m)
    parentPort.postMessage({mode,seed,seat,level,winner:m.winner,ticks:m.ticks})
  })
}else{
  const {values:o}=parseArgs({options:{base:{type:'string',default:'HEAD'},core:{type:'string',default:'web'},modes:{type:'string',default:'last,time,domination,ctf,growth,survival,hunt'},
    paired:{type:'boolean'},control:{type:'boolean'},out:{type:'string'},
    players:{type:'string',default:'2'},seeds:{type:'string',default:'1-100'},level:{type:'string',default:'7'},workers:{type:'string',default:'14'}}})
  // Two private copies. The rules come from the present side, each colony asks
  // the mind of its own side.
  const root='.work/ai-duel-'+process.pid,now=root+'/now',old=root+'/old'
  const hook=text=>{
    const call='const target=decide({w,h,mode'
    if(text.split(call).length!==2)throw Error('botTurn() in match.js has moved, adapt tools/ai-duel.mjs')
    return text.replace(call,'const target=(globalThis.brains?.[player.id]??decide)({w,h,mode')
  }
  const put=(dir,read,files)=>{mkdirSync(dir,{recursive:true});for(const f of files)writeFileSync(dir+'/'+f,f==='match.js'&&dir===now?hook(read(f)):read(f))}
  put(now,f=>readFileSync(o.core+'/'+f,'utf8'),readdirSync(o.core).filter(f=>f.endsWith('.js')))
  const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:64e6})
  put(old,f=>git('show',o.base+':web/'+f),git('ls-tree','--name-only',o.base+':web').split('\n').filter(f=>f.endsWith('.js')))
  try{
    const n=Number(o.players),[from,to]=o.seeds.split('-').map(Number),jobs=[],began=Date.now()
    const levels=o.level.split(',').map(Number),records=[]
    if(![2,3,4].includes(n)||!levels.every(l=>Number.isInteger(l)&&l>=1&&l<=7)||!(from<=to)||!(Number(o.workers)>0))throw Error('Invalid tournament')
    for(const mode of o.modes.split(','))for(let seed=from;seed<=to;seed++)for(let k=0;k<n;k++)jobs.push({mode,seed,seat:(seed+k)%n})
    const total=jobs.length
    await Promise.all(Array.from({length:Number(o.workers)},()=>new Promise((done,fail)=>{
      const w=new Worker(new URL(import.meta.url),{workerData:{now,old,players:n,levels,control:o.control}}),next=()=>jobs.length?w.postMessage(jobs.shift()):(w.terminate(),done())
      w.on('message',row=>{
        records.push(row)
        if(records.length%20===0)console.log(records.length+'/'+total,Math.round((Date.now()-began)/1000)+' s')
        next()
      });w.on('error',fail);next()
    })))
    console.log(`${total} matches in ${Math.round((Date.now()-began)/1000)} s, ${n} colonies of level ${o.level}, ${o.core} against ${o.base}, even is ${Math.round(100/n)}%`)
    if(records.length!==total)throw Error('Incomplete rotation')
    records.sort((a,b)=>a.mode.localeCompare(b.mode)||a.seed-b.seed||a.seat-b.seat)
    if(o.out)writeFileSync(o.out,JSON.stringify({players:n,base:git('rev-parse',o.base).trim(),control:!!o.control,records})+'\n')
    for(const mode of o.modes.split(','))for(const level of levels.length===1?[null]:[null,...levels]){
      const rows=records.filter(r=>r.mode===mode&&(!level||r.level===level))
      if(rows.length)console.log(mode,level??'all',JSON.stringify(pairedResult(rows,n)))
    }
  }finally{rmSync(root,{recursive:true,force:true})}
}

// Each map, not each seat, is an independent observation. The contrast is
// the candidate's win rate minus the mean win rate of one old opponent.
function pairedResult(rows,n){
  let wins=0,losses=0,draws=0,timeouts=0,positive=0,negative=0
  const differences=[]
  for(let i=0;i<rows.length;i+=n){
    let delta=0
    for(let j=0;j<n;j++){
      const r=rows[i+j]
      if(r.seed!==rows[i].seed||r.seat!==j)throw Error('Unpaired map')
      if(r.winner===null)timeouts++
      else if(r.winner===-1)draws++
      else if(r.winner===j+1){wins++;delta+=n-1}
      else{losses++;delta--}
    }
    if(delta>0)positive++
    if(delta<0)negative++
    differences.push(delta/(n*(n-1)))
  }
  const maps=differences.length,mean=differences.reduce((a,b)=>a+b)/maps
  const se=Math.sqrt(differences.reduce((s,d)=>s+(d-mean)**2,0)/(maps*(maps-1)))
  // Under equal duel strength the direction of a non-tied map is a fair coin.
  const k=positive+negative
  let term=2**(-k),tail=term
  for(let i=1;i<=Math.min(positive,negative);i++){term*=(k-i+1)/i;tail+=term}
  return {maps,wins,losses,draws,timeouts,rate:wins/rows.length,old:losses/(n-1)/rows.length,
    gap:mean,ci95:[mean-1.96*se,mean+1.96*se],positive,negative,signP:n===2?Math.min(1,2*tail):undefined}
}
