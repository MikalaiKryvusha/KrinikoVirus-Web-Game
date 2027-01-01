// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_220.md] Play the approved four-colony fixture and read the actual report.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import * as scenes from '../design/stage.mjs'
import * as music from './music-fixture.mjs'
import {languageNames,strings} from '../web/text.js'

const require=createRequire(import.meta.url)
const engines=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(0,undefined,{...scenes,...music})
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await engines[process.argv.includes('--webkit')?'webkit':'chromium'].launch()
const errors=[]
async function open(width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:'ru-RU',reducedMotion:'reduce'})
  page.setDefaultTimeout(15000)
  page.on('pageerror',err=>errors.push(err.message))
  await page.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
  return page
}
async function smoke(){
  const p=await open(844,390)
  const shot=name=>p.screenshot({path:'.work/timeline-'+name+'.png'})
  const values=()=>p.locator('#legend strong').allTextContents()
  const at=tick=>assertTick(p,tick)
  await p.goto(url+'stage.html?scene=results')
  await p.waitForSelector('#stage[data-staged]',{timeout:60000})
  assert.deepEqual(errors,[])
  assert.deepEqual(await p.locator('[role=tab]').allTextContents(),['Итоги','Графики','События'])
  assert.deepEqual(await p.locator('.statTeam .statResult').allTextContents(),['100','14'])
  assert.equal(await p.locator('.statHead span').nth(3).textContent(),'Рождено')
  assert.deepEqual(await p.locator('.statTeam .statName + span').allTextContents(),['1016','197','116','110'])
  assert.deepEqual((await p.locator('.statHead span').allTextContents()).slice(3,6),['Рождено','Убито','Потеряно'])
  assert.deepEqual(await p.locator('.statTeam .statName + span + span').allTextContents(),['64','82','63','83'])
  assert.deepEqual(await p.locator('.statTeam .statName + span + span + span').allTextContents(),['436','123','107','110'])
  await shot('summary')
  await p.tap('#tab-graphs')
  await at(5743)
  assert.deepEqual(await values(),['580','74','9','0'])
  const graph=p.locator('#plot')
  await graph.press('Home')
  await at(0)
  for(let i=0;i<45;i++)await graph.press('ArrowRight')
  await at(2700)
  assert.deepEqual(await values(),['265','3','12','1'])
  await shot('chart')
  await p.tap('[data-group]')
  assert.deepEqual(await values(),['268','13'])
  await p.tap('[data-metric=score]')
  assert.deepEqual(await values(),['2','24'])
  await at(2700)
  await p.tap('[data-line="0"]')
  assert.equal(await p.locator('#plot polyline:visible').count(),1)
  await p.tap('[data-line="1"]')
  assert.equal(await p.locator('#plot polyline:visible').count(),2)
  await p.tap('#tab-events')
  await shot('events')
  await p.keyboard.press('Tab')
  await p.locator('#tab-events').press('Home')
  assert.equal(await p.getAttribute('#tab-summary','aria-selected'),'true')
  await p.locator('#tab-summary').press('End')
  assert.equal(await p.getAttribute('#tab-events','aria-selected'),'true')
  await p.tap('[data-event="1027"]')
  await at(1027)
  assert.equal(await p.innerText('#plot output'),'0:17,12')
  await p.tap('[data-metric=lost]')
  await at(1027)
  await p.tap('#resultInfo')
  assert.match(await p.innerText('#resultTip'),/голода/)
  await p.keyboard.press('Escape')
  assert.equal(await p.isVisible('#resultTip'),false)
  await p.keyboard.press('Escape')
  await p.tap('[data-person="0"]')
  await shot('details')
  assert.deepEqual(await p.locator('#colonyVeil dd').allTextContents(),['110','580','1016','436','64','655 · 1:29,02'])
  await p.tap('[data-peak]')
  await at(5341)
  assert.equal((await values())[0],'655')
  await graph.press('End')
  await graph.press('ArrowLeft')
  await at(5700)
  await graph.press('ArrowRight')
  await at(5743)
  await p.evaluate(async()=>{
    const pad={index:0,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0]}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
    for(const pressed of [true,false]){
      pad.buttons[14].pressed=pressed
      await new Promise(requestAnimationFrame)
    }
  })
  await at(5700)
  for(const [width,height] of [[390,844],[568,320],[1280,800]]){
    await p.setViewportSize({width,height})
    // Mounting the legend can change only the height before ResizeObserver fires.
    await p.waitForFunction(()=>{
      const graph=document.querySelector('#plot'),box=graph.querySelector('svg').viewBox.baseVal
      return box.width===graph.clientWidth&&box.height===graph.clientHeight
    })
    const b=await graph.boundingBox()
    await p.touchscreen.tap(b.x+1,b.y+1)
    await at(0)
    await p.touchscreen.tap(b.x+b.width-2,b.y+b.height-2)
    await at(5743)
    await shot('chart-'+width)
    if(width===568&&browser.browserType().name()==='chromium'){
      const session=await p.context().newCDPSession(p)
      const drag=(type,x)=>session.send('Input.dispatchTouchEvent',{
        type,touchPoints:type==='touchEnd'?[]:[{x:b.x+x,y:b.y+20}]})
      await drag('touchStart',1)
      await drag('touchMove',110)
      await drag('touchMove',210)
      await drag('touchEnd')
      assert.equal(await p.getAttribute('#tab-graphs','aria-selected'),'true')
      const selected=Number(await p.getAttribute('#plot','aria-valuenow'))
      assert.ok(selected>0&&selected<5743)
      await session.detach()
    }
  }
  // Back dismisses one layer at a time without consuming the rematch entry.
  await p.goBack()
  await p.waitForSelector('#tab-summary[aria-selected=true]')
  await p.tap('[data-person="1"]')
  await p.goBack()
  await p.waitForSelector('#colonyVeil',{state:'hidden'})
  assert.ok(await p.isVisible('#tab-summary'))
  assert.equal(await p.evaluate(()=>history.state.kvMenu),'setup')
  await p.tap('#action')
  await p.waitForSelector('#stage[data-state=brief]')
  assert.equal(await p.locator('[role=tab]').count(),0)
  await p.tap('#action')
  await p.tap('#pause')
  assert.ok(await p.isVisible('#stats'))
  assert.equal(await p.locator('[data-person]').count(),0)
  await p.close()
  console.log('KUIPS match, fractions, grouping, losses, peak, rotation and rematch passed')
}
async function assertTick(p,tick){
  assert.equal(await p.getAttribute('#plot','aria-valuenow'),String(tick))
}
// Use the real start and finish paths with a shortened clock and four teams.
// A zero score and a subsecond draw exercise both chart denominators.
async function locales(){
  const p=await open(568,320)
  const problems=[]
  await p.route('**/match.js*',async route=>{
    const response=await route.fetch()
    const source=(await response.text()).replaceAll('\r\n','\n').replace('  return m\n}', `
      m.limitSeconds=1/60
      if(m.mode==='survival')for(const player of m.players)player.longest=36000-player.id
      return m
    }`)
    assert.ok(source.includes('m.limitSeconds=1/60'))
    await route.fulfill({response,body:source})
  })
  await p.addInitScript(()=>localStorage.setItem('kv.roster7',JSON.stringify([4,3,1,2].map((team,i)=>({
    seat:i,team,color:i+1,role:i?'ai':'human',control:'mouse',level:4,temper:3
  })))))
  for(const lang of Object.keys(languageNames)){
    await p.goto(url+'?lang='+lang)
    for(const id of ['play','time','begin','action'])await p.tap('#'+id)
    await p.waitForSelector('#stage[data-state=tied]')
    assert.equal(await p.locator('.statCrown svg').count(),0)
    await p.tap('#resultInfo')
    assert.ok((await p.innerText('#resultHint')).includes(strings[lang].harvestStart))
    await p.keyboard.press('Escape')
    assert.deepEqual(await p.locator('.statTeam .statName + span').allTextContents(),['110','110','110','110'])
    const fits=async()=>{
      const issues=await p.evaluate(()=>[...document.querySelectorAll('.finished button,.finished [role=cell],.finished [role=columnheader],#stats,#analysis,#legend,.metrics,#colonyVeil section')]
        .filter(el=>el.offsetWidth&&(el.scrollWidth>el.clientWidth+1||getComputedStyle(el).overflowY!=='visible'&&el.scrollHeight>el.clientHeight+1))
        .map(el=>[el.id||el.className,el.textContent.slice(0,40),el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]))
      if(issues.length)problems.push([lang,await p.getAttribute('#overlay .panel','data-tab'),issues])
    }
    await fits()
    await p.tap('[data-person="0"]')
    await fits()
    await p.keyboard.press('Escape')
    await p.tap('#tab-events')
    await p.tap('[data-event]')
    await assertTick(p,1)
    assert.equal(await p.locator('#plot polyline').count(),4)
    assert.deepEqual(await p.locator('#legend strong').allTextContents(),['0','0','0','0'])
    assert.doesNotMatch(await p.locator('#plot').innerHTML(),/NaN|Infinity|undefined/)
    await fits()
    await p.tap('[data-metric=count]')
    await fits()
    await p.tap('[data-group]')
    await fits()
    await p.tap('#back')
    await p.waitForSelector('#stage[data-state=home]')
    // The four longest team labels together with close, ten-minute records
    // must fit even when values change after the paths have been drawn.
    for(const id of ['play','survival','begin','action'])await p.tap('#'+id)
    await p.waitForSelector('#tab-summary')
    assert.deepEqual(await p.locator('.statTeam .statName + span').allTextContents(),['12','12','12','12'])
    await p.tap('#tab-graphs')
    await p.tap('[data-metric=score]')
    const records=await p.locator('#legend strong').allTextContents()
    assert.equal(records.length,4)
    assert.match(records[0],/^600\.00/)
    await fits()
    await p.locator('#plot').press('Home')
    await fits()
    await p.locator('#plot').press('End')
    await fits()
  }
  await p.close()
  assert.deepEqual(problems,[])
  console.log('Short draws and four teams fit at 568x320 in all 15 languages')
}
try{
  await smoke()
  await locales()
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
