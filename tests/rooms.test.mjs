import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {exchange} from '../rooms/worker.mjs'

test('three invitations, replay cursor, duplicate rejection, slot limits and expiry',async()=>{
  const sql=new DatabaseSync(':memory:')
  sql.exec(readFileSync('rooms/0000_rooms.sql','utf8'))
  const db={prepare:q=>({bind:(...args)=>({
    first:()=>sql.prepare(q).get(...args),
    run:()=>({meta:sql.prepare(q).run(...args)})
  })})}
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
  const pregame=await request('start',{...config,confirm:true})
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
