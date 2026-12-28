// A room replays the same match on every device. Play seeded matches between
// computer players in Chromium and WebKit and compare every second.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browsers=await Promise.all([chromium.launch(),webkit.launch()])
try{
  const pages=await Promise.all(browsers.map(async b=>{
    const p=await b.newPage()
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=en')
    await p.waitForSelector('#play')
    return p
  }))
  const seconds=Number(process.argv[2]??45)
  await Promise.all(['last','domination','ctf','hunt','time','survival'].map(async(mode,i)=>{
    const run=async([mode,seed,seconds])=>{
      const {createMatch,step,STEP}=await import('./match.js')
      const roster=[7,6,5,7].map((level,k)=>({role:'ai',team:k+1,color:k+1,level,temper:1+(k+seed)%5}))
      const m=createMatch(1333,750,seed,mode,true,3,3,roster,true)
      const marks=[]
      let h=0
      while(m.ticks<seconds/STEP&&m.winner===null){
        step(m)
        if(m.ticks%60===0){
          for(const u of m.units){h=Math.imul(h^Math.round(u.x*1000),16777619);h=Math.imul(h^Math.round(u.y*1000),16777619)}
          marks.push((h>>>0).toString(16)+':'+m.players.map(p=>p.count).join('/'))
        }
      }
      return marks
    }
    const [a,b]=await Promise.all(pages.map(p=>p.evaluate(run,[mode,31+i,seconds])))
    const split=a.findIndex((v,k)=>v!==b[k])
    assert.equal(a.length,b.length,mode+' ends at another second')
    assert.equal(split,-1,mode+' differs after '+(split+1)+' s '+a[split]+' '+b[split])
    console.log(mode,'identical for',a.length,'s, sizes',a.at(-1).split(':')[1])
  }))
}finally{await Promise.all(browsers.map(b=>b.close()));server.close()}
