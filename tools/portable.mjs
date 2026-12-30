import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'

import { soundtrack } from '../web/soundtrack.js'
import { pickupSounds } from '../web/sounds.js'
import { syncVersion } from './version.mjs'

const build=syncVersion()
console.log('Krinik-O-Virus '+build.version+' ('+build.number+')')
const load = name => readFileSync('web/'+name,'utf8')
const inline=names=>names.map(name=>
  load(name+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')
).join('\n\n')
const catalogue=inline(['east','world','resultwords','benchwords','text'])
const fieldModules=['boostrules','skills','objectives','strategy','mind','ai','match','boostart','blast','swarm','auras','paint']
const script=inline(['version',...fieldModules,'controls','music','lobby','network','history','results','frames','sounds','benchmark','main'])
// All modules share one scope offline. Parse the result now, so that a name
// declared in two of them fails the build and not the player's browser. Only
// a strict block refuses two functions of one name.
const AsyncFunction=(async()=>{}).constructor
new AsyncFunction('"use strict";try{'+catalogue+'\nconst catalogue={strings,language}\nconst soundtrack=[];\n'+script+'\n}catch{}')
// GitHub Pages lets browsers keep each file for ten minutes. A release key on
// every module and the stylesheet stops an update from mixing two versions.
{
  const entry=load('index.html'),key='?v='+build.version
  const imports=JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(entry)[1]).imports
  for(const file of readdirSync('web').filter(name=>name.endsWith('.js'))){
    if(imports['./'+file]!=='./'+file+key)throw Error('web/index.html: import map needs '+file+key)
    if(!entry.includes('<link rel="modulepreload" href="'+file+key+'">'))throw Error('web/index.html: modulepreload needs '+file+key)
  }
  if(!entry.includes('href="style.css'+key+'"'))throw Error('web/index.html: style.css needs '+key)
}
// Tags for browsers and social networks need a public address.
const packed=JSON.stringify(Object.fromEntries(Object.values(pickupSounds).flat().map(name=>
  [name,'data:audio/mpeg;base64,'+readFileSync('web/sounds/'+name+'.mp3').toString('base64')])))
const page=playlist=>load('index.html')
  .replace(/src="(field-[a-z0-9-]+\.webp)"/g,(_,name)=>'src="data:image/webp;base64,'+readFileSync('web/'+name).toString('base64')+'"')
  .replace(/  <!-- site:begin[\s\S]*?<!-- site:end -->\r?\n/,'')
  .replace('href="site/icon-96.png"',()=>'href="data:image/png;base64,'+readFileSync('web/site/icon-96.png').toString('base64')+'"')
  .replace(/  <script type="importmap">[\s\S]*?<\/script>\r?\n/,'')
  .replace(/  <link rel="modulepreload"[^>]+>\r?\n/g,'')
  .replace(/<link rel="stylesheet" href="style\.css[^"]*" media="print" id="skin">/,()=>'<style>'+load('style.css')+'</style>')
  .replace("const catalogue=await import('./text.js')",()=>catalogue+'\nconst catalogue={strings,language}')
  .replace("import('./music.js').then(m=>{themeReady=m.startTheme?.(menuVisible)})","Promise.resolve()")
  .replace("await import('./main.js')",()=>"const soundtrack="+JSON.stringify(playlist)+";\n"+script.replace('/*PACKED SOUNDS*/{}',()=>packed))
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
