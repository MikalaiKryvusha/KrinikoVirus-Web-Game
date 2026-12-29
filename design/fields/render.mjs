// Render comparison assets only. All instrumentation stays in Playwright.
// [TESTED: 2026-12-29 · KUIPS and browser comparison, testcases/reports/2026-12-29_fields.md]
import {createRequire} from 'node:module'
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {serve} from '../../tools/serve.mjs'
import * as silence from '../../tests/music-fixture.mjs'
import {patterns,fragment,studyDir,defaultLevel,ids,soft} from './patterns.mjs'
import {SHOOT_TEXT,textToFile} from '../../../KUIPS/src/shoot.mjs'
import assert from 'node:assert/strict'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const root=studyDir
await mkdir(root+'/screens',{recursive:true})
const manifest=JSON.parse(await readFile('design/flow-map/flow-map.json','utf8'))
const {width,height}=manifest.screen
const scale=1.5,W=width*scale,H=height*scale
const paint=await readFile('web/paint.js','utf8')
const prior=execFileSync('git',['show','v1.6.1:web/paint.js'],{encoding:'utf8'})
const old=prior.slice(prior.indexOf('float hash('),prior.indexOf('`]])',prior.indexOf('float hash(')))
const base=paint.slice(paint.indexOf('float hash('),paint.indexOf('void main()',paint.indexOf('float hash(')))
assert(old.startsWith('float hash')&&old.includes('void main()')&&base.includes('float fbm'))
const catalog={'1.6.1':[800,600,old],'2.0.0':null}
for(const id of Object.keys(patterns)){
  // Keep the large clouds and replace the two finest noise octaves by
  // their mean, so the colour balance survives the gentler treatment.
  const noise=soft&&id!=='D'?base.replace('i<5','i<3').replace('return a;','return a+.0556;'):base
  catalog[id]=[W,H,'precision highp int;\n'+noise+fragment(id,W,H)]
}
const server=await serve(0,undefined,silence)
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const errors=[]
const layers={},scenes={},statsById={}
const out=(name,url)=>writeFile(root+'/'+name+'.webp',Buffer.from(url.split(',')[1],'base64'))
try{
  const open=async(count)=>{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:scale,locale:'ru-RU',reducedMotion:'reduce'})
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/music/*.mp3*',route=>route.fulfill({contentType:'audio/wav',body:silence.silence(4)}))
    await page.route('**/paint.js*',route=>route.fulfill({contentType:'text/javascript',body:paint+`
      export function sample(shader,w,h,starSeed){
        texture=shader ? runShader(...shader) : liquid()
        if(!texture) throw Error('Texture failed to compile or WebGL unavailable')
        const sky=backdrop(w,h,false)
        // Put a second, fine layer above the softly lit gas. Draw once
        // into the asset. The brightest pinpoints remain well below a site.
        if(starSeed){
          const c=sky.getContext('2d'),rand=randomSource(starSeed)
          for(let i=0;i<2400;i++){
            const x=rand()*w,y=rand()*h,energy=rand()**3
            const tint=rand()<.66?'#bef6ff':'#ddd8ff'
            if(energy>.8)glow(c,x,y,4.8,tint+'36')
            c.globalAlpha=.23+.43*energy
            disk(c,x,y,.55+1.6*energy,tint)
            c.globalAlpha=1
          }
        }
        return sky
      }`}))
    // Freeze before advancing the chosen number of fixed steps. Keep the
    // real score and controls, with a transparent layer under the units.
    await page.route('**/main.js*',async route=>{
      const source=(await (await route.fetch()).text()).replaceAll('\r\n','\n')
      const body=source.replace("field.getContext('2d',{alpha:false})","field.getContext('2d')")
        .replace("if(state==='play') {\n    accumulator", "if(state==='play'&&!window.frozen) {\n    accumulator")
        +`
      window.freezeAt=ticks=>{
        window.frozen=true
        while(m.ticks<ticks&&m.winner===null)step(m)
        bg=document.createElement('canvas')
        bg.width=field.width;bg.height=field.height
        field.width=field.width
        drawMatch();hud()
        return [m.ticks,m.units.length,m.sites.length,m.players.map(p=>p.flags.length)]
      }`
      assert(body.includes('&&!window.frozen'))
      await route.fulfill({contentType:'text/javascript',body})
    })
    await page.addInitScript(count=>{
      localStorage.setItem('kv.roster7',JSON.stringify([0,1,2,3].map(i=>({seat:i,role:i<count?'ai':'empty',color:i+1,team:i+1,level:[5,4,3,6][i],temper:3,control:'mouse'}))))
      localStorage.setItem('kv.boosts','on')
      window.frozen=true
    },count)
    await page.goto('http://127.0.0.1:'+server.address().port+'/?lang=ru')
    await page.waitForSelector('#play',{timeout:8000})
    await page.addStyleTag({content:'html,body,#stage{background:transparent!important} #player,#musicCard{display:none!important}'})
    return page
  }
  for(const [count,mode,seed,ticks] of [[2,'last',19,492],[4,'domination',7,827]]){
    const page=await open(count)
    if(count===2){
      for(const [id,shader] of Object.entries(catalog)){
        const starSeed=soft&&'EFI'.includes(id)?id.charCodeAt(0)*541:0
        const {url,metrics}=await page.evaluate(async({W,H,shader,starSeed})=>{
          const P=await import('./paint.js')
          const canvas=P.sample(shader,W,H,starSeed)
          const data=canvas.getContext('2d').getImageData(0,0,W,H).data
          const hist=new Uint32Array(256),row=new Float64Array(H),col=new Float64Array(W)
          let total=0
          for(let y=0;y<H;y++)for(let x=0;x<W;x++){
            const k=(y*W+x)*4,v=Math.round(.2126*data[k]+.7152*data[k+1]+.0722*data[k+2])
            row[y]+=v/W;col[x]+=v/H;hist[v]++;total+=v
          }
          function pct(p){let n=0;return hist.findIndex(x=>(n+=x)>=p*W*H)}
          const jump=a=>Math.max(...a.slice(1).map((v,i)=>Math.abs(v-a[i])))
          const metrics={mean:+(total/W/H).toFixed(2),p05:pct(.05),p95:pct(.95),p99:pct(.99),jump:+Math.max(jump(col),jump(row)).toFixed(2)}
          return {url:canvas.toDataURL('image/webp',.94),metrics}
        },{W,H,shader,starSeed})
        console.log(id,metrics)
        statsById[id]=metrics
        if(patterns[id]){
          const current=statsById['2.0.0']
          assert(metrics.p95-metrics.p05>current.p95-current.p05 && metrics.jump<3,id)
        }
        layers[id]=url
        await out(id,url)
      }
    }
    await page.locator('#play').click()
    await page.locator('#'+mode).click()
    await page.evaluate(seed=>{const now=Date.now;Date.now=()=>seed;document.getElementById('begin').click();Date.now=now},seed)
    await page.locator('#action').click()
    await page.waitForSelector('#hud')
    const stats=await page.evaluate(ticks=>window.freezeAt(ticks),ticks)
    console.log(mode,stats)
    assert.equal(stats[0],ticks)
    assert.equal(stats[3].length,count)
    await page.waitForTimeout(450)
    if(count===4){
      const text=await page.evaluate(SHOOT_TEXT,null)
      assert(text.runs.some(run=>run.text==='0:13'))
      for(const id of Object.keys(catalog))await writeFile(root+'/screens/match-'+id+'.text.json',textToFile(text))
    }
    const frame=await page.screenshot({omitBackground:true,animations:'disabled'})
    const url=await page.evaluate(async png=>{
      const img=new Image()
      img.src=png
      await img.decode()
      const c=document.createElement('canvas')
      c.width=img.width;c.height=img.height
      const ctx=c.getContext('2d')
      ctx.drawImage(img,0,0)
      if(ctx.getImageData(0,0,1,1).data[3])throw Error('Opaque scene')
      return c.toDataURL('image/webp',.98)
    },'data:image/png;base64,'+frame.toString('base64'))
    scenes[count]=url
    await out('scene'+count,url)
    await page.close()
  }
  assert.deepEqual(errors,[])
  const page=await browser.newPage({viewport:{width:1280,height:400*Math.ceil(ids.length/2)}})
  await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:1fr 1fr}img{width:640px;height:400px}</style>')
  await page.evaluate(async({layers,scenes,W,H,ids,defaultLevel})=>{
    async function load(src){const img=new Image();img.src=src;await img.decode();return img}
    for(const [i,key] of ids.entries()){
      const c=document.createElement('canvas');c.width=W;c.height=H
      const ctx=c.getContext('2d')
      ctx.filter='brightness('+(key==='D'&&defaultLevel===54?60:key.length===1?defaultLevel:100)+'%)'
      ctx.drawImage(await load(layers[key]),0,0)
      ctx.filter='none'
      ctx.drawImage(await load(scenes[4]),0,0)
      const img=await load(c.toDataURL('image/webp',.94))
      img.id='field'+i;document.body.append(img)
    }
  },{layers,scenes,W,H,ids,defaultLevel})
  for(const [i,id] of ids.entries())await out('screens/match-'+id,await page.locator('#field'+i).getAttribute('src'))
  await page.screenshot({path:root+'/board.jpg',quality:94})
  console.log('Captured at',new Date().toISOString())
}finally{await browser.close();server.close()}
