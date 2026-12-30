// Browser offers can arrive before the first module. Exercise the real menu
// with controlled single-use events, including cancellation and installed launch.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {languageNames,strings} from '../web/text.js'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url),{chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch()
const origin='http://127.0.0.1:'+server.address().port+'/?lang=ru'
const errors=[]
async function open(mode='browser'){
  const p=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true,deviceScaleFactor:3,offline:mode==='offline'})
  p.setDefaultTimeout(10000)
  p.on('pageerror',err=>errors.push(err.message))
  await p.addInitScript(mode=>{
    localStorage.setItem('kv.musicPaused','yes')
    const match=matchMedia
    window.matchMedia=q=>q.includes('display-mode: '+mode+')')?{matches:true,addEventListener(){}}:match(q)
    if(mode==='ios')Object.defineProperty(navigator,'standalone',{value:true})
    window.calls=0
    window.offer=outcome=>{
      const e=new Event('beforeinstallprompt',{cancelable:true})
      e.prompt=async()=>{
        calls++
        if(outcome==='expired')throw Error('expired')
        return {outcome}
      }
      return !window.dispatchEvent(e)
    }
  },mode)
  if(mode==='browser'){
    await p.route('**/main.js*',async route=>{
      await p.evaluate(()=>{window.early=[!!document.querySelector('#boot'),offer('dismissed')]})
      await route.continue()
    })
  }
  await p.goto(mode==='offline'?pathToFileURL('dist/Krinik-O-Virus.html').href:origin)
  await p.waitForSelector('#play')
  return p
}
try{
  const p=await open()
  assert.deepEqual(await p.evaluate(()=>[...early,calls]),[true,true,0])
  assert.equal(await p.innerText('#install'),'Установить на устройство')
  await p.tap('#install')
  assert.equal(await p.evaluate(()=>calls),1)
  assert.ok(!await p.isVisible('#install'))
  await p.evaluate(()=>offer('expired'))
  await p.tap('#install')
  assert.ok(!await p.isVisible('#install'))
  await p.evaluate(()=>offer('accepted'))
  await p.tap('#fullscreen')
  await p.waitForSelector('#fullscreen[aria-pressed=true]')
  assert.ok(await p.isVisible('#install'))
  await p.tap('#fullscreen')
  await p.tap('#settings')
  assert.ok(!await p.isVisible('#install'))
  await p.tap('#done')
  for(const [width,height] of [[667,210],[568,320],[667,250],[667,260],[320,568],[844,390],[853,533],[533,853],[2560,1600]]){
    await p.setViewportSize({width,height})
    for(const lang of Object.keys(languageNames)){
      await p.selectOption('#quickLang',lang)
      assert.equal(await p.innerText('#install'),strings[lang].install)
      const bounds=await p.evaluate(()=>{
        const b=document.getElementById('install'),r=b.getBoundingClientRect()
        const overlap=[...document.querySelectorAll('nav,#player:not([inert])')].some(el=>{
          const a=el.getBoundingClientRect()
          return a.left<r.right&&a.right>r.left&&a.top<r.bottom&&a.bottom>r.top
        })
        return [b.offsetLeft,b.offsetParent.clientHeight-b.offsetTop-b.offsetHeight,overlap,
          b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))]
      })
      assert.ok(bounds[0]>=0&&bounds[0]<=20&&bounds[1]>=0&&bounds[1]<=20&&!bounds[2]&&bounds[3],lang+' '+width+' '+bounds)
      if(lang==='ru'&&process.argv.includes('--capture'))await p.screenshot({path:'.work/bench310/install-'+width+'.png',scale:'css'})
    }
  }
  await p.tap('#install')
  assert.equal(await p.evaluate(()=>calls),3)
  assert.ok(!await p.isVisible('#install'))
  await p.evaluate(()=>{dispatchEvent(new Event('appinstalled'));offer('dismissed')})
  assert.ok(!await p.isVisible('#install'))
  await p.close()
  for(const mode of ['standalone','fullscreen','ios','unsupported','offline']){
    const q=await open(mode)
    assert.ok(!await q.isVisible('#install'))
    if(mode!=='unsupported')await q.evaluate(()=>offer('accepted'))
    assert.ok(!await q.isVisible('#install'),mode)
    assert.equal(await q.evaluate(()=>calls),0)
    await q.close()
  }
  assert.deepEqual(errors,[])
  console.log('Early offer cancelled, explicit taps, dismissal, expiry, fullscreen, installed, unsupported and offline passed. 15 locales, nine viewports at DPR 3.')
}finally{await browser.close();server.close()}
