import { accessSync, existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { deepEqual } from 'node:assert/strict'
import { strings, languageNames } from '../web/text.js'
import { checkReadme } from './check-readme.mjs'

for (const name of ['index.html', 'style.css', 'match.js', 'objectives.js', 'ai.js', 'strategy.js', 'mind.js', 'skills.js', 'boostrules.js', 'soundtrack.js', 'controls.js', 'blast.js', 'auras.js', 'swarm.js', 'music.js', 'lobby.js', 'network.js', 'boostart.js', 'paint.js', 'history.js', 'results.js', 'resultwords.js', 'benchwords.js', 'benchmark.js', 'frames.js', 'sounds.js', 'main.js', 'version.js', 'world.js', 'east.js', 'text.js']) {
  accessSync('web/' + name)
  if (name.endsWith('.js')) execFileSync(process.execPath, ['--check', 'web/' + name])
}
const links=checkReadme(readFileSync('README.md','utf8'))
console.log('Both README headers and local targets checked.',links.size,'unique references.')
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
