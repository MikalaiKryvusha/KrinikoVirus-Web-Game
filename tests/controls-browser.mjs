import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch()
const errors=[]
async function checkList(p,id,track,rotated){
  const list=p.locator('#'+id)
  const rail=p.locator('#'+track)
  await p.waitForTimeout(320)
  const m=await list.evaluate(el=>el.scrollHeight-el.clientHeight)
  assert.ok(m>1,id+' should overflow in the small viewport')
  const box=await rail.boundingBox()
  assert.ok(box,id)
  const clear=await list.evaluate((el,rotated)=>{
    const track=el.nextElementSibling.getBoundingClientRect()
    return Array.from(el.children).every(row=>{
      const r=row.getBoundingClientRect()
      return rotated?r.bottom<=track.top:r.right<=track.left
    })
  },rotated)
  assert.ok(clear,id+' overlaps track')
  const read=()=>list.evaluate(el=>el.scrollTop)
  const move=t=>p.mouse.move(box.x+box.width*(rotated?1-t:.5),box.y+box.height*(rotated?.5:t),{steps:6})
  const thumb=await rail.locator('div').boundingBox()
  await p.mouse.move(thumb.x+thumb.width/2,thumb.y+thumb.height/2)
  await p.mouse.down()
  await move(.5)
  const middle=await read()
  assert.ok(Math.abs(middle-m/2)<Math.max(4,m*.025),id+' halfway '+middle+'/'+m)
  await move(1)
  await p.mouse.up()
  assert.ok(Math.abs(await read()-m)<3)
  await list.evaluate(el=>el.scrollTop=0)
  if(!rotated){
    await list.hover()
    await p.mouse.wheel(0,100)
    await p.waitForTimeout(240)
    assert.ok(await read()>0,id+' wheel')
    await list.evaluate(el=>el.scrollTop=0)
    const b=await list.boundingBox()
    const cdp=await p.context().newCDPSession(p)
    const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:b.x+b.width*.5,y}]:[]})
    await touch('touchStart',b.y+b.height-6)
    for(let i=1;i<=6;i++)await touch('touchMove',b.y+b.height-6-i*(b.height-12)/6)
    await touch('touchEnd')
    await p.waitForTimeout(350)
    assert.ok(await read()>0,id+' swipe')
    await cdp.detach()
  }
  await list.locator('button').first().focus()
  await p.keyboard.press('Shift+Tab')
  await p.keyboard.press('Tab')
  assert.ok(await read()<=4,id+' keyboard start')
  console.log(id,rotated?'portrait':'landscape',m)
}
try{
  for(const [width,height,lang] of [[568,320,'ru'],[568,320,'ar'],[320,568,'ar']]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,locale:lang})
    p.on('pageerror',err=>errors.push(err.message))
    p.setDefaultTimeout(5000)
    await p.goto(url+'?lang='+lang)
    await p.tap('#play')
    await p.tap('#time')
    if(lang==='ru'){
      assert.equal(await p.textContent('#setup [data-t=player]'),'Игрок')
      assert.equal(await p.textContent('#slot0 option:checked'),'Человек')
    }
    await p.waitForTimeout(320)
    for(const id of ['level','temper']){
      const input=p.locator('#'+id)
      const b=await input.boundingBox()
      const radius=await input.evaluate(el=>parseFloat(getComputedStyle(el).getPropertyValue('--thumb'))/2)
      const stops=id==='level'?7:5
      assert.equal(await input.getAttribute('max'),String(stops))
      for(let v=1;v<=stops;v++){
        const fraction=(lang==='ar'?stops-v:v-1)/(stops-1)
        if(height>width)await p.touchscreen.tap(b.x+b.width/2,b.y+radius+fraction*(b.height-2*radius))
        else await p.touchscreen.tap(b.x+radius+fraction*(b.width-2*radius),b.y+b.height/2)
        assert.equal(await input.inputValue(),String(v))
      }
      await input.press('Home')
      await input.press(lang==='ar'?'ArrowLeft':'ArrowRight')
      assert.equal(await input.inputValue(),'2')
    }
    await p.selectOption('#minutes','9')
    await p.reload()
    await p.waitForSelector('#play')
    assert.equal(await p.getAttribute('html','lang'),lang)
    await p.tap('#play')
    await p.tap('#time')
    for(const id of ['level','temper','minutes'])assert.equal(await p.inputValue('#'+id),id==='minutes'?'9':'2')
    await p.waitForTimeout(340)
    const offset=await p.evaluate(()=>{
      const head=document.querySelector('.rosterHead span')
      const range=document.createRange()
      range.selectNodeContents(head)
      const title=range.getBoundingClientRect()
      const column=document.querySelector('.roleCell').getBoundingClientRect()
      return innerWidth>innerHeight?(title.left+title.right-column.left-column.right)/2:
        (title.top+title.bottom-column.top-column.bottom)/2
    })
    assert.ok(Math.abs(offset)<1,'Player header offset '+offset)
    await p.screenshot({path:'.work/stops-'+lang+width+'.png'})
    await p.tap('#cancel')
    await p.tap('#growth')
    assert.equal(await p.inputValue('#minutes'),'5')
    await p.tap('#cancel')
    await p.tap('#modeBack')
    await p.tap('#help')
    await checkList(p,'topics','topicTrack',height>width)
    await p.tap('#helpBoosts')
    await checkList(p,'boostChoices','boostTrack',height>width)
    await p.tap('#action')
    await p.tap('#settings')
    await p.tap('#musicSettings')
    await checkList(p,'musicList','musicTrack',height>width)
    const star=p.locator('.musicEntry').nth(6).locator('.starGroup button').last()
    await star.press('Enter')
    assert.equal(await star.evaluate(el=>el===document.activeElement&&el.classList.contains('lit')),true)
    await p.screenshot({path:'.work/library-'+lang+width+'.png'})
    await p.locator('#musicList').evaluate(el=>{while(el.children.length>1)el.lastChild.remove()})
    await p.waitForSelector('#musicTrack',{state:'hidden'})
    await p.close()
  }
  // The very rim of the screen belongs to the field.
  const rim=await browser.newPage({viewport:{width:1280,height:720}})
  rim.on('pageerror',e=>errors.push(e.message))
  await rim.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
  await rim.route('**/match.js*',async route=>{
    const source=await (await route.fetch()).text()
    await route.fulfill({contentType:'text/javascript',body:source.replace('const m={w,h,capacity:CAP','const m=globalThis.match={w,h,capacity:CAP')})
  })
  await rim.goto(url)
  await rim.click('#play');await rim.click('#last');await rim.click('#begin');await rim.click('#action')
  for(const [x,y] of [[0,300],[1279,500],[500,719]]){
    const before=await rim.evaluate(()=>match.players[0].flags.length)
    await rim.mouse.click(x,y)
    assert.equal(await rim.evaluate(()=>match.players[0].flags.length),before+1,'click at '+[x,y])
  }
  console.log('Clicks on three rims plant flags')
  await rim.close()
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  server.close()
}
