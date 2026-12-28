import { accessSync, existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { deepEqual } from 'node:assert/strict'
import { strings, languageNames } from '../web/text.js'

for (const name of ['index.html', 'style.css', 'match.js', 'ai.js', 'soundtrack.js', 'music.js', 'lobby.js', 'network.js', 'boostart.js', 'paint.js', 'main.js', 'version.js', 'world.js', 'east.js', 'text.js']) {
  accessSync('web/' + name)
  if (name.endsWith('.js')) execFileSync(process.execPath, ['--check', 'web/' + name])
}
const readme=readFileSync('README.md','utf8').replaceAll('\r','')
const headers=['english','russian'].map((name,i)=>{
  const lang=i?'ru':'en'
  const play=i?'ИГРАТЬ':'PLAY'
  const from=readme.indexOf('<a id="'+name+'"></a>')
  const image='design/play-'+lang+'.svg'
  const end=readme.indexOf('</p>',readme.indexOf(image,from))
  const header=readme.slice(from,end+4)
  for(const marker of ['design/cover.webp','design/en.svg','design/ru.svg',image,'?lang='+lang,'alt="'+play+'"']) {
    if(!header.includes(marker))throw Error('Missing header element '+marker)
    if(marker.startsWith('design/'))accessSync(marker)
  }
  return header.replace('id="'+name+'"','id="locale"').replace(/<em>[^<]+<\/em>/,'<em>genre</em>')
    .replace('?lang='+lang,'?lang=locale').replace(image,'button').replace('alt="'+play+'"','alt="launch"')
})
deepEqual(headers[0],headers[1],'Both language sections must have the same header')
deepEqual(Object.keys(strings).sort(),Object.keys(languageNames).sort())
for(const [locale,words] of Object.entries(strings)){
  deepEqual(Object.keys(words).sort(), Object.keys(strings.en).sort(),locale+' catalogue keys')
  for(const [key,value] of Object.entries(words)){
    const reference=strings.en[key]
    if(Array.isArray(reference)!==Array.isArray(value) || (Array.isArray(value)&&value.length!==reference.length)
      || ![value].flat().every(s=>typeof s==='string' && s.trim()))throw Error('Invalid translation '+locale+'.'+key)
  }
}
if (existsSync('AUTHOR_STYLOMETRY.md')) {
  execFileSync(process.execPath, ['.kaif/tools/kaif-voice-lint.mjs', 'check',
    'README.md', 'GOAL.md', 'web/text.js', 'design/flow-map/flow-map.json'], { stdio: 'inherit' })
}
console.log('Static entry, scripts and locale keys checked.')
await import('./portable.mjs')
