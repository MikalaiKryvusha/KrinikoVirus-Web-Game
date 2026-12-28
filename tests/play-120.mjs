// Play from public observations only. Chase useful nearby items, otherwise
// move a single flag to a site. In Hunt, intercept a rival after recovery.
import {createSession} from '../tools/play.mjs'
import assert from 'node:assert/strict'
const base=Number(process.argv[2]??10)
for(const [i,mode] of ['last','time','kills','growth','survival'].entries())for(const boosts of [false,true]){
  const play=createSession(),seed=base+i
  const minutes=[undefined,1,2,3,10][i]
  const roster=mode==='growth'?[1,2,1,2].map((team,n)=>({team,color:n+1,role:n?'ai':'human',level:3,temper:n+1})):undefined
  let view=play('start',{seed,mode,boosts,...minutes&&{minutes},...roster&&{roster}})
  const calls=[],items=[],rival=[]
  while(view.result==='playing'&&view.seconds<900){
    const {you,sites,seconds}=view
    const dist=t=>Math.hypot(t.x-you.centre.x,t.y-you.centre.y)
    if(you.count&&seconds>=3){
      const site=sites.sort((a,b)=>dist(a)-dist(b))[0]
      const item=view.boosts?.item
      const attack=(mode==='kills'&&you.count>60)||(mode==='last'&&you.count>view.rival.count*1.35)
      let dest=attack?view.rival.centre:site
      if(item && dist(item)<Math.min(315,22*item.secondsLeft) && !['wave','biobomb'].includes(item.kind))dest=item
      if(mode==='survival'&&you.count>=10&&dest===site)dest=null
      const f=you.flags[0]
      if(dest&&(!f||Math.hypot(f.x-dest.x,f.y-dest.y)>35)){
        calls.push(seconds+' '+(dest.kind??(dest===site?'site':'attack'))+' '+dest.x+','+dest.y)
        if(f)play('move',{...f,toX:dest.x,toY:dest.y})
        else play('place',{x:dest.x,y:dest.y})
      }else if(!dest&&f)play('remove',f)
    }
    view=play('advance',{seconds:3})
    for(const e of view.boosts?.effects??[]){
      const list=e.owner===0?items:rival
      if(!list.includes(e.kind))list.push(e.kind)
    }
  }
  assert.notEqual(view.result,'playing')
  assert.ok(!minutes||view.seconds<=minutes*60)
  console.log([seed,mode,boosts?'on':'off',view.seconds,view.result,JSON.stringify(view.teamScores),
    view.colonies.map(p=>p.count).join('/'),calls.length,calls.slice(0,3).join(' → '),items.join('/'),rival.join('/')].join(' | '))
}
