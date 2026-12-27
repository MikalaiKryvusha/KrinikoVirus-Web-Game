import test from 'node:test'
import { strict as assert } from 'node:assert'
import { chooseTrack, menuTheme, displayTitle } from '../web/music.js'
import { examples } from './music-fixture.mjs'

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
  const tracks=['cold_iron_maneuver','glass_slide_skirmish','siege_at_sector_four'].map(title=>({title,id:title}))
  assert.equal(menuTheme(tracks),tracks[1])
  assert.equal(displayTitle(tracks[1]),'Glass Slide Skirmish')
  const draws=Array.from({length:300},(_,i)=>chooseTrack(tracks,()=>3,null,new Set(),()=>(i+.5)/300))
  assert.deepEqual(tracks.map(track=>draws.filter(t=>t===track).length),[100,100,100])
})
