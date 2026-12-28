import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createSession } from '../tools/play.mjs'

test('JS, CLI and MCP play the same round and recover from invalid moves',()=>{
  const actions=[['start',{seed:6,mode:'last',level:2,temper:4}],['advance',{seconds:3}],
    ['place',{x:420,y:320}],['move',{x:420,y:320,toX:570,toY:330}],['remove',{x:570,y:330}],['look',{}]]
  const api=createSession()
  assert.throws(()=>api('look'))
  const expected=actions.map(([key,args])=>api(key,args))
  const cli=spawnSync(process.execPath,['tools/cli.mjs',...actions.map(([k,a])=>[k,...Object.values(a)].join(' '))],{encoding:'utf8'})
  assert.equal(cli.status,0)
  assert.deepEqual(cli.stdout.trim().split('\n').map(l=>JSON.parse(l)),expected)
  const messages=[['initialize',{protocolVersion:'2025-11-25'}],['notifications/initialized',{}],['tools/list',{}],
    ...actions.map(([name,args])=>['tools/call',{name,arguments:args}]),
    ['tools/call',{name:'place',arguments:{x:-1,y:0}}],['tools/call',{name:'look'}]]
  const input=messages.map(([method,params],i)=>JSON.stringify({jsonrpc:'2.0',id:i===1?undefined:i,method,params})).join('\n')+'\n'
  const mcp=spawnSync(process.execPath,['tools/mcp.mjs'],{input,encoding:'utf8'})
  assert.equal(mcp.status,0)
  const replies=mcp.stdout.trim().split('\n').map(l=>JSON.parse(l))
  assert.equal(replies[1].result.tools.length,6)
  assert.deepEqual(replies.slice(2,8).map(r=>r.result.structuredContent),expected)
  assert.equal(replies[8].result.isError,true)
  assert.deepEqual(replies[9].result.structuredContent,expected.at(-1))
})

test('custom minutes survive JS, positional and JSON CLI, and MCP',()=>{
  const args={seed:7,mode:'growth',level:4,temper:2,minutes:9}
  const expected=createSession()('start',args)
  assert.equal(expected.limitSeconds,540)
  const cli=spawnSync(process.execPath,['tools/cli.mjs','start 7 growth 4 2 9','start '+JSON.stringify(args)],{encoding:'utf8'})
  assert.deepEqual(cli.stdout.trim().split('\n').map(l=>JSON.parse(l)),[expected,expected])
  const input=JSON.stringify({jsonrpc:'2.0',id:10,method:'initialize',params:{}})+'\n'+
    [9,1.5,11].map((minutes,id)=>JSON.stringify({jsonrpc:'2.0',id,method:'tools/call',
    params:{name:'start',arguments:{...args,minutes}}})).join('\n')+'\n'
  const mcp=spawnSync(process.execPath,['tools/mcp.mjs'],{input,encoding:'utf8'})
  const [,good,...invalid]=mcp.stdout.trim().split('\n').map(l=>JSON.parse(l).result)
  assert.deepEqual(good.structuredContent,expected)
  assert.deepEqual(invalid.map(r=>r.isError),[true,true])
})

test('rejected input does not mutate the match or clear existing flags',()=>{
  const play=createSession()
  play('start',{seed:2})
  const placed=play('place',{x:0,y:0})
  assert.throws(()=>play('place',{x:0,y:0}))
  assert.throws(()=>play('remove',{x:5,y:80}))
  assert.throws(()=>play('advance',{seconds:91}))
  assert.throws(()=>play('start',{level:0}))
  assert.deepEqual(play('look'),placed)
  assert.equal(play('remove',{x:0,y:0}).you.flags.length,0)
})
