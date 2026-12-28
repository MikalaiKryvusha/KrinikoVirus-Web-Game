// Exercise each scoreboard through the normal menu. Shorten the timer
// and seed the score in a served copy, leaving production files untouched.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const browser=await chromium.launch()
const errors=[]
async function finish(outcome,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'ru-RU'})
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/match.js',async route=>{
    const response=await route.fetch()
    const source=(await response.text()).replace('export function createMatch(', 'function initialMatch(')
    await route.fulfill({response,body:source+`
      export function createMatch(...args){
        const m=initialMatch(...args)
        m.limitSeconds=.5
        m.players[${outcome==='lose'?1:0}].kills=${outcome==='tied'?0:2}
        return m
      }`})
  })
  await page.goto('http://127.0.0.1:'+server.address().port+'/')
  await page.tap('#play')
  await page.tap('#time')
  if(outcome==='result'){
    for(const i of [0,2,3])await page.selectOption('#slot'+i,'ai')
  }
  await page.tap('#begin')
  assert.equal(await page.isVisible('#player'),false)
  await page.tap('#action')
  await page.waitForSelector('#stage[data-state='+outcome+']')
  await page.waitForTimeout(360)
  assert.equal(await page.innerText('#trackTitle'),'Cold Logic of War')
  async function check(size){
    await page.waitForSelector('#player[data-size='+size+']')
    await page.waitForTimeout(300)
    const boxes=await page.evaluate(()=>{
      const box=id=>document.getElementById(id).getBoundingClientRect()
      const a=box('player')
      return ['heading','stats','action','back'].map(id=>{
        const b=box(id)
        return [id,b.left>=0&&b.top>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1,
          a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom]
      })
    })
    await page.screenshot({path:'.work/results-'+outcome+'-'+size+'.png'})
    assert.ok(boxes.every(([,fits,clear])=>fits&&clear),JSON.stringify(boxes))
  }
  await check('small')
  if(outcome==='result'){
    await page.waitForTimeout(6100)
    await check('small')
  }
  await page.tap('#openPlayer')
  await check('large')
  if(outcome==='result'){
    await page.setViewportSize({width:960,height:414})
    await check('large')
  }
  await page.waitForSelector('#player.playing')
  await page.tap('#vinyl')
  await page.waitForSelector('#player:not(.playing)')
  await page.tap('#vinyl')
  await page.waitForSelector('#player.playing')
  await page.tap('#action')
  await page.waitForSelector('#stage[data-state=brief]')
  assert.equal(await page.isVisible('#player'),false)
  await page.close()
  console.log(outcome,width,height,'music, buttons and restart passed')
}
try{
  for(const args of [['win',844,390],['lose',390,844],['tied',1280,800],['result',568,320]])await finish(...args)
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
