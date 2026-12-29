// Plan 16. A separate motion proof, never a rewrite of the released files.
// Run without arguments to check the cut list and game events, --stills to
// inspect the framing, --render for the 29.15 s section on the phone.
// [TESTED: 2026-12-29 · both 60 fps proofs, testcases/reports/2026-12-29_rehearsal.md]
import {createRequire} from 'node:module'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {serve} from '../../tools/serve.mjs'
import {STEP} from '../../web/match.js'

const fps=60,plan=readFileSync('plans/16_trailer_realtime.md','utf8')
const rows=[...plan.matchAll(/^\| (\d\d):(\d\d),(\d\d)–(\d\d):(\d\d),(\d\d) \| (\d+)–(\d+) \|/gm)]
let cursor=0
for(const row of rows){
  const [,a,b,c,d,e,f,first,end]=row.map(Number)
  assert.equal(first,cursor)
  assert.equal(Math.round(first*100/fps),a*6000+b*100+c)
  assert.equal(Math.round(end*100/fps),d*6000+e*100+f)
  assert(end>first)
  cursor=end
}
assert.equal(cursor,60*fps)
assert.equal(STEP,1/fps)
const cuts=rows.slice(1,7).map(row=>Number(row[7]))
assert.deepEqual(cuts,[257,669,1029,1286,1697,2006])
const [first,,,,,end]=cuts
const render=process.argv.includes('--render'),stills=process.argv.includes('--stills')
const lang=process.argv.includes('--en')?'en':'ru'
const output='dist/instagram/2.1.0/next',proof='.work/next-film/'+lang
mkdirSync(proof,{recursive:true})
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
let encoder
try{
  const page=await browser.newPage({viewport:{width:1080,height:1920}})
  await page.route('**/proof.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0"></body>'}))
  await page.goto('http://127.0.0.1:'+server.address().port+'/proof.html')
  await page.evaluate(async({cuts,fps,lang})=>{
    const {createMatch,step,randomSource,palette,STEP,score}=await import('/match.js')
    const {paint,backdrop,prepareTexture}=await import('/paint.js')
    const words=(await import('/text.js')).strings[lang]
    // Keep game labels verbatim. The AI card is from the approved trailer.
    const aiTitle=lang==='ru'?'7 уровней ИИ':'7 AI levels'
    const [opening,hunt,grid,zone,ai]=cuts
    const W=1080,H=1920,X=W/2,ink='#f2fbff',mint=palette[0],gold='#ffd276'
    const canvas=document.createElement('canvas')
    canvas.width=W;canvas.height=H;document.body.append(canvas)
    const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    const clear=document.createElement('canvas')
    clear.width=clear.height=2
    Math.random=randomSource(400)
    prepareTexture()
    const html=new DOMParser().parseFromString(await (await fetch('/')).text(),'text/html')
    const imgs=await Promise.all([...html.querySelectorAll('#battleArt img')].map(async el=>{
      const img=new Image()
      img.src=el.getAttribute('src')
      if(el.dataset.brightness)img.dataset.brightness=el.dataset.brightness
      await img.decode()
      return img
    }))
    function frameOf(mode,seed,count,tick){
      const team=Array.from({length:count},(_,i)=>({role:'ai',team:i+1,color:i+1,level:[7,6,5,4][i],temper:3}))
      const m=createMatch(1264,790,seed,mode,true,3,3,team,true)
      while(m.ticks<tick&&m.winner===null)step(m)
      if(m.ticks!==tick)throw Error('Missing moment in '+mode)
      const image=imgs[Math.floor(randomSource(Math.imul(seed,0x45d9f3b))()*imgs.length)]
      return {m,bg:backdrop(W,H,false,image),tick}
    }
    function title(s,y,size,color=ink,max=910,x=X,weight=900){
      c.save();c.textAlign='center';c.textBaseline='middle'
      c.font=weight+' '+size+'px "Segoe UI",sans-serif'
      const fit=Math.min(1,max/c.measureText(s).width)
      c.font=weight+' '+(fit*size)+'px "Segoe UI",sans-serif'
      c.fillStyle=color;c.shadowColor='#010914';c.shadowBlur=15
      c.fillText(s,x,y);c.restore()
    }
    const mask=c.createLinearGradient(0,0,0,H)
    for(const [p,a] of [[0,'fe'],[.2,'dc'],[.36,'00'],[.625,'00'],[.73,'db'],[1,'ff']])mask.addColorStop(p,'#030819'+a)
    function scene(src,cx,cy,scale,x=X,y=933){
      c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-cx,-cy)
      paint(c,src.m,clear);c.restore()
    }
    // Four simultaneous stills. No cuts and no competing movement in the tiles.
    function tiles(){
      c.fillStyle='#061522';c.fillRect(0,0,W,H)
      title(words.modeGuide,295,91)
      const views=[
        ['last',5,2,1710,798,571,1.38,words.last],
        ['time',11,4,1120,367,427,1.92,words.time],
        ['growth',8,2,1540,600,414,1.93,words.growthMode],
        ['survival',2,4,1170,525,165,2.38,words.survival]
      ]
      views.forEach(([mode,seed,n,tick,cx,cy,scale,label],i)=>{
        const x=i%2?783:297,y=i<2?664:1217,src=frameOf(mode,seed,n,tick)
        c.save();c.beginPath();c.roundRect(x-231,y-253,462,511,30);c.clip()
        c.drawImage(src.bg,x-270,y-405,540,960)
        scene(src,cx,cy,scale,x,y-50)
        c.fillStyle='#030e1bf0';c.fillRect(x-231,y+148,462,112)
        title(label,y+201,47,ink,404,x)
        if(mode==='time'){
          c.fillStyle='#030e1bd9';c.fillRect(x-98,y-237,196,60)
          title(String(score(src.m.players[0]))+'   /   '+score(src.m.players[2]),y-207,35,gold,180,x)
        }
        c.restore()
      })
      return c.getImageData(0,0,W,H)
    }
    const collage=tiles()
    let clock=0,source
    Object.defineProperty(performance,'now',{configurable:true,value:()=>clock})
    window.take=(frame,draw)=>{
      clock=(frame-opening)*1000/fps
      if(frame===opening)source=frameOf('ctf',6,2,548)
      else if(frame===hunt)source=frameOf('hunt',7,2,916)
      else if(frame===zone)source=frameOf('domination',7,4,699)
      else if(frame<grid||frame>=zone)step(source.m)
      if(frame>=grid&&frame<zone){
        if(draw){
          c.putImageData(collage,0,0)
          const light=c.createLinearGradient(0,0,W,0)
          const u=(frame-grid)/(zone-grid)
          light.addColorStop(0,'#1a3954');light.addColorStop(u,mint);light.addColorStop(1,'#1a3954')
          c.fillStyle=light;c.fillRect(180,1570,720,3)
        }
        return -1
      }
      const {m,bg,tick}=source
      const start=frame<hunt?opening:frame<grid?hunt:zone
      if(m.ticks!==tick+frame-start||m.winner!==null)throw Error('Game clock drift at '+frame)
      if(frame===444&&m.objective.flag.team!==1)throw Error('No turquoise carrier')
      if(frame===668&&m.objective.scores[1]!==3)throw Error('Missing third point')
      if(frame===861&&m.hunt.queen.team!==1)throw Error('First Queen missing')
      if(frame===862&&m.hunt.queen.team!==0)throw Error('No transfer')
      if(frame===1607&&m.objective.points[0].team!==3)throw Error('Zone A not captured')
      if(frame===1667&&m.objective.scores[3]!==1)throw Error('No payout')
      if(frame===1774&&!m.players[0].flags.some(f=>Math.hypot(f.x-822,f.y-395)<8))throw Error('AI did not split')
      if(!draw)return m.ticks
      c.drawImage(bg,0,0)
      if(frame<hunt)scene(source,630,437,3.55)
      else if(frame<grid)scene(source,619,387,3.30)
      else scene(source,627,430,1.93)
      c.fillStyle=mask;c.fillRect(0,0,W,H)
      if(frame<hunt){
        title(words.ctf,365,99)
        title(words.points,1390,47,mint)
        title(String(m.objective.scores[1]),1502,112)
      }else if(frame<grid){
        title(words.hunt,365,99)
        title(words.hunter,1390,47,gold)
        title(words.team+' '+m.players[m.hunt.queen.team].team,1496,74,palette[m.hunt.queen.team])
      }else if(frame<ai){
        title(words.domination,365,99)
        title(words.points,1390,47,palette[2])
        title(String(m.objective.scores[3]),1502,112)
      }else{
        title(aiTitle,365,99)
        const team=m.units.filter(u=>u.team===0)
        const x=team.reduce((v,u)=>v+u.x,0)/team.length,y=team.reduce((v,u)=>v+u.y,0)/team.length
        c.save();c.translate(X,933);c.scale(1.93,1.93);c.translate(-627,-430)
        c.lineWidth=1.5;c.strokeStyle='#6dffe4bc';c.setLineDash([5,6])
        for(const f of m.players[0].flags){
          c.beginPath();c.moveTo(x,y);c.lineTo(f.x,f.y);c.stroke()
        }
        c.restore()
        title(words.levels[0],1450,42,ink,370,260,700)
        title(words.levels[6],1450,42,mint,395,807,700)
        for(let i=0;i<7;i++){
          c.fillStyle=i<=Math.floor(7*(frame-ai)/160)?mint:'#567187'
          c.fillRect(123+i*121,1370,106,10)
        }
      }
      return m.ticks
    }
    window.capture=()=>canvas.toDataURL('image/jpeg',.955).split(',')[1]
  },{cuts,fps,lang})
  if(render){
    mkdirSync(output,{recursive:true})
    encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
      '-ss',String(98.571429+first/fps),'-i','web/music/pathogen_protocol.mp3','-map','0:v','-map','1:a','-t',String((end-first)/fps),
      '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-c:v','libx264','-preset','veryfast','-threads','6','-profile:v','high','-level:v','4.2','-b:v','8M','-minrate','8M','-maxrate','8M',
      '-bufsize','16M','-x264-params','nal-hrd=cbr:force-cfr=1:filler=1','-g','120','-c:a','aac','-b:a','192k','-ac','2','-ar','48000',
      '-af','volume=-4dB,afade=t=in:st=0:d=0.1,afade=t=out:st=28.45:d=0.7','-movflags','+faststart',output+'/motion-'+lang+'.mp4'],
      {windowsHide:true,stdio:['pipe','ignore','inherit']})
  }
  const done=encoder&&once(encoder,'exit')
  const picks=[280,433,540,653,698,857,894,995,1150,1320,1510,1679,1750,1838,1975]
  const trace=[]
  for(let f=first;f<end;f++){
    const draw=render||stills&&picks.includes(f)
    const [tick,shot]=await page.evaluate(([n,draw])=>[window.take(n,draw),draw?window.capture():null],[f,draw])
    trace.push(tick)
    if(!shot)continue
    const bytes=Buffer.from(shot,'base64')
    if(picks.includes(f))writeFileSync(proof+'/'+f+'.jpg',bytes)
    if(render&&f===1150)writeFileSync(output+'/collage-'+lang+'.jpg',bytes)
    if(render&&!encoder.stdin.write(bytes))await once(encoder.stdin,'drain')
    if(f%300===0)console.log(f)
  }
  if(encoder){encoder.stdin.end();assert.equal((await done)[0],0)}
  writeFileSync(proof+'/ticks.json',JSON.stringify(trace))
  console.log('60 s plan. 1749-frame proof. Validated pickup, third point, Queen handoff, capture, score and AI response.')
}finally{
  if(encoder?.exitCode===null)encoder.kill()
  await browser.close();server.close()
}
