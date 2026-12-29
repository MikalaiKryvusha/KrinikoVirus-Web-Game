// Capture the README from real matches with the shipped UI. Use fixed
// simulation ticks, including both sides of a single transfer of the Queen.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_rules220.md]
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {serve} from './serve.mjs'
import {openMatch} from '../design/stage.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const names=process.argv.slice(2)
const wanted=name=>!names.length||names.includes(name)
const staged={menu:'mobile',boosts:'boostGuide',setup:'squads'}
const server=await serve(),browser=await chromium.launch()
const work='.work/gallery210'
mkdirSync(work,{recursive:true})
const ff=(args)=>execFileSync('ffmpeg',['-v','error','-y',...args],{windowsHide:true})
async function save(page,name,lang){
  const png=(await page.screenshot({animations:'disabled'})).toString('base64')
  const webp=await page.evaluate(async png=>{
    const image=new Image();image.src='data:image/png;base64,'+png;await image.decode()
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height
    c.getContext('2d').drawImage(image,0,0)
    return c.toDataURL('image/webp',.94).split(',')[1]
  },png)
  writeFileSync('design/gallery/'+name+'-'+lang+'.webp',Buffer.from(webp,'base64'))
}
async function grab(lang,mode,n,seed,marks){
  const motion=mode==='domination'&&lang==='en'&&wanted('swarm')
  if(!motion&&!marks.some(([,name])=>wanted(name)))return
  const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1.25,locale:lang})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  // The driver steps the actual engine directly. Repaint without scheduling
  // another tick or relying on a repeated zero requestAnimationFrame time.
  await page.route('**/main.js*',async r=>{
    const response=await r.fetch()
    await r.fulfill({response,body:await response.text()+'\nwindow.redraw=()=>{drawMatch();hud()}'})
  })
  await page.route('**/match.js*',async r=>{
    const response=await r.fetch()
    await r.fulfill({response,body:openMatch(await response.text())})
  })
  await page.addInitScript(n=>{
    localStorage.setItem('kv.musicPaused','yes')
    localStorage.setItem('kv.boosts','on')
    localStorage.setItem('kv.roster7',JSON.stringify([0,1,2,3].map(i=>({seat:i,role:i<n?'ai':'empty',color:i+1,team:i+1,level:[7,6,5,4][i],temper:3,control:'mouse'}))))
    const raf=requestAnimationFrame
    window.requestAnimationFrame=f=>f.name==='frame'?(window.run=f,1):raf(f)
    // The paint clock advances once for every delivered frame. Do not
    // change the clock of the rules or any of their random streams.
    const real=performance.now.bind(performance)
    performance.now=()=>window.paintTime??real()
  },n)
  await page.goto('http://127.0.0.1:'+server.address().port+'/?lang='+lang)
  await page.waitForSelector('#play')
  await page.evaluate(async()=>Promise.all([...document.querySelectorAll('#battleArt img')].map(img=>img.decode())))
  await page.click('#play');await page.click('#'+mode)
  await page.evaluate(seed=>{
    const now=Date.now;Date.now=()=>seed
    document.getElementById('begin').click()
    Date.now=now
    document.getElementById('action').click()
    window.paintTime=performance.now()
  },seed)
  await page.mouse.move(2,2)
  await page.waitForTimeout(380)
  async function advance(tick,canvas=false){
    return page.evaluate(async({tick,canvas})=>{
      const {step}=await import('./match.js')
      while(match.ticks<tick&&match.winner===null){
        const edge=Math.min(tick,match.ticks+12)
        while(match.ticks<edge&&match.winner===null)step(match)
        // Do not advance the match a second time during the UI update.
        paintTime+=50
        redraw()
      }
      if(canvas){
        const src=document.getElementById('field')
        const view=window.view??=document.createElement('canvas')
        view.width=760;view.height=420
        const c=view.getContext('2d')
        c.imageSmoothingQuality='high'
        c.drawImage(src,154,158,1292,714,0,0,760,420)
        return view.toDataURL('image/png').split(',')[1]
      }
      return {time:match.ticks,size:[match.w,match.h],units:match.units.length,queen:match.hunt?.queen?.team,flag:match.objective?.flag?.team,zones:match.objective?.points?.map(p=>p.team),teams:match.players.map(p=>p.count)}
    },{tick,canvas})
  }
  if(motion){
    const frames=new Set()
    for(let i=0;i<108;i++){
      const data=await advance(260+i*9,true)
      frames.add(data)
      writeFileSync(work+'/frame-'+String(i).padStart(3,'0')+'.png',Buffer.from(data,'base64'))
    }
    assert.equal(frames.size,108,'Each captured simulation moment must produce a distinct frame')
    const input=work+'/frame-%03d.png'
    ff(['-framerate','15','-i',input,'-vf','trim=end_frame=108,palettegen=stats_mode=diff','-frames:v','1',work+'/palette.png'])
    ff(['-framerate','15','-i',input,'-i',work+'/palette.png','-lavfi','paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle','-frames:v','108','-loop','0','design/swarm.gif'])
  }
  for(const [tick,name] of marks){
    if(!wanted(name))continue
    const status=await advance(tick)
    console.log(lang,name,JSON.stringify(status))
    assert.equal(status.time,tick)
    if(name==='hunt-dna')assert.equal(status.queen,undefined)
    if(name==='hunt-before')assert.equal(status.queen,1)
    if(name==='hunt-after')assert.equal(status.queen,0)
    if(name==='ctf')assert.ok(status.flag)
    if(name==='domination')assert.equal(new Set(status.zones.filter(Boolean)).size,2)
    await save(page,name,lang)
  }
  assert.deepEqual(errors,[])
  await page.close()
}
try{
  const {screens}=JSON.parse(readFileSync('design/flow-map/flow-map.json','utf8'))
  for(const [name,id] of Object.entries(staged)){
    if(!wanted(name))continue
    const {width,height,steps=[]}=screens.find(s=>s.id===id)
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1.5,locale:'en-US'})
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=en')
    await p.waitForSelector('#play')
    for(const {click,press} of steps){if(click)await p.click(click);if(press)await p.keyboard.press(press)}
    await p.waitForTimeout(900)
    await save(p,name,'en')
    console.log(name,'en')
    await p.close()
  }
  for(const lang of ['en','ru']){
    await grab(lang,'domination',4,4,[[1440,'domination']])
    await grab(lang,'ctf',4,9,[[1230,'ctf']])
    await grab(lang,'hunt',2,1,[[150,'hunt-dna'],[1700,'hunt-before'],[1790,'hunt-after']])
    if(lang==='en')await grab(lang,'growth',2,8,[[1550,'field']])
  }
}finally{await browser.close();server.close()}
