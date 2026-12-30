// Follow the same living colony through growth, flight and mass loss.
// No state injection or timing claims. The benchmark supplies the scenario.
import {createRequire} from 'node:module'
import {serve} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url),{chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch()
try{
 const p=await browser.newPage()
 await p.goto('http://127.0.0.1:'+server.address().port+'/')
 await p.waitForSelector('#play')
 for(const ratio of [1,4/3,853/533,16/9,19.5/9,21/9]){
   const result=await p.evaluate(async ratio=>{
     const {pressureMatch,advancePressure}=await import('./benchmark.js')
     const h=Math.round(Math.sqrt(1000000/ratio)),m=pressureMatch(Math.round(h*ratio),h)
     let flight=0,far=0
     const events=[],initial=m.players[0].count
     for(let i=0;i<1470;i++){
       const before=m.players[1].kills
       advancePressure(m)
       const blast=m.boosts.blasts.at(-1)
       if(!blast)continue
       if(blast.from===m.ticks){
         if(m.units.some(u=>!u.alive)||m.players.reduce((n,p)=>n+p.count,0)!==m.units.length)throw Error('Stale victims')
         events.push({kind:blast.kind,owner:blast.owner,tick:m.ticks,
           size:m.players[0].count,deaths:blast.victims.filter(u=>u.team===0).length,kills:m.players[1].kills-before})
       }
       if(blast.kind==='wave'){
         const f=m.players[0].flags[0]
         flight=Math.max(flight,m.units.filter(u=>u.team===0&&u.flight).length)
         far=Math.max(far,m.units.filter(u=>u.team===0&&(u.x-f.x)**2+(u.y-f.y)**2>200**2).length)
       }
     }
     return {initial,events,flight,far,winner:m.winner}
   },ratio)
   const {initial,events,flight,far,winner}=result
   console.log(ratio.toFixed(2),JSON.stringify(result))
   assert.equal(initial,110)
   assert.deepEqual(events.map(e=>[e.tick,e.kind,e.owner]),[[781,'wave',1],[1321,'biobomb',1]])
   assert.ok(events[0].size>720&&flight>500&&far>500)
   assert.ok(events[1].deaths>200&&events[1].kills>=events[1].deaths)
   assert.equal(winner,null)
 }
}finally{await browser.close();server.close()}
