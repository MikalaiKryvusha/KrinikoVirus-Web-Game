// A study of the rules before 2.0.0. Flags may now step aside and one colony
// thinks per tick, so repeat it on tag v1.6.1.
// Compare both seats against one reference. Record actual behaviour and
// replay the planner on the same visible inputs with public history removed.
import {createMatch,step,dist2,STEP,RADIUS,CRUISE} from '../web/match.js'
import {decide} from '../web/ai.js'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import assert from 'node:assert/strict'

function run(seed,boosts,level,temper,id){
  const roster=[0,1].map(i=>({role:'ai',color:i+1,team:i+1,level:i===id?level:4,temper:i===id?temper:3}))
  const m=createMatch(1280,720,seed,'time',true,4,3,roster,boosts,1)
  const p=m.players[id]
  const result={seed,boosts,level,temper,id,turns:0,depth:0,split:0,groups:0,history:0,changed:0,stage:0,attack:0,item:0,retreat:0}
  let wasDue=false
  while(m.winner===null){
    const due=p.nextBot===m.ticks+1&&p.count>0
    const sites=m.spawned
    let original,blank
    if(due && (m.sightings.sites.length>=2 || m.sightings.items.length>=2)){
      // The first player moves before the second. Exclude joint turns
      // when a change to the opponent flag could enter the comparison.
      if(id===0||m.players[0].nextBot!==m.ticks+1){
        const copy={...m,ticks:m.ticks+1,sites:m.sites.map(({x,y})=>({x,y}))}
        const plan=sightings=>{
          const trace={}
          decide({...copy,sightings},RADIUS,CRUISE,id,STEP,trace)
          return JSON.stringify(trace.path[0])
        }
        original=plan(m.sightings)
        blank=plan({sites:[],items:[]})
      }
    }
    const before=m.sites.length
    step(m)
    if(due){
      const plan=p.plan
      assert.equal(plan.tick,m.ticks)
      result.turns++
      result.depth=Math.max(result.depth,plan.path.length)
      const kind=plan.path[0].type
      if(['stage','attack','item','retreat'].includes(kind))result[kind]++
      if(!wasDue)result.reaction=m.ticks
      wasDue=true
      if(original && sites===m.spawned && before===m.sites.length){
        assert.equal(original,JSON.stringify(plan.path[0]))
        result.history++
        if(blank!==original)result.changed++
      }
      if(p.flags.length===2)result.split++
    }
    if(m.ticks%60===0&&p.flags.length===2){
      const [a,b]=p.flags
      let left=0,right=0
      for(const u of m.units)if(u.team===id){
        const atA=dist2(u,a)<=RADIUS**2,atB=dist2(u,b)<=RADIUS**2
        if(atA&&!atB)left++
        if(atB&&!atA)right++
      }
      if(Math.min(left,right)>=10)result.groups++
    }
  }
  return {...result,win:m.winner===p.team,draw:m.winner===-1}
}
if(isMainThread){
  const jobs=[]
  for(let level=1;level<=7;level++)for(let temper=1;temper<=5;temper++)
    // The first eight maps favour seat one 7:1. The second eight reverse it.
    for(const seed of [101,102,103,104,501,502,503,504,105,106,107,108,505,506,513,514])for(const boosts of [false,true])for(const id of [0,1])
      jobs.push([seed,boosts,level,temper,id])
  for(let i=0;i<8;i++){
    const worker=new Worker(new URL(import.meta.url),{workerData:jobs.filter((_,k)=>k%8===i)})
    worker.on('message',r=>console.log(JSON.stringify(r)))
  }
}else for(const job of workerData)parentPort.postMessage(run(...job))
