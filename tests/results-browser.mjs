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
// Rate the sole results track back to zero. A held button spans two
// frames so the scoreboard must not take focus between presses.
async function clearRating(page,frames){
  await page.evaluate(()=>{
    const pad={index:0,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    window.pressButton=async(index,n)=>{
      for(const pressed of [true,false]){
        pad.buttons[index].pressed=pressed
        for(let i=0;i<n;i++)await new Promise(requestAnimationFrame)
      }
    }
  })
  const press=i=>page.evaluate(([index,n])=>window.pressButton(index,n),[i,frames])
  await page.waitForSelector('#player.playing')
  for(const i of [3,15,15,15])await press(i)
  assert.equal(await page.evaluate(()=>document.activeElement===document.querySelector('#cardStars button:nth-child(3)')),true)
  await press(0)
  assert.deepEqual(errors,[])
  assert.equal(await page.locator('#cardStars button').count(),0)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'action')
  await press(0)
  await page.waitForSelector('#stage[data-state=brief]')
}
async function finish(outcome,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'ru-RU'})
  page.setDefaultTimeout(7500)
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/match.js*',async route=>{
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
  await page.waitForFunction(()=>document.querySelector('#trackTitle').textContent==='Cold Logic of War')
  // The winner stands first under a crown. A draw has none.
  const table=await page.locator('.statTeam').evaluateAll(rows=>rows.map(r=>({team:r.dataset.team,crown:r.querySelectorAll('.statCrown svg').length,
    gold:(s=>s.content!=='none'&&Number(s.opacity)>0&&parseFloat(s.height)>8&&s.backgroundImage.includes('gradient'))(getComputedStyle(r,'::before')),names:r.querySelectorAll('.statName').length,
    result:Number(r.querySelector('.statResult').textContent)})))
  const winners=table.filter(r=>r.crown)
  assert.deepEqual(winners.map(r=>r.team),outcome==='tied'?[]:[outcome==='lose'?'2':'1'],JSON.stringify(table))
  assert.ok(table.every((r,i)=>r.gold===!!r.crown && (!r.crown||i===0) && r.names===1),JSON.stringify(table))
  assert.ok(table.every((r,i)=>i<2||r.result<=table[i-1].result),'ordered by result')
  assert.equal(await page.locator('#stats small').count(),0,'the line of team totals is gone')
  async function check(size){
    await page.waitForSelector(size==='gone'?'#player[inert]':'#player:not([inert])[data-size='+size+']',{state:'attached'})
    await page.waitForTimeout(300)
    const boxes=await page.evaluate(()=>{
      const box=id=>document.getElementById(id).getBoundingClientRect()
      const a=document.querySelector('#overlay .panel').getBoundingClientRect()
      const offset=[a.left+a.width/2-innerWidth/2,a.top+a.height/2-innerHeight/2]
      const fits=['heading','stats','action','back'].map(id=>{
        const b=box(id)
        return [id,b.left>=0&&b.top>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1]
      })
      return {offset,fits}
    })
    await page.screenshot({path:'.work/results-'+outcome+'-'+size+'.png'})
    console.log(outcome,size,'centre offset',boxes.offset)
    assert.ok(boxes.fits.every(([,fits])=>fits),JSON.stringify(boxes))
    assert.ok(boxes.offset.every(n=>Math.abs(n)<1),JSON.stringify(boxes))
  }
  await check('small')
  if(outcome==='result'){
    await check('gone')
    await page.waitForSelector('#player',{state:'hidden'})
    const compact=await page.locator('#player').evaluate(el=>el.getBoundingClientRect().width)
    await page.keyboard.press('m')
    await check('small')
    assert.equal(await page.locator('#player').evaluate(el=>el.getBoundingClientRect().width),compact)
    await page.keyboard.press('m')
  }else{
    await page.tap('#openPlayer')
  }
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
  if(outcome==='tied'){
    await page.mouse.move(50,40)
    await check('small')
    await check('gone')
    await page.waitForSelector('#player',{state:'hidden'})
    assert.equal(await page.locator('#player.playing').count(),1)
  }
  if(outcome==='win'||outcome==='lose'){
    await page.waitForSelector('#player[data-size=small]')
    await clearRating(page,outcome==='win'?1:2)
  }else await page.tap('#action')
  await page.waitForSelector('#stage[data-state=brief]')
  assert.equal(await page.isVisible('#player'),false)
  await page.close()
  console.log(outcome,width,height,'music, buttons and restart passed')
}
// Allies need more room. Measure every cell in every language on a small and
// a large screen, and read the table the way a screen reader does.
async function allies(width,height){
  const page=await browser.newPage({viewport:{width,height}})
  page.setDefaultTimeout(9000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
  await page.route('**/match.js*',async route=>{
    const source=await (await route.fetch()).text()
    await route.fulfill({contentType:'text/javascript',body:source.replace('const m={w,h,mode,limitSeconds','const m=globalThis.match={w,h,mode,limitSeconds')})
  })
  const languages=['en','ru','de','fr','es','ja','it','ar','ko','pl','nl','ro','zh','sv','cs']
  for(const [k,lang] of languages.entries()){
    await page.goto('http://127.0.0.1:'+server.address().port+'/?lang='+lang)
    await page.click('#play');await page.click('#survival')
    for(const i of [2,3])await page.selectOption('#slot'+i,'ai')
    await page.click('#begin');await page.click('#action')
    // Every other table is a close race, one tick apart. Hundredths tell them.
    const close=k%2===0
    await page.evaluate(close=>{match.players.forEach((q,i)=>{q.team=i<2?1:2;q.longest=[36000,900,close?35999:4300,100][i];q.kills=100+i});match.winner=1},close)
    await page.waitForSelector('.statTeam.winner')
    const shown=await page.locator('.statTeam .statResult').allTextContents()
    assert.match(shown[0],close?/600[.]00/:/600[.]0(?!0)/,lang)
    assert.notEqual(shown[0],shown[1],lang+' the winner lasted longer')
    const table=await page.locator('#stats').evaluate(el=>({
      cut:[...el.querySelectorAll('span')].filter(c=>c.textContent&&c.scrollWidth>c.clientWidth+1).map(c=>c.textContent),
      // Arabic mixes directions, so compare the lines and not the pieces.
      tall:[...el.querySelectorAll('.statTeam .statResult')].filter(c=>{
        const r=document.createRange();r.selectNodeContents(c)
        const tops=Array.from(r.getClientRects(),b=>b.top)
        return Math.max(...tops)-Math.min(...tops)>8
      }).length,
      head:el.querySelectorAll('.statHead [role=columnheader]').length,
      rows:[...el.querySelectorAll('.statTeam [role=row]')].map(r=>r.querySelectorAll('[role=cell]').length)}))
    assert.deepEqual(table.cut,[],lang+' '+width)
    assert.equal(table.tall,0,lang+' keeps the total on one line')
    // Three cells of the first line span both players of a team.
    assert.deepEqual(table.rows,[table.head,table.head-3,table.head,table.head-3],lang)
    const box=await page.locator('#overlay .panel').boundingBox()
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,lang+JSON.stringify(box))
  }
  await page.close()
  console.log('Allied results fit in',languages.length,'languages at',width+'×'+height)
}
try{
  await allies(568,320)
  await allies(1280,720)
  for(const args of [['lose',854,533],['win',844,390],['lose',390,844],['tied',1280,800],['result',568,320]])await finish(...args)
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
