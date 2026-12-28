import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {roomFixture} from './room-fixture.mjs'
import {exchange} from '../rooms/worker.mjs'
import {linkRoom,applyOrder} from '../web/network.js'
import {createMatch,step} from '../web/match.js'

test('a late command replays the pickup from the room seed and host setting',async t=>{
  const players=['human','guest'].map((role,seat)=>({role,seat,team:seat+1,color:seat+1,level:3,temper:3}))
  const match={players,mode:'time',seed:1,w:1333,h:750,boosts:true}
  const late={seat:0,kind:'add',point:{x:764,y:571},tick:601}
  let state
  const net=linkRoom({ready(){},paused(){},begin:(entries,seed,w,h,mode,boosts)=>{
    state=createMatch(w,h,seed,mode,true,3,3,entries,boosts)
  }})
  const tick=1400
  t.mock.method(globalThis,'fetch',async(url,request)=>{
    const {op}=JSON.parse(request.body)
    return Response.json({ready:[1],match,tick,paused:true,orders:op==='confirm'?[late]:[]})
  })
  await net.join('test.1.ticket','mouse')
  try{
    for(let i=0;i<8;i++)net.advance(state)
    assert.equal(state.ticks,tick)
    assert.equal(state.boosts.item.kind,'rush')
    await net.confirm()
    for(let i=0;i<8;i++)net.advance(state)
    assert.equal(state.ticks,tick)
    const expected=createMatch(1333,750,1,'time',true,3,3,players,true)
    while(expected.ticks<tick){
      if(expected.ticks+1===late.tick)applyOrder(expected,late)
      step(expected)
    }
    assert.equal(state.boosts.active.owner,0)
    assert.deepEqual(state.boosts.active,expected.boosts.active)
    assert.deepEqual(state.units,expected.units)
  }finally{net.leave()}
})

test('three invitations, replay cursor, duplicate rejection, slot limits and expiry',async()=>{
  const {db,sql}=roomFixture()
  const owner=randomUUID()
  const {room}=await exchange(db,{op:'create',auth:owner})
  const request=(op,args={},auth=owner)=>exchange(db,{op,room,auth,...args})
  const participants=[owner]
  for(let seat=1;seat<=3;seat++){
    const {ticket}=await request('invite',{seat})
    const device=randomUUID()
    participants.push(device)
    await request('join',{ticket,seat},device)
    await assert.rejects(request('join',{ticket,seat},randomUUID()),err=>err===409)
  }
  const players=participants.map((_,seat)=>({seat,role:seat?'guest':'human',team:1+seat%2,color:1+seat,level:3,temper:3}))
  const config={players,mode:'last',w:1280,h:720}
  await assert.rejects(request('start',config,participants[1]),e=>e===403)
  await assert.rejects(request('start',{...config,boosts:1}),e=>e===400)
  await assert.rejects(request('start',{...config,boosts:true}),e=>e===409)
  const pregame=await request('start',{...config,confirm:true})
  assert.equal(pregame.match.boosts,false)
  assert.equal(pregame.tick,0)
  assert.equal(pregame.awaiting.length,4)
  await assert.rejects(request('resume'),e=>e===409)
  for(const id of participants.slice(0,-1)){
    const state=await request('confirm',{},id)
    assert.equal(state.tick,0)
    assert.equal(state.paused,true)
  }
  const go=await request('confirm',{},participants.at(-1))
  assert.equal(go.paused,false)
  assert.equal(go.awaiting.length,0)
  const order={seat:3,kind:'add',point:{x:50,y:15},key:randomUUID()}
  await assert.rejects(request('order',order,participants[1]),e=>e===403)
  await request('order',order,participants[3])
  await request('order',order,participants[3])
  const result=await request('poll')
  assert.equal(result.orders.length,1)
  assert.equal(result.orders[0].seat,3)
  assert.ok(!JSON.stringify(result).includes(participants[3]))
  assert.equal((await request('poll',{cursor:1})).orders.length,0)
  await request('pause',{},participants[1])
  assert.equal((await request('poll')).paused,true)
  await request('resume')
  sql.exec('UPDATE rooms SET expires=0')
  await assert.rejects(request('poll'),e=>e===410)
  sql.close()
})
