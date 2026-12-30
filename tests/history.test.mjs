// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_220.md] Compare the same completed KUIPS round with and without observation.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,modeSeconds,teamScores} from '../web/match.js'
import {MatchHistory} from '../web/history.js'

function game(mode,teams=[1,1,2,2]){
  const h=Math.round(Math.sqrt(1000000*390/844))
  const roster=teams.map((team,i)=>({role:'ai',color:i+1,team,level:[7,4,5,6][i],temper:3}))
  return createMatch(Math.round(h*844/390),h,4,mode,true,3,3,roster,false)
}
test('KUIPS B: every second, first peaks, exact events and last partial second',()=>{
  const m=game('domination'),control=game('domination')
  const history=m.history=new MatchHistory(m)
  const peaks=m.players.map(p=>({tick:0,n:p.count}))
  while(m.winner===null&&m.ticks<7000){
    step(m);step(control)
    for(const p of m.players)if(peaks[p.id].n<p.count)peaks[p.id]={n:p.count,tick:m.ticks}
  }
  // Map 4 with the 3.2.0 players. Values independently sampled from the
  // engine without MatchHistory, including the first claim by team 2.
  assert.equal(m.ticks,5743)
  assert.equal(m.winner,1)
  assert.deepEqual(m.units,control.units)
  for(let i=0;i<=m.ticks;i+=60)assert.ok(history.samples.has(i),'sample '+i)
  const middle=history.samples.get(2700)
  assert.deepEqual(middle.count,[265,3,12,1])
  assert.deepEqual(middle.score,[2,24])
  const end=history.samples.get(m.ticks)
  assert.deepEqual(end.score,[100,14])
  assert.deepEqual(end.count,[580,74,9,0])
  assert.deepEqual(end.lost,[436,123,107,110])
  assert.deepEqual(m.players.map(p=>history.totalBorn(p)),[1016,197,116,110])
  assert.deepEqual(history.events[0],{tick:1027,kind:'capture',team:2,what:'A'})
  assert.equal(history.events.at(-1).kind,'won')
  for(const event of history.events)assert.ok(history.samples.has(event.tick))
  for(const [i,p] of peaks.entries()){
    assert.equal(history.peaks[i].tick,p.tick)
    assert.equal(history.samples.get(p.tick).count[i],p.n)
  }
})
for(const mode of Object.keys(modeSeconds))test(mode+' handles sparse team IDs, rewind and a short finish',()=>{
  const m=game(mode,[4,2,4])
  const h=m.history=new MatchHistory(m)
  const starting=mode==='survival'?12:110
  assert.ok(m.players.every(p=>h.totalBorn(p)===starting))
  for(let i=0;i<121;i++)step(m)
  assert.ok(h.samples.has(120))
  Object.assign(m,game(mode,[4,2,4]))
  h.reset(m)
  assert.ok(m.players.every(p=>h.totalBorn(p)===starting))
  assert.deepEqual([...h.samples.keys()],[0])
  assert.deepEqual(h.events,[])
  const [a,b,c]=m.players
  if(m.objective)m.objective.scores[4]=100
  else if(mode==='last'){m.units=[];for(const p of m.players)p.count=0}
  else m.limitSeconds=1/60
  if(mode==='survival'){a.longest=61;c.longest=62;b.longest=60}
  if(mode==='hunt'){a.huntScore=4;c.huntScore=3}
  step(m)
  assert.notEqual(m.winner,null)
  assert.deepEqual(h.teams,[4,2])
  const final=h.samples.get(1)
  assert.deepEqual(final.score,mode==='last'?[0,0]:[...teamScores(m).values()])
  if(mode==='survival')assert.deepEqual(final.score,[62,60])
  if(mode==='hunt')assert.deepEqual(final.score,[7,0])
  if(mode==='time')assert.equal(h.events.at(-1).kind,'tied')
})
test('flag ownership and a Hunter change within an alliance identify the right participants',()=>{
  const ctf=game('ctf',[4,4,2]),hunt=game('hunt',[4,4,2])
  const flag=new MatchHistory(ctf)
  ctf.objective.flag.team=4
  ctf.ticks=1
  flag.record(ctf)
  ctf.objective.flag.team=null
  ctf.ticks++
  flag.record(ctf)
  assert.deepEqual(flag.events.map(e=>[e.kind,e.team]),[['picked',4],['dropped',4]])
  hunt.hunt.queen=hunt.units.find(u=>u.team===1)
  const queens=new MatchHistory(hunt)
  hunt.hunt.queen=hunt.units.find(u=>u.team===0)
  hunt.ticks++
  queens.record(hunt)
  assert.deepEqual(queens.events,[{kind:'newHunter',team:4,what:0,tick:1}])
})
