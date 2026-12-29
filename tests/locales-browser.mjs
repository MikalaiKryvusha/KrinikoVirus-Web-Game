import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {strings,languageNames} from '../web/text.js'
import {gameBuild} from '../web/version.js'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
const capture=async (p,name)=>{
  if(process.argv.includes('--capture'))await p.screenshot({path:'.work/locale-'+name+'.png',animations:'disabled'})
}
const codes=Object.keys(languageNames)
const build=gameBuild.version+' ('+gameBuild.number+')'
const targets=['https://github.com/MikalaiKryvusha','https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game']
async function open(width,height,locale,offline=false){
  const p=await browser.newPage({viewport:{width,height},locale,isMobile:true,hasTouch:true,offline,reducedMotion:'reduce',
    timezoneId:offline?'America/Los_Angeles':'Europe/Minsk'})
  p.setDefaultTimeout(7500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(offline?pathToFileURL('dist/Krinik-O-Virus.html').href:url)
  await p.waitForSelector('#play')
  return p
}
async function author(p,code){
  await p.tap('#author')
  assert.equal(await p.textContent('#heading'),strings[code].authorName)
  assert.equal(await p.textContent('#authorCard p'),strings[code].authorAlias)
  assert.equal(await p.textContent('#gameVersion'),build)
  assert.equal(await p.getAttribute('#releaseDate','datetime'),gameBuild.releaseDate)
  const date=new Date(gameBuild.releaseDate).toLocaleDateString(code,{dateStyle:'long',timeZone:'UTC'})
  assert.ok((await p.textContent('#releaseDate')).includes(date))
  const links=await p.locator('#authorCard a').evaluateAll(a=>a.map(x=>[x.href,x.querySelector('.address').textContent,x.target,x.rel]))
  assert.deepEqual(links,targets.map(href=>[href,href,'_blank','noopener noreferrer']))
  assert.equal(await p.locator('#overlay button:visible').count(),1)
  assert.equal(await p.evaluate(()=>document.activeElement.id),'closeAuthor')
}
try{
  assert.equal(codes.length,15)
  assert.deepEqual(codes.slice(0,2),['en','ru'])
  const p=await open(568,320,'ru-RU')
  assert.deepEqual(await p.evaluate(()=>{
    const lang=document.getElementById('quickLanguage'),fs=document.getElementById('fullscreen')
    return [lang.offsetWidth,lang.offsetHeight,lang.offsetTop-fs.offsetTop,fs.offsetLeft-lang.offsetLeft-lang.offsetWidth]
  }),[52,28,0,4])
  for(const id of ['quickLang','lang']){
    assert.deepEqual(await p.locator('#'+id+' option').evaluateAll(opts=>opts.map(o=>o.value)),codes)
  }
  await p.tap('#quickLang')
  await capture(p,'list')
  await p.tap('#quickLang option[value=en]')
  await p.tap('#settings')
  assert.equal(await p.textContent('#locale'),'English')
  await p.tap('#lang')
  await p.tap('#lang option[value=ar]')
  assert.equal(await p.textContent('#languageCode'),'AR')
  await p.reload()
  await p.waitForSelector('#play')
  assert.equal(await p.getAttribute('html','dir'),'rtl')
  await p.goto(url+'?lang=ar-EG')
  await p.selectOption('#quickLang','pl')
  await p.reload()
  await p.waitForSelector('#play')
  assert.equal(await p.getAttribute('html','lang'),'pl')
  const overflow=[]
  const check=async (screen,code)=>{
    const clipped=await p.evaluate(()=>{
      const report=[]
      for(const el of document.querySelectorAll('#overlay,#home,.panel,nav button,#modes button,#setup,.slotRow,#authorCard a,#boostChoices button,#topics button,#boostDetail,#begin,.gameHeader')){
        if(!el.offsetWidth)continue
        if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)
          report.push([el.id||el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
      }
      return report
    })
    if(clipped.length)overflow.push([code,screen,clipped])
    if(['ar','ru','de','ja'].includes(code)||clipped.length)await capture(p,code+'-'+screen)
  }
  for(const code of codes){
    await p.selectOption('#quickLang',code)
    const t=strings[code]
    assert.equal(await p.getAttribute('html','lang'),code)
    assert.equal(await p.getAttribute('html','dir'),code==='ar'?'rtl':'ltr')
    assert.equal(await p.textContent('#play'),t.play)
    assert.ok(await p.evaluate(()=>new Set(['help','settings','author'].map(id=>document.getElementById(id).offsetTop)).size===1),'menu row '+code)
    assert.ok(await p.evaluate(()=>new Set(['help','settings','author'].map(id=>document.getElementById(id).offsetWidth)).size===1),'equal widths '+code)
    assert.equal(await p.inputValue('#lang'),code)
    await check('home',code)
    await author(p,code)
    await check('author',code)
    await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'authorProfile')
    await p.keyboard.press('Escape')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'author')
    await p.tap('#settings')
    assert.equal(await p.textContent('#locale'),languageNames[code])
    await check('settings',code)
    await p.tap('#done')
    await p.tap('#help')
    await check('help',code)
    const pictures=new Set()
    for(const [name,copy] of Object.entries({growth:'rule1',hunger:'hungerInfo',self:'rule2',pull:'pullInfo',combat:'rule3',team:'teamInfo',padName:'controls'})){
      await p.tap('#topic-'+name)
      assert.equal(await p.getAttribute('#topic-'+name,'aria-pressed'),'true')
      assert.equal(await p.innerText('#lesson p'),t[copy])
      assert.ok(await p.evaluate(()=>document.querySelector('#topics').getBoundingClientRect().right<=document.querySelector('#lesson').getBoundingClientRect().left))
      pictures.add(await p.locator('#lesson canvas').evaluate(c=>c.toDataURL()))
      if(code==='ru')await capture(p,code+'-'+name)
    }
    assert.equal(pictures.size,7)
    await p.tap('#helpBoosts')
    if(code==='ar'){
      const overlap=await p.evaluate(()=>{
        const range=document.createRange()
        range.selectNodeContents(document.getElementById('heading'))
        const rect=range.getBoundingClientRect()
        const fs=document.getElementById('fullscreen').getBoundingClientRect()
        return [Math.max(0,rect.right-fs.left),Math.max(0,fs.bottom-rect.top)]
      })
      assert.equal(overlap[0]*overlap[1],0,'Arabic title intersects fullscreen '+overlap)
    }
    for(const kind of ['rush','reserve','wave','immunity','berserk','biobomb','fertility','budding','phobia']){
      await p.tap('#guide-'+kind)
      assert.equal(await p.textContent('#guide-'+kind+' strong'),t[kind])
      assert.equal(await p.textContent('#boostDetail'),t[kind+'Info'])
      assert.ok(await p.locator('#guide-'+kind).evaluate(el=>{
        const art=el.querySelector('canvas').getBoundingClientRect()
        const label=el.querySelector('strong').getBoundingClientRect()
        return art.right<=label.left && art.bottom<=el.getBoundingClientRect().bottom+1
      }),code+' '+kind+' icon before label')
      await check('boosts-'+kind,code)
    }
    await p.tap('#action')
    await p.tap('#play')
    await check('modes',code)
    await p.tap('#time')
    await check('setup',code)
    assert.equal(await p.textContent('.rosterHead [data-t=player]'),t.player)
    assert.equal(await p.textContent('#slot0 option:checked'),t.human)
    assert.notEqual(t.player,t.human)
    assert.equal(await p.textContent('.modeCard #ruleName'),t.time)
    assert.equal(await p.textContent('.modeCard #description'),t.timeHint)
    assert.equal(await p.locator('.setupFooter #boosts + #minutes:not([hidden]) + #target[hidden] + #begin').count(),1)
    if(code==='ar'||code==='en'){
      await p.tap('#boosts')
      await p.locator('#level').press('Home')
      await p.locator('#level').press('ArrowUp')
      const state=await p.evaluate(()=>{
        const track=document.querySelector('.boostTrack')
        const thumb=getComputedStyle(track,'::after')
        const range=getComputedStyle(document.getElementById('level'))
        return [getComputedStyle(track).direction,new DOMMatrix(thumb.transform).m41,
          range.direction,range.getPropertyValue('--rail'),document.getElementById('level').value]
      })
      assert.equal(state[1],state[0]==='rtl'?-18:18,JSON.stringify(state))
      assert.match(state[3],state[2]==='rtl'?/to left/:/to right/)
      assert.equal(state[4],'2')
      await capture(p,code+'-switch')
      await p.tap('#boosts')
    }
    await p.tap('#begin')
    assert.equal(await p.textContent('#winRule'),t.timeInfo)
    await check('brief',code)
    await p.tap('#action')
    await p.tap('#pause')
    await check('pause',code)
    await p.tap('#back')
    console.log(code,'menu, links, help, setup, match and pause')
  }
  console.log('Layout overflow',JSON.stringify(overflow))
  const offline=await open(390,844,'ar-EG',true)
  for(const code of ['ar','ru','en']){
    await offline.selectOption('#quickLang',code)
    const box=await offline.locator('#stage').boundingBox()
    assert.ok(Math.abs(box.x)<1 && Math.abs(box.y)<1 && box.width===390 && box.height===844)
    await author(offline,code)
    await capture(offline,'offline-'+code)
    await offline.tap('#closeAuthor')
  }
  await p.selectOption('#quickLang','ru')
  await author(p,'ru')
  // Verify new-tab navigation without relying on GitHub in the test suite.
  await p.context().route('https://github.com/**',r=>r.fulfill({contentType:'text/html',body:'<title>Destination</title>'}))
  for(const id of ['authorProfile','gameRepo']){
    const newTab=p.waitForEvent('popup')
    await p.tap('#'+id)
    const tab=await newTab
    await tab.waitForLoadState('domcontentloaded')
    assert.equal(tab.url(),targets[id==='authorProfile'?0:1])
    assert.equal(await tab.evaluate(()=>window.opener),null)
    await tab.close()
  }
  await p.touchscreen.tap(6,160)
  await p.waitForSelector('#stage[data-state=home]')
  assert.deepEqual(errors,[])
  assert.deepEqual(overflow,[])
  console.log(build,'15 languages and offline author passed')
}finally{
  await browser.close()
  server.close()
}
