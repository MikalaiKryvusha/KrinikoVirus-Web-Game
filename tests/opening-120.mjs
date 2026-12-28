// Isolate the flag timing on fixed maps. No change to a site, spawn,
// random stream or birth. Both colonies aim at the original marker.
import {createMatch,step,flag,dist2,FIRST_SITE,STEP} from '../web/match.js'
import assert from 'node:assert/strict'
for(const start of [101,501])for(let seed=start;seed<start+24;seed++){
  const m0=createMatch(1280,720,seed,'growth',false,4,3,null,false,1)
  while(m0.ticks<FIRST_SITE)step(m0)
  const {x,y}=m0.sites[0]
  const d=[[.21,.79],[.79,.21]].map(([u,v])=>dist2({x,y},{x:u*m0.w,y:v*m0.h}))
  const near=+(d[1]<d[0])
  for(const delay of [0,5,10,-5,-10]){
    const m=createMatch(1280,720,seed,'growth',false,4,3,null,false,1)
    const births=[null,null]
    const orders=[0,1].map(i=>FIRST_SITE+Math.max(0,i===near?delay:-delay)/STEP)
    while(m.winner===null){
      for(const i of [0,1])if(m.ticks===orders[i]){
        assert.equal(m.sites[0].x,x)
        assert.equal(m.sites[0].y,y)
        assert.equal(flag(m,i,{x,y}),'add')
      }
      step(m)
      for(const p of m.players)if(!births[p.id]&&p.born)births[p.id]=m.ticks
    }
    const [a,b]=births.map(t=>t??Infinity)
    const first=a===b?0:a<b?1:2
    console.log(JSON.stringify({seed,delay,near:near+1,births,first,winner:m.winner,counts:m.players.map(p=>p.count)}))
  }
}
