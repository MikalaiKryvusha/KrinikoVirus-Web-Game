import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { mkdtemp, mkdir, readdir, unlink, rmdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { room } from '../tools/music-room.mjs'
import { gameBuild } from '../web/version.js'
import { silence } from './music-fixture.mjs'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const scratch=resolve('.work')
await mkdir(scratch,{recursive:true})
const dir=await mkdtemp(join(scratch,'room-check-'))
const identity={host:'',login:'fixture@example.invalid'}
let server
async function start(){
  server=await room(identity,dir)
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  identity.host='127.0.0.1:'+server.address().port
  return 'http://'+identity.host
}
async function stop(){
  const done=once(server,'close')
  server.close()
  server.closeAllConnections()
  await done
}
const headers={'Tailscale-User-Login':identity.login}
const browser=await chromium.launch()
try{
  let origin=await start()
  const send=(title,body,referer='https://'+identity.host)=>fetch(origin+'/upload',{
    method:'POST',headers:{...headers,'Content-Type':'application/octet-stream',
    'X-File-Name':encodeURIComponent(title),origin:referer},body})
  assert.equal((await fetch(origin+'/tracks')).status,403)
  assert.equal((await send('a.wav',silence(1),'https://other.invalid')).status,403)
  assert.equal((await send('../test.wav',silence(1))).status,400)
  assert.equal((await send('bad.wav','not audio')).status,422)
  assert.equal((await send('a.txt','not audio')).status,415)
  const first=await (await send('Проверка 1.wav',silence(3))).json()
  assert.equal(first.item.duration,3)
  assert.ok((await (await send('again.wav',silence(3))).json()).duplicate)
  const second=await (await send('Проверка 2.wav',silence(4))).json()
  assert.notEqual(first.item.id,second.item.id)
  await stop()
  origin=await start()
  const items=await (await fetch(origin+'/tracks',{headers})).json()
  assert.equal(items.length,2)
  const chunk=await fetch(origin+first.item.url,{headers:{...headers,Range:'bytes=0-43'}})
  assert.equal(chunk.status,206)
  assert.deepEqual(Buffer.from(await chunk.arrayBuffer()),silence(3).subarray(0,44))
  assert.equal((await fetch(origin+first.item.url,{headers:{...headers,Range:'bytes=1000000-'}})).status,416)
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,locale:'ru-RU',extraHTTPHeaders:headers})
  p.setDefaultTimeout(7500)
  await p.goto(origin+'/game')
  await p.tap('#author')
  assert.equal(await p.textContent('#gameVersion'),gameBuild.version+' ('+gameBuild.number+')')
  await p.tap('#closeAuthor')
  await p.tap('#play')
  await p.click('#last')
  await p.tap('#begin')
  await p.tap('#action')
  await p.waitForSelector('#player.playing')
  const title=await p.innerText('#trackTitle')
  await p.waitForFunction(t=>document.getElementById('trackTitle').textContent!==t,title)
  await p.waitForSelector('#player.playing')
  console.log('Room verified: identity, upload, rejected formats, retry, duplicate, restart, range, real end and next',title,await p.innerText('#trackTitle'))
}finally{
  await browser.close()
  if(server?.listening)await stop()
  if(dir.startsWith(join(scratch,'room-check-'))){
    for(const name of await readdir(dir))if(/^[a-f0-9]{64}\.(wav|json)$/.test(name))await unlink(join(dir,name))
    await rmdir(dir)
  }
}
