import { createInterface } from 'node:readline'
import { createSession, tools } from './play.mjs'
import { gameBuild } from '../web/version.js'

const play=createSession()
const versions=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
let ready=false
function result(method,params) {
  if(method==='ping')return {}
  if(method==='initialize') {
    ready=true
    const protocolVersion=versions.includes(params.protocolVersion)?params.protocolVersion:versions[0]
    return {protocolVersion,capabilities:{tools:{}},serverInfo:{name:'krinikovirus',version:gameBuild.version}}
  }
  if(!ready)throw {code:-32002,message:'Initialize first'}
  if(method==='tools/list')return {tools}
  if(method!=='tools/call') throw {code:-32601,message:'Method not found'}
  if(!Object.hasOwn(toolsIndex,params.name)) throw {code:-32602,message:'Unknown tool'}
  try {
    const state=play(params.name,params.arguments)
    return {content:[{type:'text',text:JSON.stringify(state)}],structuredContent:state}
  } catch(error) {
    return {content:[{type:'text',text:error.message}],isError:true}
  }
}
const toolsIndex=Object.fromEntries(tools.map(t=>[t.name,t]))
for await(const line of createInterface({input:process.stdin})) {
  let id=null, response
  try {
    let msg
    try {msg=JSON.parse(line)}catch {throw {code:-32700,message:'Parse error'}}
    if(msg?.jsonrpc!=='2.0'||typeof msg.method!=='string') throw {code:-32600,message:'Invalid request'}
    if(!Object.hasOwn(msg,'id'))continue
    id=msg.id
    if(msg.params!==undefined&&(!msg.params||typeof msg.params!=='object'||Array.isArray(msg.params)))
      throw {code:-32602,message:'Invalid params'}
    response={result:result(msg.method,msg.params??{})}
  } catch(error) {
    response={error:Number.isInteger(error.code)?error:{code:-32603,message:'Internal error'}}
  }
  console.log(JSON.stringify({jsonrpc:'2.0',id,...response}))
}
