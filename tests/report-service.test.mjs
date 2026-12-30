import test from 'node:test'
import assert from 'node:assert/strict'
import {reportFixture,sampleReport} from './report-fixture.mjs'

test('benchmark reports have write-only public access, retry receipts and private acknowledgement',async()=>{
  const {send,sql}=reportFixture(),r=sampleReport()
  for(const payload of [r,{...r,gpu:'second attempt'}]){
    const accepted=await send('submit',payload)
    assert.equal(accepted.status,202)
    assert.deepEqual(await accepted.json(),{receipt:r.id})
  }
  for(const path of ['pending','ack'])assert.equal((await send(path,{ids:[r.id]})).status,404)
  const {reports}=await (await send('pending',{},true)).json()
  assert.equal(reports.length,1)
  assert.deepEqual(reports[0].report,r)
  assert.equal((await send('ack',{ids:[r.id]},true)).status,204)
  assert.equal(sql.prepare('SELECT payload FROM inbox').get().payload,null)
  await send('submit',r)
  assert.equal((await (await send('pending',{},true)).json()).reports.length,0)
  sql.close()
})
test('the inbox accepts only bounded fields, known clients and a finite number of writes',async()=>{
  const {send,sql}=reportFixture(),r=sampleReport()
  for(const payload of [{...r,url:'no'},{...r,id:'no'},{...r,stats:[]},{...r,threads:-7},
    {...r,gpu:'a\nlink'},{...r,stats:r.stats.map(s=>({...s,extra:true}))}])
    assert.equal((await send('submit',payload)).status,400)
  assert.equal((await send('submit','a'.repeat(5000))).status,413)
  assert.equal((await send('submit',r,false,{Origin:'null'})).status,403)
  assert.equal((await send('submit',r,false,{Origin:'https://other.invalid'})).status,403)
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM inbox').get().n,0)
  for(let i=0;i<20;i++)assert.equal((await send('submit',sampleReport())).status,202)
  assert.equal((await send('submit',sampleReport())).status,429)
  sql.exec('UPDATE inbox SET received=0')
  assert.deepEqual(await (await send('pending',{},true)).json(),{reports:[]})
  sql.close()
})
