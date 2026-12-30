// Walk the real Settings screens in all catalogues. Reuse a recorded first
// run only for the layout sweep, never for a timing or delivery claim.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {languageNames,strings} from '../web/text.js'
const require=createRequire(import.meta.url),{chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch()
try{
  const errors=[]
  const tablet=process.argv.includes('--tablet')
  const p=await browser.newPage({viewport:tablet?{width:853,height:533}:{width:568,height:320},hasTouch:true,isMobile:true,
    deviceScaleFactor:tablet?3:1})
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    localStorage.setItem('kv.musicPaused','yes')
    localStorage.setItem('kv.fps','30')
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.advance=f,1):raf(f)
    window.now=0
    window.framesFor=n=>{for(let i=0;i<n;i++)advance(now+=100)}
    window.pad={connected:true,index:0,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
  })
  await p.route('**/benchmark.js*',async r=>{
    const response=await r.fetch()
    const body=(await response.text()).replace('function start(){','function start(){ if(window.lastRun){run=lastRun;results();return}')
      .replace('run.m=null;run.bg=null','run.m=null;run.bg=null;window.lastRun=run')
    await r.fulfill({response,body})
  })
  await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=en')
  await p.tap('#settings')
  const check=async(lang,part)=>{
    assert.deepEqual(await p.evaluate(()=>[stage.scrollLeft,stage.scrollTop]),[0,0],lang+' '+part+' stage')
    const failures=await p.evaluate(()=>[...document.querySelectorAll('#home,#preferences,#benchmark,#benchmark button,#benchmark h2,#benchCounts,#benchTime')].filter(el=>el.offsetWidth&&
      (el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)).map(el=>[el.id,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]))
    if(failures.length)errors.push([lang,part,failures])
    if(process.argv.includes('--capture')&&(failures.length||['ru','ar','de'].includes(lang))){
      await p.waitForTimeout(240)
      await p.screenshot({path:'.work/bench310/'+(tablet?'tablet-':'')+lang+'-'+part+'.png',scale:'css'})
    }
  }
  for(const lang of Object.keys(languageNames)){
    await p.selectOption('#lang',lang)
    await check(lang,'settings')
    await p.tap('#benchSettings')
    assert.equal(await p.innerText('#benchTitle'),strings[lang].benchmark)
    assert.equal(await p.innerText('#benchIntro'),strings[lang].benchIntro,'only the description below the title')
    if(lang==='ru')assert.equal(strings.ru.benchIntro,'Проверьте плавность боя на этом устройстве. Бенчмарк покажет отчет производительности вашего устройства. Отчёт можно отправить разработчику для улучшения игры.')
    await check(lang,'intro')
    await p.tap('#benchStart')
    if(lang==='en'){
      const live=await p.evaluate(()=>{
        const samples=[]
        for(let i=0;i<200;i++){
          framesFor(1)
          if(!document.getElementById('benchLive').offsetWidth)continue
          const bar=document.getElementById('benchProgress'),time=document.getElementById('benchElapsed')
          samples.push([time?.textContent,time?.offsetLeft,time?.offsetWidth,bar.offsetLeft,bar.offsetWidth])
        }
        return samples
      })
      assert.ok(live.some(r=>r[0]==='9 s')&&live.some(r=>r[0]==='10 s'))
      assert.ok(live.every(r=>/^\d+ s$/.test(r[0])))
      assert.equal(new Set(live.map(r=>r.slice(1).join())).size,1,'fixed timer and progress bar')
    }
    await p.waitForSelector('#benchResult')
    await check(lang,'results')
    assert.equal(await p.innerText('#benchBack'),strings[lang].menu)
    const centres=await p.evaluate(()=>['benchTitle','benchTime'].map(id=>{
      const el=document.getElementById(id),box=el.getBoundingClientRect()
      return Math.abs(box.left+box.width/2-innerWidth/2)
    }))
    assert.ok(centres.every(n=>n<1),lang+' centred title and sample '+centres)
    await p.tap('#benchReview')
    assert.equal(await p.innerText('#benchBack'),strings[lang].benchReturn)
    await check(lang,'report')
    if(lang==='en'){
      const scrolled=await p.evaluate(()=>{
        const el=document.getElementById('benchPayload')
        pad.axes[3]=1;framesFor(40);pad.axes[3]=0
        return [el.scrollTop,el.scrollHeight-el.clientHeight]
      })
      assert.ok(scrolled[0]>0&&scrolled[0]>=scrolled[1]-1,'controller can read every field '+scrolled)
    }
    await p.tap('#benchBack')
    await p.waitForSelector('#benchResult')
    await p.tap('#benchBack')
    await p.waitForSelector('#play')
    await p.waitForFunction(()=>history.state?.kvMenu==='home')
    await p.tap('#settings')
    await p.waitForSelector('#preferences')
  }
  if(tablet){
    for(const [width,height] of [[2560,1600],[1600,2560],[533,853]]){
      await p.setViewportSize({width,height})
      await p.selectOption('#lang','ru')
      await p.tap('#benchSettings');await p.tap('#benchStart')
      await p.waitForSelector('#benchResult')
      await check('ru','result-'+width)
      const centres=await p.evaluate(()=>[benchTitle,benchTime].map(el=>{
        const r=el.getBoundingClientRect()
        return Math.abs(innerHeight>innerWidth?r.top+r.height/2-innerHeight/2:r.left+r.width/2-innerWidth/2)
      }))
      assert.ok(centres.every(n=>n<1),width+' centred title and sample '+centres)
      await p.tap('#benchBack')
      await p.waitForFunction(()=>history.state?.kvMenu==='home')
      await p.tap('#settings')
    }
  }
  await p.setViewportSize(tablet?{width:533,height:853}:{width:320,height:568})
  await p.selectOption('#lang','ar')
  await p.tap('#benchSettings');await p.tap('#benchStart')
  await p.tap('#benchPlot')
  await check('ar','rotated')
  await p.goBack()
  await p.waitForSelector('#preferences')
  await p.goForward()
  await p.waitForSelector('#benchIntro')
  await p.evaluate(()=>{pad.buttons[1].pressed=true;framesFor(1);pad.buttons[1].pressed=false;framesFor(1)})
  await p.waitForSelector('#preferences')
  console.log('Benchmark layout, rotated touch, history and controller Back',JSON.stringify(errors))
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
