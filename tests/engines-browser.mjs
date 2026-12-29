// A room replays the same match on every device. Play seeded matches between
// computer players in Chromium and WebKit and compare every second. Three Hunts
// of Grandmasters run to the end, on maps that fell apart before build 301, two
// of them with another winner in each browser. The earliest split came after 56
// seconds, so the short matches could not see it.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium,webkit}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browsers=await Promise.all([chromium.launch(),webkit.launch()])
try{
  const open=()=>Promise.all(browsers.map(async b=>{
    const p=await b.newPage()
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=en')
    await p.waitForSelector('#play')
    return p
  }))
  const seconds=Number(process.argv[2]??45),shared=await open()
  const short=['last','domination','ctf','hunt','time','survival'].map((mode,i)=>({mode,seed:31+i,seconds,levels:[7,6,5,7],w:1333,h:750}))
  const whole=[301,303,313].map(seed=>({mode:'hunt',seed,seconds:300,levels:[7,7,7,7],w:1265,h:791}))
  await Promise.all([...short,...whole].map(async game=>{
    const {mode,seed}=game,name=mode+' '+seed,pages=whole.includes(game)?await open():shared
    const run=async({mode,seed,seconds,levels,w,h:tall})=>{
      const {createMatch,step,STEP}=await import('./match.js')
      const roster=levels.map((level,k)=>({role:'ai',team:k+1,color:k+1,level,temper:1+(k+seed)%5}))
      const m=createMatch(w,tall,seed,mode,true,3,3,roster,true)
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
    const [a,b]=await Promise.all(pages.map(p=>p.evaluate(run,game)))
    const split=a.findIndex((v,k)=>v!==b[k])
    assert.equal(a.length,b.length,name+' ends at another second')
    assert.equal(split,-1,name+' differs after '+(split+1)+' s '+a[split]+' '+b[split])
    console.log(name,'identical for',a.length,'s, sizes',a.at(-1).split(':')[1])
  }))
}finally{await Promise.all(browsers.map(b=>b.close()));server.close()}
