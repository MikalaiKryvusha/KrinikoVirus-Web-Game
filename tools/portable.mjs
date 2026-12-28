import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

import { soundtrack } from '../web/soundtrack.js'

const load = name => readFileSync('web/'+name,'utf8')
const script=['ai','match','boostart','paint','text','music','lobby','network','main'].map(name=>
  load(name+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')
).join('\n\n')
const page=playlist=>load('index.html')
  .replace('src="icon.svg"','src="data:image/svg+xml,'+encodeURIComponent(load('icon.svg'))+'"')
  .replace('href="icon.svg"','href="data:image/svg+xml,'+encodeURIComponent(load('icon.svg'))+'"')
  .replace(/  <link rel="modulepreload"[^>]+>\n/g,'')
  .replace('<link rel="stylesheet" href="style.css" media="print" id="skin">',()=>'<style>'+load('style.css')+'</style>')
  .replace("await import('./main.js')",()=>"const soundtrack="+JSON.stringify(playlist)+";\n"+script)
mkdirSync('dist',{recursive:true})
writeFileSync('dist/room.html',page([]))
const offline=soundtrack.map(track=>({
  ...track,url:'data:audio/mpeg;base64,'+readFileSync('web/'+track.url).toString('base64')
}))
writeFileSync('dist/Krinik-O-Virus.html',page(offline))
console.log('Portable game written to dist/Krinik-O-Virus.html')
