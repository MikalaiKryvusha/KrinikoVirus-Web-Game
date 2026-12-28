import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

import { soundtrack } from '../web/soundtrack.js'
import { syncVersion } from './version.mjs'

const build=syncVersion()
console.log('Krinik-O-Virus '+build.version+' ('+build.number+')')
const load = name => readFileSync('web/'+name,'utf8')
const inline=names=>names.map(name=>
  load(name+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')
).join('\n\n')
const catalogue=inline(['east','world','text'])
const fieldModules=['boostrules','objectives','strategy','ai','match','boostart','paint']
const script=inline(['version',...fieldModules,'music','lobby','network','main'])
const page=playlist=>load('index.html')
  .replace('src="icon.svg"','src="data:image/svg+xml,'+encodeURIComponent(load('icon.svg'))+'"')
  .replace('href="icon.svg"','href="data:image/svg+xml,'+encodeURIComponent(load('icon.svg'))+'"')
  .replace(/  <link rel="modulepreload"[^>]+>\n/g,'')
  .replace('<link rel="stylesheet" href="style.css" media="print" id="skin">',()=>'<style>'+load('style.css')+'</style>')
  .replace("const catalogue=await import('./text.js')",()=>catalogue+'\nconst catalogue={strings,language}')
  .replace("import('./music.js').then(m=>m.prepareTheme())","null")
  .replace("await import('./main.js')",()=>"const soundtrack="+JSON.stringify(playlist)+";\n"+script)
mkdirSync('dist',{recursive:true})
// Standalone design preview. Keep it outside web/ and the game downloads.
const queen=readFileSync('design/queen.html','utf8').replace(/^import .*$/gm,'')
writeFileSync('dist/Queen.html',queen.replace('<script type="module">',()=>'<script type="module">\n'+inline(fieldModules)))
writeFileSync('dist/room.html',page([]))
const offline=soundtrack.map(track=>({
  ...track,url:'data:audio/mpeg;base64,'+readFileSync('web/'+track.url).toString('base64')
}))
writeFileSync('dist/Krinik-O-Virus.html',page(offline))
console.log('Portable game written to dist/Krinik-O-Virus.html')
