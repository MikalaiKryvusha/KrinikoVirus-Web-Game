// Agent pilot through public commands only. Move one pole using the
// current view. Repeat against the same bot after exchanging starts.
import {createSession} from '../tools/play.mjs'
import assert from 'node:assert/strict'

// Each block adds two maps favouring each starting position.
for(const seed of [101,102,105,106,501,502,504,505])for(const mode of ['kills','growth','last','time','survival']){
  for(const boosts of [false,true])for(const side of [0,1]){
    const play=createSession()
    const roster=[0,1].map(i=>({role:side===i?'human':'ai',color:i+1,team:i+1,level:4,temper:3}))
    let v=play('start',{roster,mode,seed,boosts,...mode==='last'?{}:{minutes:1}})
    const moves=[],picked=new Set()
    while(v.result==='playing'&&v.seconds<600){
      v=play('advance',{seconds:3})
      if(v.result!=='playing')break
      const {you,rival,sites,seconds}=v
      for(const effect of v.boosts?.effects??[])picked.add(effect.owner+' '+effect.kind)
      const dist=t=>Math.hypot(t.x-you.centre.x,t.y-you.centre.y)
      const site=sites.sort((a,b)=>dist(a)-dist(b))[0], item=v.boosts?.item
      const threat=v.boosts?.effects.some(e=>e.owner!==side&&e.kind==='immunity')
      const home=side?{x:1120,y:110}:{x:160,y:610}
      const chase=mode==='last'||mode==='kills'
      let goal=site
      if(chase&&you.count>1.5*rival.count)goal=rival.centre
      if(mode==='survival'&&you.count>=7)goal=home
      if(item&&dist(item)<22*item.secondsLeft&&['immunity','reserve','berserk','phobia'].includes(item.kind))goal=item
      if(threat&&dist(rival.centre)<300)goal=home
      const pole=you.flags[0]
      if(!goal||pole&&Math.hypot(pole.x-goal.x,pole.y-goal.y)<32)continue
      const {x,y}=goal
      v=pole?play('move',{...pole,toX:x,toY:y}):play('place',{x,y})
      assert.deepEqual(v.you.flags,[{x,y}])
      moves.push([seconds,x,y,goal.kind??(goal===site?'site':goal===home?'home':'chase')])
    }
    assert.notEqual(v.result,'playing')
    console.log(JSON.stringify({seed,mode,boosts,side,result:v.result,seconds:v.seconds,
      counts:v.colonies.map(p=>p.count),kills:v.colonies.map(p=>p.kills),score:v.teamScores,moves,picked:[...picked]}))
  }
}
