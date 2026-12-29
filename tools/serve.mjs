import { soundtrack } from '../web/soundtrack.js'
import { syncVersion } from './version.mjs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'

const mime = { '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.html':'text/html', '.xml':'application/xml',
  '.webmanifest':'application/manifest+json', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.mp3':'audio/mpeg' }
export function serve(port=0, allowed=()=>true, fixtures=null) {
  const server=createServer(async (req,res)=>{
    if (!allowed(req)) return res.writeHead(403).end()
    const path=req.url.split('?')[0]
    if(fixtures && path==='/queen.html'){
      const body=await readFile(new URL('../design/queen.html',import.meta.url))
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
      return res.end(body)
    }
    if(fixtures?.stageScript && (path==='/stage.html'||path==='/match.js')){
      const [file,change]=path==='/match.js'?['match.js',fixtures.openMatch]:['index.html',text=>text.replace('</body>',()=>fixtures.stageScript+'</body>')]
      const body=change(await readFile(new URL('../web/'+file,import.meta.url),'utf8'))
      res.writeHead(200,{'Content-Type':mime[extname(file)]+'; charset=utf-8','Cache-Control':'no-store'})
      return res.end(body)
    }
    if(fixtures && path==='/tracks'){
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(fixtures.examples))
      return
    }
    const song=soundtrack.find(item=>path==='/'+item.url)
    if(song || (fixtures && fixtures.examples.some(item=>path==='/audio/'+item.id))){
      const data=song?await readFile(new URL('../web/'+song.url,import.meta.url)):fixtures.silence()
      const seek=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range??'')
      const start=seek?Number(seek[1]):0
      const end=seek?.[2]?Math.min(data.length-1,Number(seek[2])):data.length-1
      if(start>end){res.writeHead(416).end();return}
      if(seek)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+data.length)
      res.writeHead(seek?206:200,{'Content-Type':song?'audio/mpeg':'audio/wav','Accept-Ranges':'bytes','Content-Length':end-start+1})
      res.end(data.subarray(start,end+1))
      return
    }
    const file=(fixtures && path==='/game')||path==='/'?'/index.html':path
    const type=mime[extname(file)]
    if(/^\/(?:site\/|sounds\/)?[a-z0-9-]+\.[a-z0-9]+$/.test(file) && type) {
      try {
        if(file==='/version.js')syncVersion()
        const body=await readFile(new URL('../web'+file,import.meta.url))
        res.writeHead(200,{'Content-Type':/^(?:image|audio)\//.test(type)&&type!=='image/svg+xml'?type:type+'; charset=utf-8','Cache-Control':'no-store'})
        res.end(body)
        return
      } catch { /* Missing asset. */ }
    }
    res.writeHead(404).end()
  })
  return new Promise((resolve,reject)=>{
    server.once('error',reject)
    server.listen(port,'127.0.0.1',()=>resolve(server))
  })
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const fixtures=process.argv.includes('--kuips') ? {...await import('../tests/music-fixture.mjs'),...await import('../design/stage.mjs')} : null
  const server=await serve(Number(process.env.PORT ?? 4173),undefined,fixtures)
  console.log('Krinik-O-Virus · http://127.0.0.1:'+server.address().port+'/')
}
