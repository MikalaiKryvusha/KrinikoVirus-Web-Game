import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import {checkReadme} from '../tools/check-readme.mjs'

const readme=readFileSync('README.md','utf8')
test('both localized headers, launch actions, gallery and soundtrack survive the build',()=>{
  const paths=checkReadme(readme)
  for(const target of ['design/swarm.gif','design/cover.webp','tools/README.md#running-the-game',
    'design/README.md','KAIF_FRAMEWORK.md','#english','#russian'])assert.ok(paths.has(target),target)
  assert.ok(readme.includes('Command the swarm. Shape its destiny.'))
  assert.ok(readme.includes('Управляй роем. Определи его судьбу.'))
})

// Everything in main goes to GitHub. The owner's private pages stay private.
test('no tracked file holds the address of a private page',()=>{
  let found=''
  try{found=execFileSync('git',['grep','-n','-I','-i','-E','[a-z0-9-]+\\.ts\\.net\\b'],{encoding:'utf8',maxBuffer:64e6})}catch(e){assert.equal(e.status,1,'git grep finds nothing')}
  assert.equal(found,'')
})

test('damaged README controls fail independently of the unmodified half',()=>{
  for(const marker of ['id="english"','id="russian"','href="#english"','design/ru.svg',
    '?lang=en','?lang=ru','width="460"','2–4 virus colonies','от двух до четырёх колоний',
    'design/swarm.gif','tools/README.md#running-the-game','web/music/cold_logic_of_war.mp3']){
    const damaged=readme.replace(marker,'missing-value')
    assert.notEqual(damaged,readme)
    assert.throws(()=>checkReadme(damaged),marker)
  }
  // A text link can survive the deletion of the thumbnail in either half.
  for(const path of ['design/gallery/menu-en.webp','design/flow-map/screens/squads.webp']){
    const damaged=readme.split('\n').filter(line=>!line.includes('![')||!line.includes(path)).join('\n')
    assert.notEqual(damaged,readme)
    assert.throws(()=>checkReadme(damaged),/Missing .* image/)
  }
  assert.throws(()=>checkReadme(readme.replace('id="russian"','id="english"')))
  assert.throws(()=>checkReadme(readme.replace('?lang=ru','?lang=en')))
})
