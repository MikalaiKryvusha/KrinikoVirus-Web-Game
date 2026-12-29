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
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {execFileSync} from 'node:child_process'
import {mkdirSync,rmSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {parseArgs} from 'node:util'
const load=(dir,file)=>import(pathToFileURL(resolve(dir,file)).href)
if(!isMainThread){
  const {now,old,players,level}=workerData
  const {createMatch,step,STEP}=await load(now,'match.js')
  const fresh=(await load(now,'ai.js')).decide,former=(await load(old,'ai.js')).decide
  parentPort.on('message',({mode,seed,seat})=>{
    globalThis.brains=Array.from({length:players},(_,i)=>i===seat?fresh:former)
    const m=createMatch(1280,760,seed,mode,true,3,3,Array.from({length:players},(_,i)=>({role:'ai',team:i+1,color:i+1,level,temper:1+(seed+i)%5})),true)
    while(m.winner===null&&m.ticks<330/STEP)step(m)
    const size=m.players.map(p=>p.count),large=size.indexOf(Math.max(...size))
    parentPort.postMessage({mode,win:m.winner>0?Number(m.winner-1===seat):m.winner===null?Number(large===seat):.5})
  })
}else{
  const {values:o}=parseArgs({options:{base:{type:'string',default:'HEAD'},core:{type:'string',default:'web'},modes:{type:'string',default:'last,time,domination,ctf,growth,survival,hunt'},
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
    const n=Number(o.players),[from,to]=o.seeds.split('-').map(Number),jobs=[],wins={},began=Date.now()
    for(const mode of o.modes.split(','))for(let seed=from;seed<=to;seed++)for(const k of [0,1])jobs.push({mode,seed,seat:(seed+k)%n})
    const total=jobs.length
    await Promise.all(Array.from({length:Number(o.workers)},()=>new Promise((done,fail)=>{
      const w=new Worker(new URL(import.meta.url),{workerData:{now,old,players:n,level:Number(o.level)}}),next=()=>jobs.length?w.postMessage(jobs.shift()):(w.terminate(),done())
      w.on('message',({mode,win})=>{(wins[mode]??=[]).push(win);next()});w.on('error',fail);next()
    })))
    console.log(`${total} matches in ${Math.round((Date.now()-began)/1000)} s, ${n} colonies of level ${o.level}, ${o.core} against ${o.base}, even is ${Math.round(100/n)}%`)
    for(const [mode,list] of Object.entries(wins)){
      const p=list.reduce((a,b)=>a+b)/list.length,error=196*Math.sqrt(p*(1-p)/list.length),gap=100*(p-1/n)
      console.log(mode.padEnd(11),Math.round(100*p)+'% ±'+Math.round(error),gap>error?'stronger':gap<-error?'WEAKER':'no difference shown')
    }
  }finally{rmSync(root,{recursive:true,force:true})}
}
