// Takes the README pictures from real matches between computer players, so
// they always show the current game. Run `node tools/gallery.mjs [name...]`
// after a change of the look and check every picture by eye. The menu, the
// field, the boost guide and the setup repeat the staged Russian screens of the
// flow map in English, so that both halves of the README show the same.
import { createRequire } from 'node:module'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve } from './serve.mjs'

const require=createRequire(import.meta.url)
const { chromium }=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const wanted=process.argv.slice(2)
const both=['en','ru']
// `until` picks the moment that tells the story of the mode.
const pictures={
  domination:{mode:'domination',langs:both,seed:7,until:m=>m.ticks>900&&m.objective.points.some(p=>p.claim>170&&!p.contested)&&m.objective.points.some(p=>p.team)},
  ctf:{mode:'ctf',langs:both,seed:7,until:m=>m.ticks>900&&m.objective.flag.team&&m.players.every(p=>p.count>60)},
  'hunt-before':{mode:'hunt',langs:both,seed:11,start:m=>{m.first=m.hunt.queen.team},until:m=>m.ticks>300&&m.players.every(p=>p.kills>6)},
  'hunt-after':{mode:'hunt',langs:both,seed:11,start:m=>{m.first=m.hunt.queen.team},until:m=>m.hunt.queen&&m.hunt.queen.team!==m.first&&m.players[m.hunt.queen.team].huntScore>4}
}
const staged={menu:'mobile',field:'small',boosts:'boostGuide',setup:'squads'}
const server=await serve(),browser=await chromium.launch()
async function save(p,name,lang){
  const png=(await p.screenshot()).toString('base64')
  const webp=await p.evaluate(async png=>{
    const image=new Image();image.src='data:image/png;base64,'+png;await image.decode()
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height
    c.getContext('2d').drawImage(image,0,0)
    return c.toDataURL('image/webp',.88).split(',')[1]
  },png)
  await writeFile('design/gallery/'+name+'-'+lang+'.webp',Buffer.from(webp,'base64'))
}
try{
  const screens=JSON.parse(await readFile('design/flow-map/flow-map.json','utf8')).screens
  for(const [name,id] of Object.entries(staged)){
    if(wanted.length&&!wanted.includes(name))continue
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
  // The moving picture of the README. Two swarms meet at one growth site, at
  // twice the speed of play. Needs ffmpeg.
  if(!wanted.length||wanted.includes('swarm')){
    const p=await browser.newPage({viewport:{width:720,height:360},locale:'en-US'}),folder=await mkdtemp(join(tmpdir(),'krinik-swarm-'))
    await p.addInitScript(()=>{
      localStorage.setItem('kv.musicPaused','yes')
      const raf=requestAnimationFrame
      window.requestAnimationFrame=f=>f.name==='frame'?(window.frame=f,1):raf(f)
      let t=0
      window.runFrames=n=>{t||=performance.now();for(let i=0;i<n;i++)window.frame(t+=100)}
    })
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=en')
    await p.click('#play');await p.click('#time')
    for(const i of [0,1])await p.selectOption('#slot'+i,'ai')
    await p.evaluate(()=>{window.realNow=Date.now;Date.now=()=>13})
    await p.click('#begin');await p.evaluate(()=>{Date.now=window.realNow})
    await p.click('#action')
    await p.evaluate(()=>runFrames(90))
    for(let k=0;k<100;k++){
      await p.evaluate(()=>runFrames(2))
      await p.screenshot({path:join(folder,String(k).padStart(3,'0')+'.png')})
    }
    await p.close()
    execFileSync('ffmpeg',['-y','-v','error','-framerate','10','-i',join(folder,'%03d.png'),'-vf','split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle','design/swarm.gif'])
    console.log('swarm.gif')
  }
  for(const [name,{mode,langs,seed,start,until}] of Object.entries(pictures)){
    if(wanted.length&&!wanted.includes(name))continue
    for(const lang of langs){
      const p=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1.5,locale:lang==='ru'?'ru-RU':'en-US'})
      await p.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
      await p.route('**/match.js*',async route=>{
        const source=await (await route.fetch()).text()
        await route.fulfill({contentType:'text/javascript',body:source.replace('const m={w,h,capacity:CAP','const m=globalThis.match={w,h,capacity:CAP')})
      })
      await p.goto('http://127.0.0.1:'+server.address().port+'/?lang='+lang)
      await p.click('#play');await p.click('#'+mode)
      for(const i of [0,1])await p.selectOption('#slot'+i,'ai')
      await p.evaluate(seed=>{window.realNow=Date.now;Date.now=()=>seed},seed)
      await p.click('#begin');await p.evaluate(()=>{Date.now=window.realNow})
      await p.click('#action')
      const second=await p.evaluate(async([start,until])=>{
        const {step,STEP}=await import('./match.js'),done=new Function('return '+until)()
        if(start)new Function('return '+start)()(match)
        while(match.winner===null&&match.ticks<120/STEP&&!done(match))step(match)
        return match.winner===null?match.ticks*STEP:null
      },[start?.toString(),until.toString()])
      await p.waitForTimeout(900)
      await save(p,name,lang)
      console.log(name,lang,'second',second)
      await p.close()
    }
  }
}finally{await browser.close();server.close()}
