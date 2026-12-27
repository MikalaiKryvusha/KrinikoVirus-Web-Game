import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'

const mime = { '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.html':'text/html' }
export function serve(port=0, allowed=()=>true) {
  const server=createServer(async (req,res)=>{
    if (!allowed(req)) return res.writeHead(403).end()
    const file=req.url.split('?')[0].replace(/^\/$/,'/index.html')
    const type=mime[extname(file)]
    if(/^\/[a-z]+\.[a-z]+$/.test(file) && type) {
      try {
        const body=await readFile(new URL('../web'+file,import.meta.url))
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'})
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
  const server=await serve(Number(process.env.PORT ?? 4173))
  console.log('KrinikoVirus · http://127.0.0.1:'+server.address().port+'/')
}
