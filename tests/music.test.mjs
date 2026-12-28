import test from 'node:test'
import { strict as assert } from 'node:assert'
import { chooseTrack, menuTheme, displayTitle } from '../web/music.js'
import { examples } from './music-fixture.mjs'
import { soundtrack } from '../web/soundtrack.js'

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

test('the menu theme remains equally eligible for the first battle draw',()=>{
  assert.deepEqual(soundtrack.map(displayTitle),['Glass Slide Skirmish','Cold Iron Maneuver','Siege at Sector Four',
    'Vector of Conquest','Calculated Breach','Terminal Infiltration'])
  assert.equal(displayTitle(menuTheme(soundtrack)),'Glass Slide Skirmish')
  const draws=Array.from({length:600},(_,i)=>chooseTrack(soundtrack,()=>3,null,new Set(),()=>(i+.5)/600))
  assert.deepEqual(soundtrack.map(track=>draws.filter(t=>t===track).length),[100,100,100,100,100,100])
})
