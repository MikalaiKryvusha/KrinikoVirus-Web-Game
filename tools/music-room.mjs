// Private owner service. Only a local Tailscale Serve proxy may supply the identity.
import { gzipSync } from 'node:zlib'
import { createServer } from 'node:http'
import { execFileSync, execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createReadStream, createWriteStream } from 'node:fs'
import { readFile, mkdir, rename, rm, stat, readdir, writeFile } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { createHash, randomUUID } from 'node:crypto'
import { extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const types={mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',aac:'audio/aac',ogg:'audio/ogg',opus:'audio/ogg',flac:'audio/flac',webm:'audio/webm'}
const max=96*1024*1024
const exec=promisify(execFile)
const root=new URL('../',import.meta.url)

function owner(port){
  const raw=execFileSync('tailscale',['status','--json'],{encoding:'utf8',windowsHide:true})
  const ts=JSON.parse(raw,(key,v,ctx)=>key==='UserID'&&typeof v==='number'?ctx.source:v)
  const login=ts.User[ts.Self.UserID]?.LoginName
  const dns=ts.Self.DNSName?.replace(/\.$/,'')
  if(!login||!dns||!ts.Self.Online)throw Error('Missing local Tailscale identity')
  return {login,host:dns+':'+port}
}
async function inspect(file,ext) {
  const format={mp3:'mp3',wav:'wav',flac:'flac',m4a:'mov',aac:'aac',webm:'matroska',ogg:'ogg',opus:'ogg'}[ext]
  const {stdout}=await exec('ffprobe',['-v','error','-protocol_whitelist','file','-f',format,
    '-show_entries','stream=codec_type,codec_name:format=duration','-of','json',file],
    {windowsHide:true,timeout:15000,maxBuffer:16384})
  const {streams,format:info}=JSON.parse(stdout)
  const seconds=Number(info.duration)
  if(!streams.some(s=>s.codec_type==='audio'&&s.codec_name) || !(seconds>0&&seconds<86400))throw Error('Invalid audio')
  return seconds
}

export async function room(identity,dir){
  await mkdir(dir,{recursive:true})
  const tracks=new Map()
  for(const name of await readdir(dir)){
    if(!/^[a-f0-9]{64}\.json$/.test(name))continue
    const item=JSON.parse(await readFile(join(dir,name),'utf8'))
    if(item.id+'.json'===name&&Object.hasOwn(types,item.ext))tracks.set(item.id,item)
  }
  let busy=false
  const server=createServer(async(req,res)=>{
    const end=(status,body='',type='text/plain; charset=utf-8')=>{
      res.writeHead(status,{'Content-Type':type})
      res.end(req.method==='HEAD'?undefined:body)
    }
    const json=data=>end(200,JSON.stringify(data),'application/json; charset=utf-8')
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'")
    if(req.headers.host!==identity.host||req.headers['tailscale-user-login']!==identity.login)return end(403)
    try{
      if(req.method==='POST'){
        if(req.url!=='/upload'||req.headers.origin!=='https://'+identity.host||req.headers['content-type']!=='application/octet-stream')return end(403)
        if(busy)return end(429)
        const size=Number(req.headers['content-length'])
        if(!Number.isSafeInteger(size)||size<=0||size>max)return end(413)
        let name
        try{name=decodeURIComponent(req.headers['x-file-name']||'').normalize('NFC')}catch{return end(400)}
        if(!name||name.length>250||/[\\/\x00-\x1f]/.test(name))return end(400)
        const ext=extname(name).slice(1).toLowerCase()
        if(!Object.hasOwn(types,ext))return end(415)
        const tmp=join(dir,randomUUID()+'.partial')
        busy=true
        try{
          const digest=createHash('sha256')
          req.on('data',chunk=>digest.update(chunk))
          await pipeline(req,createWriteStream(tmp,{flags:'wx'}))
          if((await stat(tmp)).size!==size)return end(400)
          const id=digest.digest('hex')
          if(tracks.has(id))return json({item:tracks.get(id),duplicate:true})
          let duration
          try{duration=await inspect(tmp,ext)}catch{return end(422)}
          const item={id,ext,title:name.slice(0,-ext.length-1).trim()||'Audio',duration,size,at:Date.now(),url:'/audio/'+id}
          await rename(tmp,join(dir,id+'.'+ext))
          await writeFile(tmp,JSON.stringify(item),{flag:'wx'})
          await rename(tmp,join(dir,id+'.json'))
          tracks.set(id,item)
          return json({item})
        } finally {
          busy=false
          await rm(tmp,{force:true})
        }
      }
      if(!['GET','HEAD'].includes(req.method))return end(405)
      const route=req.url.split('?')[0]
      if(route==='/')return end(200,await readFile(new URL('tools/music-room.html',root)),'text/html; charset=utf-8')
      if(route==='/game'){
        let page=await readFile(new URL('dist/room.html',root))
        res.setHeader('Vary','Accept-Encoding')
        if(req.headers['accept-encoding']?.includes('gzip')){
          page=gzipSync(page)
          res.setHeader('Content-Encoding','gzip')
        }
        return end(200,page,'text/html; charset=utf-8')
      }
      if(route==='/tracks')return json([...tracks.values()].sort((a,b)=>a.at-b.at))
      const item=tracks.get(/^\/audio\/([a-f0-9]{64})$/.exec(route)?.[1])
      if(!item)return end(404)
      let start=0,stop=item.size-1
      if(req.headers.range){
        const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
        if(!range||!(range[1]||range[2]))return end(416)
        start=range[1]?Number(range[1]):Math.max(0,item.size-Number(range[2]))
        if(range[1]&&range[2])stop=Math.min(stop,Number(range[2]))
        if(start>stop)return end(416)
        res.setHeader('Content-Range','bytes '+start+'-'+stop+'/'+item.size)
      }
      res.writeHead(req.headers.range?206:200,{'Content-Type':types[item.ext],'Content-Length':stop-start+1,'Accept-Ranges':'bytes'})
      if(req.method==='HEAD')return res.end()
      await pipeline(createReadStream(join(dir,item.id+'.'+item.ext),{start,end:stop}),res)
    }catch{if(!res.headersSent&&!res.destroyed)end(500);else res.destroy()}
  })
  server.requestTimeout=600000
  return server
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const port=Number(process.argv[2]||50996)
  const dir=join(process.env.LOCALAPPDATA,'KrinikoVirus','Music')
  const server=await room(owner(port),dir)
  server.listen(port,'127.0.0.1',()=>console.log('Private music room listening on loopback',port))
}
