// Player response to the visible warning. The opponent is the unmodified
// 4/3 bot. At each half-second observation the pilot sees a binary cue only.
import {createMatch,step,flag,moveFlag,dist2,nearest,STEP} from '../web/match.js'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import assert from 'node:assert/strict'

function run(seed,id,boosts,early){
  const roster=[0,1].map(i=>({role:i===id?'human':'ai',color:i+1,team:i+1,level:4,temper:3}))
  const m=createMatch(1280,720,seed,'growth',true,4,3,roster,boosts,2)
  const p=m.players[id],moves=[]
  while(m.winner===null){
    step(m)
    if(m.winner!==null||m.ticks%30!==0)continue
    const sites=m.sites.map(({x,y,life})=>({x,y,warning:life<=5}))
    const pole=p.flags[0]
    const current=pole&&sites.find(s=>!dist2(s,pole))
    const options=sites.filter(s=>!s.warning)
    if(current&&(!early||!current.warning||!options.length))continue
    if(!options.length)continue
    const next=pole?nearest(pole,options):options[0]
    if(pole)assert.ok(moveFlag(m,id,pole,next))
    else assert.equal(flag(m,id,next),'add')
    moves.push([m.ticks,Math.round(next.x),Math.round(next.y),!!current])
  }
  return {seed,id,boosts,early,moves,win:m.winner===p.team,draw:m.winner===-1,
    counts:m.players.map(q=>q.count),born:p.born,ticks:m.ticks}
}

if(isMainThread){
  const jobs=[]
  for(const start of [101,501])for(let seed=start;seed<start+12;seed++)
    for(const id of [0,1])for(const boosts of [false,true])jobs.push([seed,id,boosts])
  for(let i=0;i<6;i++){
    const worker=new Worker(new URL(import.meta.url),{workerData:jobs.filter((_,k)=>k%6===i)})
    worker.on('message',r=>console.log(JSON.stringify(r)))
  }
}else for(const job of workerData){
  const wait=run(...job,false),early=run(...job,true)
  const changed=early.moves.some(move=>move[3])
  if(!changed)assert.deepEqual({...early,early:false},wait)
  parentPort.postMessage({wait,early,changed})
}
