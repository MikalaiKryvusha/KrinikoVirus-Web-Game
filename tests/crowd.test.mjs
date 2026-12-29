// The owner's report of 29 December, 00:39. A crowd on one flag must stand
// calm and keep the size it always had.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,step,flag} from '../web/match.js'

function measure(size){
  const m=createMatch(1280,760,5,'last',false,3,3,null)
  m.nextSite=Infinity
  const own=m.units.filter(u=>u.team===0),far=m.units.find(u=>u.team===1)
  m.units=Array.from({length:size},(_,i)=>({...own[i%own.length],x:640+5*Math.sqrt(i)*Math.cos(i*2.4),y:380+5*Math.sqrt(i)*Math.sin(i*2.4)}))
  m.units.push(Object.assign(far,{x:30,y:30}))
  m.players[0].count=size;m.players[1].count=1
  // Nobody starves, so only the crowding is measured.
  m.boosts={effects:[{reserve:{until:1e9}},{reserve:{until:1e9}}],blasts:[],item:null,next:Infinity,random:()=>.5}
  flag(m,0,{x:640,y:380})
  for(let i=0;i<300;i++)step(m)
  const middle=u=>Math.hypot(u.x-640,u.y-380),swarm=m.units.filter(u=>u.team===0)
  const radius=swarm.map(middle).sort((a,b)=>a-b)[Math.floor(size*.9)]
  let moved=0,n=0
  for(let t=0;t<90;t++){
    const before=swarm.map(u=>[u.x,u.y])
    step(m)
    swarm.forEach((u,i)=>{if(middle(u)<radius/2){moved+=Math.hypot(u.x-before[i][0],u.y-before[i][1]);n++}})
  }
  return {radius,motion:moved/n}
}
test('the core of a crowd stands as calm as a small swarm, at its usual size',()=>{
  const small=measure(100),large=measure(600),full=measure(720)
  console.log('Core motion a tick',[small,large,full].map(v=>v.motion.toFixed(2)).join(' '),'radius',[small,large,full].map(v=>v.radius.toFixed(0)).join(' '))
  assert.ok(large.motion<=small.motion*1.1 && full.motion<=small.motion*1.4)
  for(const [{radius},was] of [[small,66],[large,129],[full,138]])assert.ok(Math.abs(radius/was-1)<.08,'radius '+radius+' was '+was)
})
