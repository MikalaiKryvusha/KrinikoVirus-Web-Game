import test from 'node:test'
import { strict as assert } from 'node:assert'
import { chooseTrack, sceneTracks, displayTitle } from '../web/music.js'
import { examples } from './music-fixture.mjs'
import { soundtrack } from '../web/soundtrack.js'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

test('download lengths and digests match all shipped recordings',()=>{
  assert.equal(soundtrack.length,14)
  for(const item of soundtrack){
    const bytes=readFileSync('web/'+item.url)
    assert.equal(item.bytes,bytes.length,item.id)
    assert.equal(item.sha256,createHash('sha256').update(bytes).digest('hex'),item.id)
  }
})

test('zero excludes, high stars increase frequency, a recent song rests',()=>{
  const [a,b,c]=examples
  const stars=new Map([[a,0],[b,2],[c,5]])
  const pick=(prev,r,fail=[])=>chooseTrack(examples,item=>stars.get(item),prev,new Set(fail),()=>r)
  assert.equal(pick(c,.999),b)
  assert.equal(pick(null,.2),c)
  assert.equal(pick(null,.01),b)
  assert.equal(pick(null,.999,[c.id]),b)
  assert.equal(pick(null,0,[b.id,c.id]),undefined)
  stars.set(b,0)
  assert.equal(pick(c,.2),c)
  stars.set(c,0)
  assert.equal(pick(null,.2),undefined)
})

test('menu and results are exclusive, all battle recordings start equally eligible',()=>{
  assert.deepEqual(sceneTracks(soundtrack,'menu').map(displayTitle),['Glass Slide Skirmish'])
  assert.deepEqual(sceneTracks(soundtrack,'results').map(displayTitle),['Cold Logic of War'])
  const battle=sceneTracks(soundtrack,'battle')
  assert.deepEqual(battle.map(displayTitle),['Cold Iron Maneuver','Siege at Sector Four',
    'Vector of Conquest','Calculated Breach','Terminal Infiltration','Containment Protocol',
    'Colony Under Glass','Pathogen Protocol','Last Colony Standing','Colony Collapse','Hydraulic Siege','Pathogen’s March'])
  const count=battle.length*100
  const draws=Array.from({length:count},(_,i)=>chooseTrack(battle,()=>3,null,new Set(),()=>(i+.5)/count))
  assert.deepEqual(battle.map(track=>draws.filter(t=>t===track).length),Array(battle.length).fill(100))
  const uploaded=soundtrack.map((item,i)=>({title:displayTitle(item),id:String(i)}))
  assert.deepEqual(sceneTracks(uploaded,'battle').map(displayTitle),battle.map(displayTitle))
  assert.deepEqual(sceneTracks(uploaded,'results').map(displayTitle),['Cold Logic of War'])
  assert.deepEqual(sceneTracks(uploaded,'menu').map(displayTitle),['Glass Slide Skirmish'])
  assert.equal(chooseTrack(sceneTracks(uploaded,'results'),()=>0,null,new Set()),undefined)
  assert.equal(chooseTrack(sceneTracks(uploaded,'battle'),()=>0,null,new Set()),undefined)
})
