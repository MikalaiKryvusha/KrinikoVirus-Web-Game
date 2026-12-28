import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
try{
  for(const [width,height,locale] of [[568,320,'ru'],[320,568,'ru'],[844,390,'ar'],[1280,720,'de']]){
    const p=await browser.newPage({viewport:{width,height},locale,isMobile:true,hasTouch:true})
    p.setDefaultTimeout(5000)
    const rotated=height>width
    async function check(id){
      const el=p.locator('#'+id)
      await el.tap()
      await p.waitForTimeout(210)
      assert.ok(await el.evaluate(e=>e.matches(':open')),id)
      const side=await el.evaluate(e=>e.style.getPropertyValue('--picker-shift'))
      if(id==='minutes')assert.equal(side,'-100%')
      if(id==='quickLang')assert.equal(side,'0%')
      const box=await el.boundingBox()
      for(const key of ['Home','End']){
        await p.keyboard.press(key)
        await p.waitForTimeout(90)
        const option=el.locator('option:enabled')
        const r=await (key==='Home'?option.first():option.last()).boundingBox()
        const near=rotated?side==='0%'?r.x+r.width<=box.x:r.x>=box.x+box.width:
          side==='0%'?r.y>=box.y+box.height:r.y+r.height<=box.y
        if(!near||r.x<0||r.y<0||r.x+r.width>width+1||r.y+r.height>height+1){
          await p.screenshot({path:'.work/picker-error.png'})
          assert.fail(JSON.stringify({id,key,width,side,box,r}))
        }
      }
      if(id==='minutes'||id==='team3')await p.screenshot({path:'.work/'+id+'-'+width+'.png'})
      await p.keyboard.press('Escape')
      await p.waitForTimeout(190)
    }
    await p.goto(url)
    await check('quickLang')
    await p.tap('#settings')
    await check('lang')
    await p.tap('#done')
    await p.tap('#play')
    await p.tap('#growth')
    await p.selectOption('#slot3','ai')
    for(const id of ['slot0','team0','color0','control0','team3','slot3','minutes'])await check(id)
    await p.tap('#minutes')
    if(width===844){
      for(const size of [{width:320,height:568},{width,height}]){
        await p.setViewportSize(size)
        await p.waitForTimeout(380)
        const r=await p.locator('#minutes option:checked').boundingBox()
        assert.ok(r && r.x>=0 && r.y>=0 && r.x+r.width<=size.width && r.y+r.height<=size.height,JSON.stringify(r))
      }
    }
    await p.locator('#minutes option[value="10"]').tap()
    assert.equal(await p.inputValue('#minutes'),'10')
    console.log(width,height,locale,'both ends of 9 pickers in bounds')
    await p.close()
  }
}finally{
  await browser.close()
  server.close()
}
