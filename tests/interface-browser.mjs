import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { serve } from '../tools/serve.mjs'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const browser=await chromium.launch()
const url='http://127.0.0.1:'+server.address().port+'/'
const errors=[]
const capture=async (p,name)=>{
  if(process.argv.includes('--capture'))await p.screenshot({path:'.work/ui-'+name+'.png'})
}
try{
  for(const [width,height,seats] of [[568,320,4],[390,844,4],[844,390,2],[960,540,3],[1280,720,4]]){
    const p=await browser.newPage({viewport:{width,height},locale:'ru-RU',hasTouch:true,isMobile:true})
    p.setDefaultTimeout(5000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(url)
    await p.tap('#help')
    assert.equal(await p.locator('#overlay .panel').evaluate(el=>getComputedStyle(el).animationName),'panelIn')
    await p.keyboard.press('Tab')
    assert.ok(await p.locator('#helpBasics').evaluate(el=>el===document.activeElement))
    for(const id of ['helpBasics','helpModes','helpBoosts']){
      await p.tap('#'+id)
      await p.waitForTimeout(300)
      assert.ok(await p.evaluate(()=>{
        const dialog=document.querySelector('#overlay')
        const tab=document.querySelector('#helpBoosts').getBoundingClientRect()
        const fs=document.querySelector('#fullscreen').getBoundingClientRect()
        return dialog.scrollHeight<=dialog.clientHeight+1 &&
          (tab.right<=fs.left||tab.left>=fs.right||tab.top>=fs.bottom||tab.bottom<=fs.top)
      }),'help fits at '+width+' '+id)
      await capture(p,id+width)
    }
    await p.tap('#action')
    await p.tap('#play')
    await p.tap('#time')
    await p.tap('#cancel')
    await p.tap('#time')
    const teamWidth=await p.locator('#team1').evaluate(el=>el.offsetWidth)
    assert.equal(teamWidth,Math.max(width,height)<=720?44:48)
    await p.tap('#team1')
    assert.ok(await p.locator('#team1').evaluate(el=>el.matches(':open')&&getComputedStyle(el,'::picker(select)').transitionDuration.includes('0.16s')))
    await p.waitForTimeout(240)
    await capture(p,'team'+width)
    await p.locator('#team1 option[value="3"]').tap()
    assert.equal(await p.inputValue('#team1'),'3')
    await p.selectOption('#team1','2')
    for(let i=2;i<seats;i++)await p.selectOption('#slot'+i,'ai')
    await p.tap('#begin')
    assert.equal(await p.textContent('#action'),'НАЧАТЬ')
    assert.equal(await p.getAttribute('#ruleIcon svg path','d'),await p.getAttribute('#time svg path','d'))
    await p.tap('#action')
    // Exercise number widths within one frame, without changing simulation.
    const blade=await p.getAttribute('#hud .count:first-child .casualties svg path','d')
    assert.match(blade,/^M15\.9 18\.9L3\.5 6\.5/)
    assert.deepEqual(await p.locator('#hud .casualties svg path').evaluateAll(nodes=>nodes.map(el=>el.getAttribute('d'))),
      Array(seats).fill(blade))
    const result=await p.evaluate(()=>{
      const read=sel=>document.querySelector(sel)
      const nodes=Array.from(document.querySelectorAll('#hud,#clock,#hud .count,#hud .count svg,#hud .count b span,#hud .casualties span'))
      const measure=()=>nodes.map(el=>{
        const {left,top,width,height}=el.getBoundingClientRect()
        return [left,top,width,height]
      })
      const initial=measure()
      const overflow={}
      let fixed=true
      for(const value of [0,9,10,99,100,720,9999,10000]){
        read('#clock').textContent=value<10?'0:09':'10:00'
        for(const el of document.querySelectorAll('#hud .count b span'))el.textContent=Math.min(value,720)
        for(const el of document.querySelectorAll('.casualties>span'))el.textContent=(el.classList.contains('tallyPoints')?'★':'')+value
        if(JSON.stringify(measure())!==JSON.stringify(initial))fixed=false
        for(const el of nodes)if(el.clientWidth && el.scrollWidth>el.clientWidth+1)
          overflow[el.id||el.className]=[el.clientWidth,el.scrollWidth,el.textContent]
      }
      const box=read('#hud').getBoundingClientRect(),pause=read('#pause').getBoundingClientRect()
      return {fixed,overflow,fit:!Object.keys(overflow).length,clear:box.right<=pause.left||box.bottom<=pause.top,box:initial[0]}
    })
    console.log(width,height,seats,result)
    await capture(p,'hud'+width)
    assert.ok(result.fixed && result.fit && result.clear)
    await p.close()
  }
  // Even edges. The list of modes fills its panel, the volume label starts
  // where the slider starts and the share ends where it ends.
  for(const lang of ['en','ar'])for(const [width,height] of [[568,320],[844,390],[1280,720]]){
    const p=await browser.newPage({viewport:{width,height}})
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
    await p.goto(new URL('?lang='+lang,url).href)
    await p.click('#play')
    const list=await p.evaluate(()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect(),m=box('#modes'),b=box('#choose'),style=getComputedStyle(document.querySelector('#choose'))
      return [m.left-b.left-parseFloat(style.paddingLeft),b.right-m.right-parseFloat(style.paddingRight)]
    })
    assert.ok(list.every(gap=>Math.abs(gap)<2.5),lang+' '+width+' modes '+list)
    await p.keyboard.press('Escape')
    await p.click('#settings');await p.click('#musicSettings')
    const row=await p.evaluate(()=>{
      const ink=el=>{const r=document.createRange();r.selectNodeContents(el);return r.getBoundingClientRect()}
      const slider=document.querySelector('#musicVolume').getBoundingClientRect(),label=ink(document.querySelector('label[for=musicVolume]')),share=ink(document.querySelector('#musicPercent'))
      return document.documentElement.dir==='rtl'?[slider.right-label.right,share.left-slider.left]:[label.left-slider.left,slider.right-share.right]
    })
    assert.ok(row.every(gap=>Math.abs(gap)<2.5),lang+' '+width+' volume '+row)
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
