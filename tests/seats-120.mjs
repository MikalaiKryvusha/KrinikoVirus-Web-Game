// Paired balance observations for 1.2.0. Run with Node, redirect JSONL to a file.
// Only the final score is evaluated twice. Each mode also plays its own game.
import {createMatch,step,outcome,teamScores,dist2,STEP} from '../web/match.js'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import assert from 'node:assert/strict'

function run({seed,mode,boosts,layout,shift,minutes}){
  const n=layout==='trio'?3:layout==='pairs'?4:2
  const roster=Array.from({length:n},(_,i)=>{
    const identity=(i+shift)%(layout==='trio'?3:2)
    const temper=layout==='equal'?3:[2,4,3][identity]
    return {role:'ai',color:i+1,level:4,team:identity+1,temper}
  })
  const m=createMatch(1280,720,seed,mode,true,4,3,roster,boosts,minutes)
  let near,site,first,firstTick,behind,lead15,unequal=false
  const items=[],births=roster.map(()=>null)
  while(m.winner===null && m.ticks<600/STEP){
    const item=m.boosts?.item
    step(m)
    if(m.ticks===180){
      const s=m.sites[0]
      site=[s.x,s.y]
      if(n===2){
        const d=[[.21,.79],[.79,.21]].map(([x,y])=>dist2(s,{x:x*m.w,y:y*m.h}))
        near=d[0]===d[1]?0:roster[+(d[1]<d[0])].team
      }
    }
    const p=m.players
    for(let i=0;i<n;i++)if(!births[i]&&p[i].born)births[i]=m.ticks
    if(!firstTick && births.some(Boolean)){
      firstTick=m.ticks
      const teams=new Set(p.filter(q=>q.born).map(q=>q.team))
      first=teams.size===1?[...teams][0]:0
    }
    if(n===2&&m.ticks===900){
      lead15=p.map(q=>q.count)
      behind=lead15[0]===lead15[1]?0:p[+(lead15[1]<lead15[0])].team
    }
    if(item&&!m.boosts.item&&m.ticks<item.until)items.push([m.ticks,item.kind])
    if(layout!=='trio'&&!boosts) {
      const diff=p[0].kills-p[1].kills+(n===4?p[2].kills-p[3].kills:0)
      if(diff)unequal=true
    }
  }
  assert.notEqual(m.winner,null)
  const score=mode=>Object.fromEntries(teamScores({...m,mode}))
  const hunt=outcome({...m,mode:'kills'}),bloom=outcome({...m,mode:'growth'})
  if(layout!=='trio'&&!boosts){
    assert.equal(unequal,false)
    assert.equal(hunt,bloom)
  }
  return {seed,mode,boosts,layout,shift,minutes,site,near,first,births,behind,lead15,
    seconds:m.ticks*STEP,winner:m.winner,hunt,bloom,kills:score('kills'),alive:score('growth'),items}
}

if(isMainThread){
  const jobs=[]
  for(const start of [101,501])for(let i=0;i<24;i++)for(const boosts of [false,true]){
    for(const mode of ['kills','growth','time','last','survival']){
      for(const layout of ['equal','duel','pairs','trio']){
        if(['pairs','trio'].includes(layout) && (i>=12||!['kills','growth'].includes(mode)))continue
        const repeats=layout==='equal'?1:layout==='trio'?3:2
        for(let shift=0;shift<repeats;shift++){
          const job={seed:start+i,mode,boosts,layout,shift,minutes:mode==='last'?undefined:1}
          jobs.push(job)
          if(layout==='equal'&&i<12&&mode!=='last')jobs.push({...job,minutes:5})
        }
      }
    }
  }
  const workers=Number(process.argv[2]??6)
  assert.ok(Number.isInteger(workers)&&workers>=1&&workers<=16)
  for(let i=0;i<workers;i++){
    const worker=new Worker(new URL(import.meta.url),{workerData:jobs.filter((_,k)=>k%workers===i)})
    worker.on('message',r=>console.log(JSON.stringify(r)))
  }
}else for(const job of workerData)parentPort.postMessage(run(job))
