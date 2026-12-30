// Moments of a real match for the flow map. The design server adds this
// script to the game page at /stage.html?scene=results. Computer players play
// a fixed map up to the wanted moment, nothing is drawn by hand.
const scenes={
  zones:{mode:'domination',teams:[1,2],seed:7,until:m=>m.ticks>900&&m.objective.points.some(p=>p.claim>170&&!p.contested)&&m.objective.points.some(p=>p.team)},
  crowded:{mode:'survival',teams:[1,2,3],levels:[1,2,4],seed:5,until:m=>m.ticks>500&&m.players.some(p=>p.count>40)&&m.players.every(p=>p.count)},
  results:{mode:'domination',teams:[1,1,2,2],seed:4,until:()=>false}
}
async function play({mode,teams,levels=[7,4,5,6],seed,until}){
  const click=id=>document.getElementById(id).click()
  localStorage.setItem('kv.roster7',JSON.stringify([0,1,2,3].map(i=>({seat:i,role:teams[i]?'ai':'empty',color:i+1,team:teams[i]??i+1,level:levels[i]??4,temper:3,control:'mouse'}))))
  localStorage.setItem('kv.boosts','off')
  while(!document.getElementById('play')||document.getElementById('boot'))await new Promise(done=>setTimeout(done,50))
  const now=Date.now
  Date.now=()=>seed
  click('play');click(mode);click('begin')
  Date.now=now
  click('action')
  const {step}=await import('./match.js')
  while(match.winner===null&&!until(match))step(match)
  // Keep the text layer and picture on the same simulation tick.
  if(mode==='domination'&&match.winner===null)match.stagedStill=true
  // Let the colours, the music card and the table settle.
  setTimeout(()=>{document.getElementById('stage').dataset.staged=mode},1200)
}
// Benchmark screenshots use the real 18-second sample, without submitting it.
async function benchmarkStage(){
  while(!document.getElementById('play')||document.getElementById('boot'))await new Promise(done=>setTimeout(done,50))
  for(const id of ['settings','benchSettings','benchStart'])document.getElementById(id).click()
}
export const stageScript='<script type="module">\nconst scenes={'+Object.entries(scenes).map(([name,s])=>name+':{...'+JSON.stringify(s)+',until:'+s.until+'}').join(',\n')+'}\n'+play+
  '\n'+benchmarkStage+'\nconst scene=new URLSearchParams(location.search).get("scene")\n'+
  'if(scene==="install")dispatchEvent(Object.assign(new Event("beforeinstallprompt",{cancelable:true}),{prompt:async()=>({outcome:"dismissed"})}));'+
  'else if(scene==="benchmark")benchmarkStage();else play(scenes[scene])\n</script>'
// The running match becomes visible to the script above.
export const openMatch=source=>source.replace('const m={w,h,mode,limitSeconds','const m=globalThis.match={w,h,mode,limitSeconds')
  .replace('export function step(m) {','export function step(m) { if(m.stagedStill)return;')
