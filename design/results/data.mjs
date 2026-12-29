// Isolated KUIPS fixture. Reproduce the 2.1.0 results screen with the
// released engine. The game itself does not collect or transmit a history.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_results_design.md]
import {createMatch,step,STEP,palette} from '../../web/match.js'
import {strings} from '../../web/text.js'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='dist/results/'
mkdirSync(dir,{recursive:true})
const roster=[1,1,2,2].map((team,i)=>({role:'ai',color:i+1,team,level:[7,4,5,6][i],temper:3}))
const h=Math.round(Math.sqrt(1000000*390/844))
const m=createMatch(Math.round(h*844/390),h,4,'domination',true,3,3,roster,false)
const initial=m.players.map(p=>p.count)
const data={initial,teams:roster.map(p=>p.team),series:[],events:[],peaks:initial.map(value=>({value,tick:0})),fps:1/STEP,colors:palette.slice(0,4)}
const snapshots=new Map(),peakFrames=[]
const snapshot=()=>({tick:m.ticks,count:m.players.map(p=>p.count),kills:m.players.map(p=>p.kills),born:m.players.map(p=>p.born),
  lost:m.players.map((p,i)=>initial[i]+p.born-p.count),score:Object.values(m.objective.scores)})
const sample=()=>snapshots.set(m.ticks,snapshot())
function event(kind,team,what){
  sample()
  data.events.push({kind,team,what,tick:m.ticks})
}
sample()
let leading=0
while(m.winner===null&&m.ticks<36000){
  const before=m.objective.points.map(p=>p.team)
  step(m)
  if(m.ticks%data.fps===0)sample()
  for(const [i,p] of m.players.entries()){
    if(p.count>data.peaks[i].value){
      data.peaks[i]={value:p.count,tick:m.ticks}
      peakFrames[i]=snapshot()
    }
  }
  for(const [i,p] of m.objective.points.entries()){
    if(p.team!==before[i])event(p.team?'capture':'neutral',p.team||before[i],p.name)
  }
  const [a,b]=Object.values(m.objective.scores)
  if(a!==b&&leading!==(a>b?1:2)){
    leading=a>b?1:2;event('lead',leading)
  }
}
event('won',m.winner)
for(const p of peakFrames.filter(Boolean))snapshots.set(p.tick,p)
data.series=[...snapshots.values()].sort((a,b)=>a.tick-b.tick)
data.winner=m.winner
const final=data.series.at(-1)
assert.equal(m.winner,1)
assert.deepEqual(final.score,[100,48])
assert.deepEqual(final.count,[525,211,0,0])
assert.deepEqual(final.kills,[56,79,56,79])
assert(data.series.every((v,i)=>!i||v.tick>data.series[i-1].tick))
assert(data.events.every(e=>snapshots.has(e.tick)))
assert.deepEqual(snapshots.get(45*data.fps).count,[147,77,12,5])
assert.deepEqual(snapshots.get(45*data.fps).score,[15,21])
assert(data.peaks.every((peak,i)=>snapshots.get(peak.tick).count[i]===peak.value))
const keys=['teamWin','team','cpu','player','total','points','again','menu','kills','born','domination','teamScore','teamResult']
const labels=Object.fromEntries(['ru','en'].map(lang=>[lang,Object.fromEntries(keys.map(k=>[k,strings[lang][k]]))]))
const template=readFileSync('design/results/proposal.html','utf8')
const url=file=>'data:image/webp;base64,'+readFileSync(file).toString('base64')
const page=template.replace('__DATA__',()=>JSON.stringify(data)).replace('__LABELS__',()=>JSON.stringify(labels))
  .replace('__SKY__',url('web/field-e.webp')).replace('__FIELD__',url('design/gallery/domination-ru.webp'))
  .replace('__CSS__',()=>readFileSync('design/results/proposal.css','utf8'))
  .replace('__APP__',()=>readFileSync('design/results/proposal.js','utf8'))
  .replace('__MENU__',url('design/flow-map/screens/mobile.webp')).replace('__BRIEF__',url('design/flow-map/screens/brief.webp'))
  .replace('__BASE__',url('design/flow-map/screens/results.webp'))
writeFileSync(dir+'index.html',page)
writeFileSync(dir+'match.json',JSON.stringify(data))
console.log('Final',JSON.stringify(final),'samples',data.series.length,'peaks',JSON.stringify(data.peaks))
console.log('Events',JSON.stringify(data.events))
