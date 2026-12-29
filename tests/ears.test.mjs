// Which pickups does a player hear in a room? Late guests replay the match in
// large steps, a late order makes everybody replay it from the start.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch} from '../web/match.js'
import {linkRoom} from '../web/network.js'
import {createEars} from '../web/sounds.js'

const at=(ticks,from,kind='berserk',owner=0)=>{
  const effects=[{},{}]
  effects[owner][kind]={from,x:500}
  return {ticks,w:1000,boosts:{effects}}
}
test('each pickup sounds once, also after a rewind over several of one kind',()=>{
  const ears=createEars(),plays=m=>ears(m).length
  assert.equal(plays(at(1001,1000)),1)
  assert.equal(plays(at(1002,1000)),0)
  assert.equal(plays(at(5001,5000)),1)
  // Everything from the start again, then the clock is back where it was.
  for(let t=180;t<5010;t+=180)assert.equal(plays(at(t,t<5000?1000:5000)),0)
  assert.equal(plays(at(5010,5000)),0,'the second Berserk stays heard')
  assert.equal(plays(at(5012,5006)),0,'a late order moves a pickup by a few ticks')
  assert.equal(plays(at(5012,5000,'berserk',1)),1,'another colony is another pickup')
  assert.equal(plays(at(9000,8000)),0,'old news stay silent')
})

test('a guest who joins late hears nothing of the minutes before',async t=>{
  // On these maps a colony takes a pickup right before the end of a step of 180
  // ticks, so it looks fresh in the middle of the replay.
  const T=1080,maps=[41,57,58],players=['guest','ai','ai'].map((role,seat)=>({role,seat,team:seat+1,color:seat+1,level:2,temper:3}))
  let state,seed
  const net=linkRoom({ready(){},paused(){},begin:(entries,seed,w,h,mode,boosts,minutes)=>{state=createMatch(w,h,seed,mode,true,3,3,entries,boosts,minutes)}})
  t.mock.method(globalThis,'fetch',async()=>Response.json({ready:[0],tick:T,paused:true,orders:[],match:{players,mode:'time',seed,w:1264,h:790,boosts:true,minutes:5}}))
  let careless=0
  for(seed of maps){
    await net.join('test.0.ticket','mouse')
    const ears=createEars(),all=createEars()
    let frames=0
    while(state.ticks<T&&state.winner===null){
      net.advance(state);frames++
      careless+=all(state).length
      if(!net.isBehind())for(const {kind} of ears(state)){
        const taken=Math.max(...state.boosts.effects.map(e=>e[kind]?.from??0))
        assert.ok(T-taken<30,'seed '+seed+' plays a pickup of tick '+taken)
      }
    }
    assert.ok(frames>=T/180&&(state.winner!==null||!net.isBehind()),'the guest catches up')
    net.leave()
  }
  assert.equal(careless,maps.length,'listening to every step would have played old ones')
})
