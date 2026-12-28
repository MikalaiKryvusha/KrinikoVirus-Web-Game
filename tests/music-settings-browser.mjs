// [TESTED: 2026-12-28 · Chromium, testcases/reports/2026-12-28_150_public.md]
// Exercise the real catalogue and controls. See testcases/TC_music_settings.md.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {serve} from '../tools/serve.mjs'
import {languageNames,strings} from '../web/text.js'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const live=process.argv.includes('--public')
const server=live?null:await serve()
const root=live?'https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/':'http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
async function check(width,height,locale,offline=false,reduce=false){
  const p=await browser.newPage({viewport:{width,height},locale,hasTouch:true,isMobile:width<1000,
    reducedMotion:reduce?'reduce':'no-preference',offline})
  p.setDefaultTimeout(7500)
  p.on('pageerror',err=>errors.push(err.message))
  await p.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
  await p.goto(offline?pathToFileURL('dist/Krinik-O-Virus.html').href:root+'?lang='+locale)
  await p.tap('#settings')
  await p.tap('#musicSettings')
  const row=p.locator('.musicEntry').nth(1)
  await row.waitFor()
  await p.waitForTimeout(250)
  const layout=()=>p.evaluate(()=>['#library','#library h2','#musicVolume','#musicList'].map(s=>{
    const el=document.querySelector(s)
    return [el.offsetLeft,el.offsetTop,el.offsetWidth,el.offsetHeight,getComputedStyle(el).visibility]
  }))
  const before=await layout()
  assert.equal(await p.isVisible('#player'),false)
  await row.locator('button').first().tap()
  await p.waitForSelector('#player.playing[data-size=large]')
  await p.waitForTimeout(330)
  assert.equal(await p.innerText('#trackTitle'),'Cold Iron Maneuver')
  // A touch driver may centre the tapped row by scrolling the library.
  await p.locator('#musicList').evaluate(el=>{el.scrollTop=0})
  const rotated=height>width
  const geometry=await p.evaluate(rotated=>{
    const box=el=>el.getBoundingClientRect()
    const centre=r=>rotated?r.top+r.height/2:r.left+r.width/2
    const range=document.createRange()
    range.selectNodeContents(document.querySelector('#trackTitle'))
    const title=centre(range.getBoundingClientRect())-centre(box(document.querySelector('.needleLine span')))
    // Measure the filled area, not the star's asymmetric bounding box.
    const offsets=Array.from(document.querySelectorAll('.musicEntry:nth-child(2) .starGroup polygon,#cardStars polygon'),star=>{
      let sum=0,moment=0
      const points=Array.from(star.points)
      for(const [i,a] of points.entries()){
        const b=points[(i+1)%points.length],area=a.x*b.y-b.x*a.y
        sum+=area
        moment+=area*(a.y+b.y)
      }
      const r=box(star.closest('button'))
      const c=new DOMPoint(12,moment/(3*sum)).matrixTransform(star.getScreenCTM())
      return rotated?c.x-r.left-r.width/2:c.y-r.top-r.height/2
    })
    const blocked=['#musicInfo','.musicEntry > button'].filter(s=>{
      const el=document.querySelector(s),r=box(el)
      return !el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
    })
    return {title,offsets,blocked}
  },rotated)
  assert.ok(Math.abs(geometry.title)<1,JSON.stringify(geometry))
  assert.equal(geometry.offsets.length,10)
  assert.ok(geometry.offsets.every(n=>Math.abs(n)<.5),JSON.stringify(geometry))
  if(process.argv.includes('--capture'))await p.screenshot({path:'.work/preview-'+width+'.png'})
  assert.deepEqual(geometry.blocked,[])
  assert.deepEqual(await layout(),before)
  await p.tap('#musicInfo')
  const tip=p.locator('#musicHelp')
  await tip.waitFor()
  assert.equal(await tip.getAttribute('role'),'tooltip')
  assert.equal(await p.locator(':modal').count(),0)
  const motion=()=>tip.evaluate(d=>d.getAnimations().length)
  assert.equal((await motion())>0,!reduce)
  await p.waitForTimeout(230)
  assert.equal(await p.getAttribute('#musicInfo','aria-label'),strings[locale].musicGuide)
  assert.ok(await tip.evaluate(el=>{
    const b=document.getElementById('musicInfo')
    return el.offsetWidth<el.parentElement.clientWidth && el.offsetTop>=b.offsetTop+b.offsetHeight &&
      el.offsetLeft+el.offsetWidth>=b.offsetLeft+b.offsetWidth/2
  }))
  await tip.locator('p').first().tap()
  assert.equal(await tip.isVisible(),true)
  assert.equal(await p.isVisible('#player.playing'),true)
  if(process.argv.includes('--capture'))await p.screenshot({path:'.work/music-info-'+width+'.png'})
  await p.touchscreen.tap(6,6)
  assert.equal((await motion())>0,!reduce)
  await tip.waitFor({state:'hidden'})
  assert.equal(await p.isVisible('#library'),true)
  await p.tap('#musicInfo')
  await p.keyboard.press('Escape')
  await tip.waitFor({state:'hidden'})
  await p.tap('#musicInfo')
  await tip.waitFor()
  await p.locator('.musicEntry').nth(2).locator('button').first().tap()
  await tip.waitFor({state:'hidden'})
  await p.waitForSelector('#player.playing[data-size=large]')
  assert.equal(await p.innerText('#trackTitle'),'Siege at Sector Four')
  await p.tap('#vinyl')
  await p.waitForSelector('#player:not(.playing)')
  await p.tap('#vinyl')
  await p.waitForSelector('#player.playing')
  await row.locator('.starGroup .lit').last().tap()
  assert.equal(await row.locator('.lit').count(),0)
  await row.locator('.starGroup button').last().tap()
  assert.equal(await row.locator('.lit').count(),5)
  await p.tap('#closeMusic')
  assert.equal(await p.isVisible('#player'),false)
  console.log(locale,width,height,offline?'offline':live?'public':'local','title offset',geometry.title,
    'max star offset',Math.max(...geometry.offsets.map(Math.abs)),'preview, help, pause, 0 and 5 stars')
  await p.close()
}
try{
  await check(844,390,'ru')
  await check(1280,800,'en')
  await check(390,844,'ar',!live,true)
  const p=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  p.on('pageerror',err=>errors.push(err.message))
  await p.goto(root)
  await p.click('#settings')
  for(const lang of Object.keys(languageNames)){
    await p.selectOption('#lang',lang)
    await p.tap('#musicSettings')
    await p.tap('#musicInfo')
    const help=p.locator('#musicHelp')
    await help.waitFor()
    assert.equal(await p.getAttribute('#musicInfo','aria-label'),strings[lang].musicGuide)
    const titles=['Glass Slide Skirmish','Cold Iron Maneuver','Siege at Sector Four','Vector of Conquest',
      'Calculated Breach','Terminal Infiltration','Containment Protocol','Cold Logic of War']
    assert.deepEqual(await p.locator('.musicEntry > span').allTextContents(),titles)
    assert.deepEqual(await p.locator('.musicEntry > span').evaluateAll(rows=>rows.map(r=>r.title)),titles)
    assert.equal(await help.locator('p').allTextContents().then(lines=>lines.join(' ')),
      [strings[lang].musicFrequency,strings[lang].musicDisable,strings[lang].musicListen].join(' '))
    assert.ok(await help.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1),lang)
    await p.tap('#musicInfo')
    await help.waitFor({state:'hidden'})
    await p.tap('#closeMusic')
    await p.waitForFunction(()=>history.state?.kvMenu==='preferences')
  }
  console.log('All 15 tooltips fit at 568 x 320. Eight original English titles in every locale.')
  assert.deepEqual(errors,[])
}finally{await browser.close();server?.close()}
