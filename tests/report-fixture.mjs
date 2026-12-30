import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../reports-service/worker.mjs'

// Use the migration and the worker unchanged, with SQLite in memory.
export function reportFixture(){
  const sql=new DatabaseSync(':memory:')
  sql.exec(readFileSync('reports-service/0000_inbox.sql','utf8'))
  function prepare(q,args=[]){
    const statement=sql.prepare(q)
    return {bind:(...args)=>prepare(q,args),run:()=>({meta:statement.run(...args)}),
      first:()=>statement.get(...args),all:()=>({results:statement.all(...args)})}
  }
  const env={DB:{prepare},REPORT_QUEUE_KEY:crypto.randomUUID(),PREVIEW_ORIGIN:'https://preview.invalid'}
  const send=(path,json,auth=false,extra={})=>worker.fetch(new Request('https://example.invalid/'+path,{
    method:'POST',headers:{Origin:env.PREVIEW_ORIGIN,'Content-Type':'application/json',
      ...(auth?{Authorization:'Bearer '+env.REPORT_QUEUE_KEY}:{}),...extra},body:JSON.stringify(json)
  }),env)
  return {env,send,sql}
}

export function sampleReport(){
  const stats={frames:60,fps:60,p50:16.7,p95:16.7,p99:16.7,max:16.7,over33:0,over50:0,over100:0,sim:2,draw:3,units:440}
  return {schema:1,id:crypto.randomUUID(),version:'3.1.0',build:0,screen:[1024,640],threads:4,
    browser:'Other',os:'Other',gpu:'Synthetic test',renderer:'WebGL 2',target:60,error:'none',
    stats:[{...stats,frames:180},stats,stats,stats]}
}
