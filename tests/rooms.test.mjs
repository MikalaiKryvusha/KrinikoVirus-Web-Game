import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {roomFixture} from './room-fixture.mjs'
import worker,{exchange} from '../rooms/worker.mjs'
import {linkRoom,applyOrder} from '../web/network.js'
import {createMatch,step} from '../web/match.js'
import {gameBuild} from '../web/version.js'

test('a late successful invitation cannot replace a new ticket for the same seat',async t=>{
  const {sql,db}=roomFixture(),sent=Promise.withResolvers(),release=Promise.withResolvers()
  const previous=globalThis.location
  globalThis.location={hostname:'localhost',origin:'http://localhost'}
  const net=linkRoom({ready(){},notice(){}})
  let first=true
  t.mock.method(globalThis,'fetch',async(url,request)=>{
    const reply=await worker.fetch(new Request(url,request),{DB:db})
    if(first&&JSON.parse(request.body).op==='invite'){
      first=false
      sent.resolve()
      await release.promise
    }
    return reply
  })
  try{
    const stale=net.invite(1)
    await sent.promise
    net.revoke(1)
    const current=net.invite(1)
    release.resolve()
    assert.equal(await stale,undefined)
    const [room,seat,ticket]=(await current).split('=')[1].split('.')
    const joined=await exchange(db,{op:'join',room,seat:Number(seat),ticket,auth:randomUUID(),build:gameBuild.source})
    assert.deepEqual(joined.ready,[1])
  }finally{
    release.resolve()
    net.leave()
    await new Promise(resolve=>setImmediate(resolve))
    if(previous===undefined)delete globalThis.location
    else globalThis.location=previous
    sql.close()
  }
})

for(const build of [undefined,'24928a4e0bf34361cd5056c15301c203f5b88d5926802cbc9462f15c40a3e531'])
test('cached Hunt works only with legacy clients, '+(build?'1.4.0':'unstamped'),async t=>{
  const {db,sql}=roomFixture()
  t.after(()=>sql.close())
  const auth=randomUUID()
  const players=['human','guest'].map((role,seat)=>({role,seat,team:seat+1,color:seat+1,level:3,temper:3}))
  const {room}=await exchange(db,{op:'create',auth,build})
  const {ticket}=await exchange(db,{op:'invite',auth,room,seat:1})
  await exchange(db,{op:'join',room,seat:1,auth:randomUUID(),ticket,build})
  const start={op:'start',room,auth,mode:'kills',minutes:build?7:undefined,players,w:1280,h:720}
  await assert.rejects(exchange(db,{...start,minutes:11}),e=>e===400)
  const {match}=await exchange(db,start)
  assert.equal(match.mode,'kills')
  assert.equal(match.minutes,build?7:5)
  const fresh=await exchange(db,{op:'create',auth,build:'a'.repeat(64)})
  await assert.rejects(exchange(db,{...start,room:fresh.room,players:[players[0],{...players[1],role:'ai'}]}),e=>e===400)
})

for(const lost of ['request','response','http408','http425','http429','http503','twice','two replies','database write'])
test('drag release follows a retried '+lost+' in the room log',async t=>{
  const {db,sql}=roomFixture()
  const players=['human','guest'].map((role,seat)=>({role,seat,team:seat+1,color:seat+1,level:3,temper:3}))
  const auth=randomUUID()
  const {room}=await exchange(db,{op:'create',auth,build:gameBuild.source})
  const {ticket}=await exchange(db,{op:'invite',auth,room,seat:1})
  const net=linkRoom({ready(){},paused(){},begin(){},notice(){}})
  let attempts=0,storageFailure
  const log=[],keys=[]
  t.mock.method(globalThis,'fetch',async(url,request)=>{
    const body=JSON.parse(request.body)
    if(body.op==='leave')return Response.json({})
    if(body.kind==='move')keys.push(body.key)
    const drop=body.kind==='move' && ++attempts<=((lost==='twice'||lost==='two replies')?2:1)
    if(drop && lost.startsWith('http'))return new Response('temporary',{status:Number(lost.slice(4)),headers:{'Retry-After':'0'}})
    if(drop && lost==='database write'){
      const DB={prepare:q=>q.startsWith('UPDATE')?{bind:()=>({run:()=>{throw Error('storage error')}})}:db.prepare(q)}
      const res=await worker.fetch(new Request(url,request),{DB})
      storageFailure=[res.status,await res.clone().json()]
      return res
    }
    if(drop && (lost==='request'||lost==='twice'))throw TypeError('request lost')
    const reply=await exchange(db,body)
    if(drop)throw TypeError('response lost')
    if(reply.orders)log.push(...reply.orders)
    return Response.json(reply)
  })
  try{
    await net.join([room,1,ticket].join('.'),'mouse')
    await exchange(db,{op:'start',room,auth,mode:'time',minutes:2,players,w:1280,h:720})
    const a={x:600,y:300},b={x:500,y:300},c={x:400,y:300}
    await net.order(players[1],'add',a)
    await Promise.all([net.order(players[1],'move',a,b),net.order(players[1],'move',b,c)])
    if(lost==='database write'){
      assert.deepEqual(storageFailure,[503,{error:'Room request failed'}])
      assert.equal(attempts,3)
    }
    const m=createMatch(1280,720,101,'time',true,3,3,players,false,2)
    for(const o of log)applyOrder(m,o)
    assert.deepEqual(m.players[1].flags,[c])
    assert.equal(keys[0],keys[1])
    assert.equal(new Set(keys).size,2)
    assert.deepEqual(log.map(o=>o.kind),['add','move','move'])
  }finally{net.leave();sql.close()}
})

