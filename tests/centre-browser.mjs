// The owner's rule: marks are centred by their optical weight. Read the drawn
// pixels of the team numbers, the crown and the letters of the zones.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch()
const errors=[],DPR=6
try{
  for(const [width,height] of [[844,390],[1280,720]]){
    const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:DPR})
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
    await p.route('**/match.js*',async route=>{
      const source=await (await route.fetch()).text()
      await route.fulfill({contentType:'text/javascript',body:source.replace('const m={w,h,mode,limitSeconds','const m=globalThis.match={w,h,mode,limitSeconds')})
    })
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang=en')
    await p.click('#play');await p.click('#domination')
    for(const i of [2,3])await p.selectOption('#slot'+i,'ai')
    await p.click('#begin');await p.click('#action')
    // Offset of the ink from the middle of its box, in CSS pixels. Digits are
    // compared with the coloured circle as drawn, a layer can snap to pixels.
    const measure=async(boxes,ink)=>{
      const shot=(await p.screenshot()).toString('base64')
      return p.evaluate(async([shot,boxes,ink,DPR])=>{
        const image=new Image();image.src='data:image/png;base64,'+shot;await image.decode()
        const c=document.createElement('canvas');c.width=image.width;c.height=image.height
        const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0)
        return boxes.map(({x,y,r})=>{
          const size=Math.round(2*r*DPR),left=Math.round((x-r)*DPR),top=Math.round((y-r)*DPR),d=g.getImageData(left,top,size,size).data
          let n=0,sx=0,sy=0,l=1e9,rt=-1e9,t=1e9,bt=-1e9
          for(let j=0;j<size;j++)for(let i=0;i<size;i++){
            const px=left+i+.5-x*DPR,py=top+j+.5-y*DPR,k=(j*size+i)*4,[red,green,blue]=[d[k],d[k+1],d[k+2]]
            if(ink==='dark'&&Math.max(red,green,blue)>190&&Math.max(red,green,blue)-Math.min(red,green,blue)>60){l=Math.min(l,px-.5);rt=Math.max(rt,px+.5);t=Math.min(t,py-.5);bt=Math.max(bt,py+.5)}
            if(Math.hypot(px,py)>(ink==='dark'?.8*r:r)*DPR)continue
            if(ink==='dark'?red+green+blue<180:ink==='gold'?red>200&&green>170&&blue<150:Math.min(red,green,blue)>200){n++;sx+=px;sy+=py}
          }
          const [cx,cy]=ink==='dark'?[(l+rt)/2,(t+bt)/2]:[0,0]
          return {n,x:+((sx/n-cx)/DPR).toFixed(2),y:+((sy/n-cy)/DPR).toFixed(2)}
        })
      },[shot,boxes,ink,DPR])
    }
    const circles=sel=>p.locator(sel).evaluateAll(list=>list.map(el=>{const b=el.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2,r:b.width/2+1.5}}))
    const close=(list,label,limit)=>{
      console.log(width+'×'+height,label,list.map(v=>v.x+','+v.y).join(' | '))
      assert.ok(list.length && list.every(v=>v.n>40 && Math.abs(v.x)<=limit && Math.abs(v.y)<=limit),label+' '+JSON.stringify(list))
    }
    await p.waitForTimeout(300)
    close(await measure(await circles('#hud .sideNumber'),'dark'),'score',.35)
    // White zones, with every virus out of the way.
    const zones=await p.evaluate(()=>{
      for(const u of match.units){u.x=30+u.x%60;u.y=match.h-40;u.vx=u.vy=0}
      for(const q of match.players)q.flags.length=0
      const b=document.querySelector('#field').getBoundingClientRect(),s=b.width/match.w
      return match.objective.points.map(q=>({x:b.left+q.x*s,y:b.top+q.y*s,r:16*s}))
    })
    await p.waitForTimeout(250)
    close(await measure(zones,'white'),'zone letters',.6)
    await p.evaluate(()=>{match.winner=1})
    await p.waitForSelector('.statTeam.winner')
    await p.waitForTimeout(500)
    close(await measure(await circles('.statTeam .sideNumber'),'dark'),'results',.35)
    // The crown shares the middle of its row with the number.
    const [number]=await circles('.statTeam.winner .sideNumber')
    const crown=await p.locator('.statCrown svg').evaluate(el=>{const b=el.getBoundingClientRect();return b.left+b.width/2})
    close(await measure([{x:crown,y:number.y,r:12}],'gold'),'crown',.5)
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
