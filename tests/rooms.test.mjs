import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {roomFixture} from './room-fixture.mjs'
import {exchange} from '../rooms/worker.mjs'
import {linkRoom,applyOrder} from '../web/network.js'
import {createMatch,step} from '../web/match.js'

test('a late command replays the pickup from the room seed and host setting',async t=>{
  const players=['human','guest'].map((role,seat)=>({role,seat,team:seat+1,color:seat+1,level:3,temper:3}))
  const match={players,mode:'time',seed:1,w:1333,h:750,boosts:true,minutes:1}
  const late={seat:0,kind:'add',point:{x:764,y:571},tick:601}
  let state
  const net=linkRoom({ready(){},paused(){},begin:(entries,seed,w,h,mode,boosts,minutes)=>{
    state=createMatch(w,h,seed,mode,true,3,3,entries,boosts,minutes)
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
    assert.equal(state.limitSeconds,60)
    const expected=createMatch(1333,750,1,'time',true,3,3,players,true,1)
    while(expected.ticks<tick){
      if(expected.ticks+1===late.tick)applyOrder(expected,late)
      step(expected)
    }
    assert.equal(state.boosts.active.owner,0)
    assert.deepEqual(state.boosts.active,expected.boosts.active)
    assert.deepEqual(state.boosts.effects,expected.boosts.effects)
    assert.deepEqual(state.units,expected.units)
  }finally{net.leave()}
})

test('mixed game builds cannot join or resume a room, even without boosts',async t=>{
  for(const build of [undefined,'a'.repeat(64)]){
    const {db,sql}=roomFixture()
    t.after(()=>sql.close())
    const auth=randomUUID()
    const {room}=await exchange(db,{op:'create',auth,build})
    const {ticket}=await exchange(db,{op:'invite',auth,room,seat:1})
    const join={op:'join',room,seat:1,auth:randomUUID(),ticket,build}
    const mismatch={...join,build:build===undefined?'a'.repeat(64):undefined}
    await assert.rejects(exchange(db,mismatch),e=>e===412)
    await assert.rejects(exchange(db,{...join,build:'b'.repeat(64)}),e=>e===412)
    assert.deepEqual((await exchange(db,join)).ready,[1])
    await assert.rejects(exchange(db,mismatch),e=>e===412)
    assert.deepEqual((await exchange(db,{op:'poll',room,auth})).ready,[1])
  }
})

test('guest may retry after leaving before the first host poll, but not after revocation',async t=>{
  const {db,sql}=roomFixture()
  t.after(()=>sql.close())
  const host=randomUUID()
  const {room}=await exchange(db,{op:'create',auth:host})
  const {ticket}=await exchange(db,{op:'invite',auth:host,room,seat:1})
  const join={op:'join',auth:randomUUID(),room,seat:1,ticket}
  await exchange(db,join)
  await exchange(db,{op:'leave',auth:join.auth,room})
  assert.deepEqual((await exchange(db,{op:'poll',auth:host,room})).ready,[])
  assert.deepEqual((await exchange(db,join)).ready,[1])
  await exchange(db,{op:'revoke',auth:host,room,seat:1})
  await assert.rejects(exchange(db,join),e=>e===403)
})

test('out-of-order joins and late departures cannot displace a newer visit',async t=>{
  const {db,sql}=roomFixture()
  t.after(()=>sql.close())
  const host=randomUUID()
  const {room}=await exchange(db,{op:'create',auth:host})
  const {ticket}=await exchange(db,{op:'invite',auth:host,room,seat:1})
  const first={room,seat:1,ticket,auth:randomUUID(),visit:randomUUID(),sequence:1}
  const second={...first,visit:randomUUID(),sequence:2}
  await exchange(db,{...first,op:'join'})
  await exchange(db,{...second,op:'join'})
  await assert.rejects(exchange(db,{...first,op:'leave'}),e=>e===403)
  await assert.rejects(exchange(db,{...first,op:'join'}),e=>e===409)
  await assert.rejects(exchange(db,{...first,op:'leave'}),e=>e===403)
  assert.deepEqual((await exchange(db,{...second,op:'poll'})).ready,[1])
  await exchange(db,{...second,op:'leave'})
  assert.deepEqual((await exchange(db,{op:'poll',auth:host,room})).ready,[])
  await assert.rejects(exchange(db,{...first,op:'join'}),e=>e===409)
  await assert.rejects(exchange(db,{...second,op:'join'}),e=>e===409)
  const other={...first,auth:randomUUID(),visit:randomUUID()}
  await exchange(db,{...other,op:'join'})
  await exchange(db,{...other,op:'leave'})
  await assert.rejects(exchange(db,{...first,op:'join'}),e=>e===409)
  const third={...first,visit:randomUUID(),sequence:3}
  const returned=await exchange(db,{...third,op:'join'})
  assert.deepEqual(returned.ready,[1])
  assert.ok(!JSON.stringify(returned).includes(other.auth))
  const players=['human','guest'].map((role,seat)=>({role,seat,team:seat+1,color:seat+1,level:3,temper:3}))
  await exchange(db,{op:'start',room,auth:host,confirm:true,mode:'last',players,w:1280,h:720})
  assert.deepEqual((await exchange(db,{...third,op:'leave'})).left,[1])
  await assert.rejects(exchange(db,{...third,op:'join'}),e=>e===409)
  const next=await exchange(db,{...third,op:'join',visit:randomUUID(),sequence:4})
  assert.deepEqual(next.left,[])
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
  for(const minutes of [0,11,3.5,'5',null])
    await assert.rejects(request('start',{...config,mode:'growth',minutes}),e=>e===400)
  await assert.rejects(request('start',{...config,minutes:5}),e=>e===400)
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
