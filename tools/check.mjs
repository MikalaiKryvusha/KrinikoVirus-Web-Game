import { accessSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { deepEqual } from 'node:assert/strict'
import { strings } from '../web/text.js'

for (const name of ['index.html', 'style.css', 'match.js', 'ai.js', 'music.js', 'paint.js', 'main.js', 'text.js']) {
  accessSync('web/' + name)
  if (name.endsWith('.js')) execFileSync(process.execPath, ['--check', 'web/' + name])
}
deepEqual(Object.keys(strings.en).sort(), Object.keys(strings.ru).sort())
if (existsSync('AUTHOR_STYLOMETRY.md')) {
  execFileSync(process.execPath, ['.kaif/tools/kaif-voice-lint.mjs', 'check',
    'README.md', 'GOAL.md', 'web/text.js', 'design/flow-map/flow-map.json'], { stdio: 'inherit' })
}
console.log('Static entry, scripts and locale keys checked.')
await import('./portable.mjs')
