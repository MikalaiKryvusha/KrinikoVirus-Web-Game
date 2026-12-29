import { createRequire } from 'node:module'
import { strict as assert } from 'node:assert'
import { serve } from '../tools/serve.mjs'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
try{
  for(const [width,height,locale] of [[568,320,'ru-RU'],[390,844,'en-US']]){
    const p=await browser.newPage({viewport:{width,height},locale,isMobile:true,hasTouch:true})
    p.setDefaultTimeout(7500)
    const errors=[]
    p.on('pageerror',err=>errors.push(err))
    await p.goto(url)
    for(const mode of ['last','time','domination','ctf','growth','survival','hunt']){
      await p.tap('#play')
      const title=await p.innerText('#'+mode+' strong')
      if(mode==='time'){
        assert.equal(title,locale==='ru-RU'?'Жатва':'Harvest')
        assert.equal(await p.textContent('#time small'),'5:00')
      }
      await p.tap('#'+mode)
      assert.equal(await p.isVisible('#minutes'),!['last','ctf','domination'].includes(mode))
      const race=['ctf','domination'].includes(mode)
      assert.equal(await p.isVisible('#target'),race)
      const target=mode==='ctf'?'300':'50'
      if(race){
        assert.equal(await p.inputValue('#target'),'100')
        assert.deepEqual(await p.locator('#target option').evaluateAll(a=>a.map(e=>Number(e.value))),[50,100,150,200,250,300])
        await p.selectOption('#target',target)
      }
      if(!['last','ctf','domination'].includes(mode)){
        assert.equal(await p.inputValue('#minutes'),'5')
        assert.deepEqual(await p.locator('#minutes option').evaluateAll(a=>a.map(e=>Number(e.value))),[1,2,3,4,5,6,7,8,9,10])
      }
      assert.equal(await p.textContent('#ruleName'),title)
      await p.tap('#begin')
      await p.waitForSelector('#stage[data-state=brief]')
      assert.equal(await p.textContent('#heading'),title)
      if(race){
        assert.ok((await p.textContent('#winRule')).includes(target))
        assert.ok(!(await p.textContent('#winRule')).includes('100'))
        assert.deepEqual(await p.locator('#hud [aria-valuemax]').evaluateAll(a=>a.map(el=>el.getAttribute('aria-valuemax'))),[target,target])
      }
      assert.equal(await p.getAttribute('#ruleIcon svg path','d'),await p.getAttribute('#'+mode+' svg path','d'))
      assert.equal(await p.locator('#overlay button:visible').count(),1)
      assert.equal(await p.textContent('#action'),locale==='ru-RU'?'НАЧАТЬ':'START')
      assert.equal(await p.locator('#hint,#foot').count(),0)
      const time=['last','ctf','domination'].includes(mode)?'0:00':'5:00'
      if(mode==='time')assert.match(await p.textContent('#controlRule'),/5:00$/)
      const count=mode==='survival'?'12':'110'
      assert.equal(await p.textContent('#clock'),time)
      assert.equal(await p.textContent('#mine'),count)
      assert.ok(await p.locator('#overlay').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
      await p.waitForTimeout(['last','ctf','domination'].includes(mode)?3300:250)
      assert.equal(await p.textContent('#clock'),time)
      assert.equal(await p.textContent('#mine'),count)
      await p.tap('#action')
      await p.waitForSelector('#stage[data-state=play]')
      await p.waitForFunction(t=>document.getElementById('clock').textContent!==t,time)
      await p.tap('#pause')
      await p.tap('#back')
    }
    assert.deepEqual(errors,[])
    console.log('Seven rules, paused opening and confirmation',width,height,locale)
    await p.close()
  }
}finally{
  await browser.close()
  server.close()
}
