// The menu and the tutorial must teach exactly the same seven modes.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {serve} from '../tools/serve.mjs'
import {strings} from '../web/text.js'
import {modeSeconds} from '../web/match.js'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const live=process.argv.includes('--public')
const server=live?null:await serve()
const url=live?'https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/':'http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
async function check(width,height,lang,offline=false){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,locale:lang,offline,reducedMotion:'reduce'})
  page.setDefaultTimeout(14000)
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(offline?pathToFileURL(resolve('dist/Krinik-O-Virus.html')).href:url+'?lang='+lang)
  await page.tap('#help')
  await page.tap('#helpModes')
  const labels=Object.keys(modeSeconds)
  assert.equal(await page.locator('#topics button').count(),labels.length)
  const snapshots=new Set()
  for(const mode of ['hunt','domination','ctf','time','growth','survival','last']){
    await page.tap('#lesson-'+mode)
    const lesson=await page.textContent('#lesson p')
    assert.ok(lesson.includes(strings[lang][mode+'Info']))
    if(['hunt','domination','ctf'].includes(mode))assert.ok(lesson.includes(strings[lang][mode+'Tip']))
    assert.equal(await page.innerText('#lesson-'+mode),await page.textContent('#'+mode+' strong'))
    assert.equal(await page.getAttribute('#lesson-'+mode,'aria-pressed'),'true')
    snapshots.add(await page.locator('#lesson canvas').evaluate(c=>c.toDataURL()))
    if(process.argv.includes('--capture'))await page.screenshot({path:'.work/lesson-'+lang+'-'+mode+'.png'})
  }
  assert.equal(snapshots.size,7)
  await page.tap('#helpBoosts')
  await page.tap('#helpBasics')
  assert.equal(await page.locator('#topics button').count(),7)
  await page.tap('#helpModes')
  await page.tap('#action')
  await page.waitForSelector('#stage[data-state=home]')
  console.log(lang,width,height,offline?'offline':'hosted','7 distinct lessons, all tabs and return')
  await page.close()
}
try{
  await check(568,320,'ru')
  await check(844,390,'en')
  if(!live)await check(390,844,'ar',true)
  assert.deepEqual(errors,[])
}finally{await browser.close();server?.close()}