test('malformed room requests remain client errors',async()=>{
  const req=new Request('https://example.invalid/room',{method:'POST',body:'{'})
  assert.equal((await worker.fetch(req,{})).status,400)
})

test('exhausted revision retries are transient, a paused room still rejects orders',async t=>{
  const {db,sql}=roomFixture()
  t.after(()=>sql.close())
  const auth=randomUUID()
  const {room}=await exchange(db,{op:'create',auth})
  const players=['human','ai'].map((role,seat)=>({role,seat,team:seat+1,color:seat+1,level:3,temper:3}))
  await exchange(db,{op:'start',room,auth,mode:'hunt',players,w:1280,h:720})
  const order={room,auth,op:'order',key:randomUUID(),seat:0,kind:'add',point:{x:600,y:300}}
  // Simulate another writer winning every compare-and-swap.
  const busy={prepare:q=>q.startsWith('UPDATE')?{bind:(...args)=>({run:()=>{
    sql.exec('UPDATE rooms SET revision=revision+1')
    return db.prepare(q).bind(...args).run()
  }})}:db.prepare(q)}
  await assert.rejects(exchange(busy,order),e=>e===503)
  assert.equal((await exchange(db,order)).orders.length,1)
  await exchange(db,{room,auth,op:'pause'})
  await assert.rejects(exchange(db,{...order,key:randomUUID()}),e=>e===409)
})

test('a ten-minute room retains four dragging players and accepts a final move after 12000 samples',async t=>{
  const {db,sql}=roomFixture()
  t.after(()=>sql.close())
  const auth=randomUUID()
  const {room}=await exchange(db,{op:'create',auth,build:gameBuild.source})
  const players=[0,1,2,3].map(seat=>({role:'human',seat,team:seat+1,color:seat+1,level:3,temper:3}))
  await exchange(db,{op:'start',room,auth,mode:'hunt',minutes:10,players,w:1280,h:720})
  const point={x:600.1234567890123,y:300.7654321098765},end={x:400.1234567890123,y:500.7654321098765}
  const read=()=>JSON.parse(sql.prepare('SELECT body FROM rooms WHERE id=?').get(room).body)
  const save=r=>sql.prepare('UPDATE rooms SET body=? WHERE id=?').run(JSON.stringify(r),room)
  const data=read()
  // Retain a v7 entry and seed the large history without 12000 full database rewrites.
  const first={tick:1,key:randomUUID(),seat:0,kind:'add',point,end:null}
  data.orders=[first]
  save(data)
  const add={room,auth,op:'order',seat:0,kind:'move',point,end,key:randomUUID()}
  await exchange(db,add)
  const stored=read().orders[1]
  data.orders.push(...Array.from({length:12000},(_,i)=>[randomUUID(),2+12*Math.floor(i/4),i%4,...stored.slice(3)]))
  save(data)
  const last={...add,cursor:12001,key:randomUUID()}
  const reply=await exchange(db,last)
  assert.deepEqual(reply.orders.map(o=>o.end),[end])
  assert.deepEqual((await exchange(db,last)).orders,reply.orders)
  const replay=await exchange(db,{room,auth,op:'poll'})
  assert.equal(replay.orders.length,12002)
  assert.deepEqual(replay.orders[0],first)
  assert.deepEqual(replay.orders.at(-1),reply.orders[0])
  assert.ok(Buffer.byteLength(JSON.stringify(read()))<1900000)
  data.orders.length=16000
  data.orders.fill(stored,12001)
  save(data)
  const req=new Request('https://example.invalid/room',{method:'POST',body:JSON.stringify(last)})
  const res=await worker.fetch(req,{DB:db})
  assert.equal(res.status,429)
  assert.equal((await res.json()).historyFull,true)
})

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
