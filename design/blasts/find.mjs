// Look for real moments worth filming. Computer players meet on many maps, and
// every blast is judged by what it did to the crowd around it.
//   node design/blasts/find.mjs [first map] [last map]
import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {createMatch,step} from '../../web/match.js'
// The field and the colonies of record.mjs.
export const VIEW={width:853,height:533},FIELD=[1264,790]
export const SEATS=[0,1,2,3].map(i=>({seat:i,role:'ai',color:i+1,team:i+1,level:5,temper:4,control:'mouse'}))
const NEAR=160,WATCH=6000
function moments(seed){
  const m=createMatch(...FIELD,seed,'last',true,3,3,SEATS.map(s=>({...s,control:null})),true),found=[]
  let last=null
  while(m.winner===null&&m.ticks<WATCH){
    step(m)
    const b=m.boosts.blasts.at(-1)
    if(!b||b===last)continue
    last=b
    const far=u=>Math.hypot(u.x-b.x,u.y-b.y),foes=m.units.filter(u=>u.team!==b.owner),mine=m.units.filter(u=>u.team===b.owner)
    found.push({seed,kind:b.kind,tick:m.ticks,x:Math.round(b.x),y:Math.round(b.y),owner:b.owner,dead:b.victims.length,
      near:foes.filter(u=>far(u)<NEAR).length,wide:foes.filter(u=>far(u)<NEAR*2).length,mine:mine.filter(u=>far(u)<NEAR).length})
  }
  return found
}
if(!isMainThread)parentPort.on('message',seed=>parentPort.postMessage(moments(seed)))
else if(process.argv[1]?.endsWith('find.mjs')){
  const [from=1,to=240]=process.argv.slice(2).map(Number),seeds=Array.from({length:to-from+1},(_,i)=>from+i),all=[]
  await Promise.all(Array.from({length:8},()=>new Promise((done,fail)=>{
    const w=new Worker(new URL(import.meta.url)),next=()=>seeds.length?w.postMessage(seeds.shift()):(w.terminate(),done())
    w.on('message',list=>{all.push(...list);next()});w.on('error',fail);next()
  })))
  // Keep the edges and the scores at the top out of the way.
  const clear=q=>q.x>300&&q.x<FIELD[0]-300&&q.y>230&&q.y<FIELD[1]-190
  for(const [kind,worth] of [['biobomb',q=>q.dead*2+q.near],['wave',q=>q.near+.5*q.wide]]){
    const list=all.filter(q=>q.kind===kind)
    console.log(kind,list.length,'blasts · average dead',(list.reduce((n,q)=>n+q.dead,0)/list.length).toFixed(1),'near',(list.reduce((n,q)=>n+q.near,0)/list.length).toFixed(1))
    for(const q of list.filter(clear).sort((a,b)=>worth(b)-worth(a)).slice(0,8))console.log(JSON.stringify(q))
  }
}
