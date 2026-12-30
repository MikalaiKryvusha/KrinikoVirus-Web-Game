// Settings benchmark. Only a confirmed summary may leave this module.
// The match, timing buffers and CSV are private to the open screen.
// [TESTED: 2026-12-30 · Chromium, WebKit and offline, testcases/reports/2026-12-30_310.md]
import {createMatch,step,STEP,clamp,flag,activateBoost} from './match.js'
import {backdrop,loudMoment,LOUD_MOMENTS} from './paint.js'
import {prepareBlasts,blastContext} from './blast.js'
import {swarmBatch} from './swarm.js'
import {portrait} from './controls.js'
import {gameBuild} from './version.js'

const REPORT_URL='https://krinik-o-virus-reports.alivebatch128.chatgpt.site/submit'
const FIRST_REPORT_URL=REPORT_URL
const RUN_MS=18000,SAMPLE_SEED=25
const precise=n=>Math.round(n*100)/100
const contestants=Array.from({length:4},(_,i)=>({seat:i,team:i+1,role:'manual',color:i+1,level:5,temper:4}))
// Thirteen simulation seconds in the first 6.5 seconds of the sample.
// Both blasts and the return to the flag then run at normal speed.
// The renderer interpolates from the previous tick. Tick 1 is drawn at zero.
const GROW_SECONDS=13,PUSH_TICK=1+GROW_SECONDS/STEP,BOMB_TICK=PUSH_TICK+9/STEP
export function pressureMatch(w,h){
  const m=createMatch(w,h,SAMPLE_SEED,'last',false,3,3,contestants,true)
  const centre={x:w*.46,y:h*.51}
  m.nextSite=m.boosts.next=Infinity
  for(const u of m.units)if(u.team===0){
    u.x+=centre.x-w*.19
    u.y+=centre.y-h*.76
  }
  flag(m,0,centre)
  for(let id=1;id<m.players.length;id++){
    const u=m.units.find(u=>u.team===id)
    flag(m,id,{x:u.x,y:u.y})
  }
  for(const kind of ['fertility','budding','rush','reserve'])activateBoost(m,{kind,...centre},0)
  m.sites=[{...centre,life:GROW_SECONDS}]
  for(let i=0;i<6;i++)m.sites.push({x:centre.x+110*Math.cos(i*Math.PI/3),
    y:centre.y+110*Math.sin(i*Math.PI/3),life:GROW_SECONDS})
  return m
}

export function advancePressure(m){
  step(m)
  if(m.ticks===PUSH_TICK||m.ticks===BOMB_TICK){
    const kind=m.ticks===PUSH_TICK?'wave':'biobomb'
    const {x,y}=m.players[0].flags[0]
    activateBoost(m,{kind,x,y},1)
    // This scripted pickup occurs after the engine's normal end-of-tick
    // compaction. Only the blast artwork keeps the victims for the next draw.
    if(kind==='biobomb')m.units=m.units.filter(u=>u.alive)
  }
}

// Indexes in each captured row and the writing order of the local export.
const TIME=0,GAP=1,FPS=2,SIM=3,DRAW=4,UNITS=6,EFFECT=7
export function frameSummary(rows){
  const sorted=rows.map(r=>r[GAP]).sort((a,b)=>a-b)
  const rank=p=>sorted[Math.ceil(p*sorted.length)-1]??0
  const peak=key=>rows.reduce((n,r)=>Math.max(n,r[key]),0)
  const over=ms=>sorted.filter(v=>v>ms).length
  const frames=rows.length
  return {frames,fps:frames?precise(frames*1000/sorted.reduce((a,b)=>a+b,0)):0,
    p50:rank(.5),p95:rank(.95),p99:rank(.99),max:rank(1),
    over33:over(33),over50:over(50),over100:over(100),sim:peak(SIM),draw:peak(DRAW),units:peak(UNITS)}
}

// Classify rather than upload a user agent. The renderer is optional. Only
// use an existing context and never read GPU properties during the sample.
function hardware(){
  const ua=navigator.userAgent
  const agent=[['Edge','Edg(?:A|iOS)?'],['Opera','OPR'],['Samsung','SamsungBrowser'],['Firefox','Firefox|FxiOS'],
    ['Chrome','Chrome|CriOS'],['Safari','Version']].map(([name,re])=>{
    const n=ua.match(new RegExp('(?:'+re+')/(\\d{1,4})'))
    return n?name+' '+n[1]:null
  }).find(Boolean)
  const os=/Android/.test(ua)?'Android':/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)?'iOS':
    /Windows/.test(ua)?'Windows':/Macintosh/.test(ua)?'macOS':/CrOS/.test(ua)?'ChromeOS':/Linux/.test(ua)?'Linux':'Other'
  let gpu='-'
  try{
    const gl=swarmBatch()?.canvas.getContext('webgl2')
    const ext=gl?.getExtension('WEBGL_debug_renderer_info')
    const name=gl?.getParameter(ext?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
    if(name)gpu=name.replace(/[^a-zA-Z0-9 ().,_+:-]/g,' ').slice(0,120)
  }catch{ /* Renderer information can be withheld. */ }
  return {browser:agent??'Other',os,gpu,threads:clamp(navigator.hardwareConcurrency||0,0,1024)}
}

function saveFrames(run){
  const header='frame,elapsed_ms,frame_ms,fps,simulation_ms,draw_ms,ticks,viruses,effect_0_calm_1_bomb_2_push'
  const text=[header,...run.rows.map((r,i)=>[i+1,...r].join(','))].join('\r\n')+'\r\n'
  downloadBenchmark(text,'text/csv','frames.csv')
}

function downloadBenchmark(text,type,name){
  const url=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}))
  const link=document.createElement('a')
  link.download='Krinik-O-Virus-'+gameBuild.version+'-'+gameBuild.number+'-'+name
  link.href=url;document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}

// A point belongs to the frame that started the interval. The last row
// waits for the next real paint deadline before the run can be closed.
function recordFrame(run,now,draw){
  const {m,rows}=run
  run.start??=now
  const elapsed=now-run.start
  if(run.pending){
    const gap=precise(now-run.previous)
    if(gap<=0)return
    if(gap>5000)return 'timeout'
    run.pending[GAP]=gap;run.pending[FPS]=precise(1000/gap)
    rows.push(run.pending)
    run.pending=null
  }
  if(elapsed>=RUN_MS)return 'none'
  const before=performance.now(),tick=m.ticks
  const position=(elapsed+Math.min(elapsed,GROW_SECONDS*500))/(STEP*1000)
  while(m.ticks<=Math.floor(position)){
    if(m.winner!==null)return 'incomplete'
    advancePressure(m)
  }
  const mid=performance.now()
  draw(position%1,m,run.bg)
  const end=performance.now(),kind=m.boosts.blasts.at(-1)?.kind
  run.previous=now
  run.pending=[precise(elapsed),0,0,precise(mid-before),precise(end-mid),m.ticks-tick,m.units.length,
    kind==='biobomb'?1:kind==='wave'?2:0]
}

export function createBenchmark({get,words,field,fieldSize,rate,draw,leave,menu,restore,focus}){
  const root=get('benchmark'),plot=get('benchPlot'),meter=get('benchProgress')
  let state='closed',run=null,index=0,metric=GAP
  const phases=()=>[words().benchBattle,words().biobomb,words().wave]
  const fmt=v=>v.toLocaleString(document.documentElement.lang,{maximumFractionDigits:2})
  const message=text=>{get('benchMessage').hidden=!text;get('benchMessage').textContent=text||''}
  const select=id=>{
    const el=get(id)
    focus(el)
    if(!el.classList.contains('pad'))el.focus({preventScroll:true})
  }
  function display(next){
    state=next
    const live=state==='live',intro=state==='intro',result=state==='result',preview=state==='preview'
    get('stage').classList.toggle('measuring',live)
    for(const [id,visible] of Object.entries({Intro:intro,Live:live,Result:result,Preview:preview,Actions:!live,
      Start:intro||result,CSV:result&&!!run.rows.length,Review:result,Save:false,Send:preview&&run.online})){
      get('bench'+id).hidden=!visible
    }
    message('')
    get('benchStart').textContent=intro?words().confirm:words().benchRetry
    get('benchBack').textContent=preview?words().benchReturn:words().menu
    get('benchRate').textContent=intro||live?'':fmt(run.packet.stats[0].fps)+' FPS · '+run.size.join('×')
    select(live?'benchStop':preview?'benchBack':'benchStart')
  }
  function open(){
    run=null
    display('intro')
  }
  function close(){
    const active=state==='live'
    state='closed';run=null
    get('stage').classList.remove('measuring')
    get('benchPayload').replaceChildren()
    if(active)restore()
  }
  function stop(){
    close();open()
  }
  function back(){
    if(state==='live')stop()
    else if(state==='preview')results()
    else leave()
  }
  function start(){
    const [w,h]=fieldSize(),size=[field.width,field.height]
    const m=pressureMatch(w,h)
    const image=Array.from(get('battleArt').children).find(el=>el.complete&&el.naturalWidth)
    const lens=prepareBlasts()?blastContext():null,batch=swarmBatch()
    run={m,size,rows:[],warm:0,bg:backdrop(...size,false,image),
      lens,batch,device:hardware(),renderer:matchMedia('(prefers-reduced-motion: reduce)').matches?'Reduced':lens?'WebGL 2':'Canvas 2D'}
    display('live')
    meter.max=RUN_MS/1000
    meter.value=0
    get('benchElapsed').textContent='0 '+words().seconds
  }
  function finish(error){
    const stats=[frameSummary(run.rows),...phases().map((_,i)=>frameSummary(run.rows.filter(r=>r[EFFECT]===i)))]
    if(error==='none'&&stats.some(s=>!s.frames))error='incomplete'
    run.online=location.protocol!=='file:'&&!!globalThis.crypto?.randomUUID
    run.packet={schema:1,id:run.online?crypto.randomUUID():'-',version:gameBuild.version,build:gameBuild.number,
      screen:run.size,...run.device,renderer:run.renderer,target:rate.target,error,stats}
    run.m=null;run.bg=null;run.lens=null;run.batch=null
    index=run.rows.findIndex(r=>r[GAP]===stats[0].max)
    metric=GAP
    restore()
    results()
  }
  function frame(now){
    if(run.size[0]!==field.width||run.size[1]!==field.height){
      stop();message(words().benchAbort);return
    }
    try{
      if(run.lens?.isContextLost()||run.batch?.lost())return finish('context-lost')
      if(run.warm<LOUD_MOMENTS){
        draw(1,loudMoment(run.m,run.warm++),run.bg)
        draw(1,run.m,run.bg)
        return
      }
      // The first cadence window can still be open when Start is tapped.
      if(rate.choice===null&&rate.detected===null)return
      const done=recordFrame(run,now,draw)
      if(done)return finish(done)
      const elapsed=(now-run.start)/1000,second=Math.floor(elapsed)
      meter.value=elapsed
      if(second!==run.second){
        run.second=second
        get('benchElapsed').textContent=second+' '+words().seconds
      }
    }catch{finish('render')}
  }
  function results(){
    display('result')
    const stats=run.packet.stats[0],ms=words().benchMs
    const labels=['P99 '+fmt(stats.p99)+' '+ms,words().benchMax+' '+fmt(stats.max)+' '+ms,
      '>33 '+ms+' · '+stats.over33,'>50 '+ms+' · '+stats.over50,'>100 '+ms+' · '+stats.over100]
    get('benchCounts').replaceChildren(...labels.map(label=>{
      const el=document.createElement('b');el.textContent=label;return el
    }))
    if(run.packet.error!=='none')message(words().benchError+' · '+run.packet.error)
    plot.hidden=!run.rows.length
    get('benchTime').parentElement.hidden=plot.hidden
    if(plot.hidden)get('benchTime').textContent=''
    chart()
  }
  function chart(){
    if(state!=='result'||!run.rows.length)return
    const {rows}=run,w=plot.clientWidth,h=plot.clientHeight,d=Math.min(devicePixelRatio||1,2)
    if(!w||!h)return
    const c=plot.getContext('2d')
    plot.width=Math.round(w*d);plot.height=Math.round(h*d)
    c.scale(d,d)
    const duration=Math.max(1,rows.at(-1)[TIME])
    const x=r=>34+(w-41)*r[TIME]/duration
    const peak=rows.reduce((v,r)=>Math.max(v,r[metric]),1)
    const top=Math.max(metric===FPS?60:34,Math.ceil(peak))
    const y=n=>9+(h-26)*(1-n/top)
    c.direction='ltr';c.font='12px system-ui'
    // Label repeated effects by colour without doing work during the run.
    for(let i=0;i<rows.length;){
      const start=i,phase=rows[i][EFFECT]
      while(i<rows.length&&rows[i][EFFECT]===phase)i++
      if(!phase)continue
      c.fillStyle=phase===1?'#ffb74b1c':'#67b5ff20'
      c.fillRect(x(rows[start]),5,x(rows[Math.min(i,rows.length-1)])-x(rows[start]),h-20)
    }
    c.fillStyle='#b8cfdf'
    for(const n of [0,Math.round(top/2),top]){
      c.fillText(n,1,y(n)+4)
      c.fillStyle='#29465b';c.fillRect(34,y(n),w-41,1);c.fillStyle='#b8cfdf'
    }
    for(let i=0;i<4;i++){
      const at=duration/3000*i
      c.textAlign=i===3?'right':i===0?'left':'center'
      c.fillText(fmt(precise(at))+' '+words().seconds,34+(w-41)*i/3,h-2)
    }
    c.lineWidth=1.65;c.strokeStyle=metric===GAP?'#62f2d5':'#83caff';c.beginPath()
    for(const r of rows)c.lineTo(x(r),y(r[metric]))
    c.stroke()
    c.fillStyle='#ff7595'
    for(const r of rows)if(r[GAP]>33)c.fillRect(x(r)-2,y(r[metric])-2,4,4)
    const row=rows[index]
    c.fillStyle='#fff9';c.fillRect(x(row),5,1,h-20)
    c.fillStyle='#fff';c.beginPath();c.arc(x(row),y(row[metric]),3.4,0,2*Math.PI);c.fill()
    const text=phases()[row[EFFECT]]+' · '+fmt(row[TIME]/1000)+' '+words().seconds+' · '+fmt(row[GAP])+' '+words().benchMs+' · '+fmt(row[FPS])+' FPS'
    get('benchTime').textContent=text
    plot.setAttribute('aria-valuenow',index+1)
    plot.setAttribute('aria-valuemax',rows.length)
    plot.setAttribute('aria-valuetext',text)
    get('benchMillis').setAttribute('aria-pressed',metric===GAP)
    get('benchFPS').setAttribute('aria-pressed',metric===FPS)
  }
  function move(delta){
    index=clamp(index+delta,0,run.rows.length-1)
    chart()
  }
  function point(e){
    const box=plot.getBoundingClientRect()
    const at=portrait.matches?(e.clientY-box.top)/box.height:(e.clientX-box.left)/box.width
    const ms=(at*plot.clientWidth-34)/(plot.clientWidth-41)*run.rows.at(-1)[TIME]
    let best=0
    run.rows.forEach((r,i)=>{if(Math.abs(r[TIME]-ms)<Math.abs(run.rows[best][TIME]-ms))best=i})
    index=best;chart()
  }
  function preview(){
    display('preview')
    const {stats,...meta}=run.packet
    const data=get('benchPayload')
    const t=words(),ms=t.benchMs
    const block=(name,detail)=>{
      const part=document.createElement('div'),label=document.createElement('strong')
      label.textContent=name;part.append(label,document.createTextNode(detail))
      return part
    }
    data.replaceChildren(
      block('Krinik-O-Virus '+meta.version+' ('+meta.build+')',[meta.screen.join('×'),meta.target+' FPS',meta.os,meta.browser,meta.renderer].join(' · ')),
      block('GPU · CPU',meta.gpu+' · '+(meta.threads||'—')+' × CPU'),
      ...stats.map((s,i)=>block(i?phases()[i-1]:t.benchmark,
        s.fps+' FPS · '+s.frames+' '+t.benchFrames+' · '+t.population+' '+s.units+'\n'+
        'P50 '+s.p50+' · P95 '+s.p95+' · P99 '+s.p99+' · '+t.benchMax+' '+s.max+' '+ms+'\n'+
        '>33 / 50 / 100 '+ms+' — '+[s.over33,s.over50,s.over100].join(' / ')+' · '+t.benchCPU+' '+s.sim+' / '+s.draw+' '+ms)),
      block('ID · v'+meta.schema,meta.id+(meta.error==='none'?'':' · '+meta.error)))
    data.scrollTop=0
    deliveryState()
  }
  function deliveryState(){
    get('benchSend').disabled=!!(run.sending||run.sent)
    get('benchSave').hidden=!run.failed||run.sent||run.sending
    get('benchSave').textContent=words().benchReport+' · JSON'
    message(!run.online?words().benchOffline:run.sent?words().benchSent+' · '+run.packet.id.slice(0,8):
      run.sending?words().benchSending:run.failed?words().benchFail:'')
  }
  async function send(){
    if(state!=='preview'||!run.online||run.sending||run.sent)return
    const current=run,body=JSON.stringify(run.packet)
    current.sending=true;deliveryState()
    try{
      // A lost response can follow a committed write. Retry once with the
      // same receipt, only while this confirmed preview is still open.
      for(const [index,url] of [FIRST_REPORT_URL,REPORT_URL].entries()){
        if(index)await new Promise(resolve=>setTimeout(resolve,800))
        if(run!==current||state!=='preview')break
        const controller=new AbortController()
        const timer=setTimeout(()=>controller.abort(),12000)
        try{
          const r=await fetch(url,{method:'POST',credentials:'omit',referrerPolicy:url===REPORT_URL?'no-referrer':'origin',redirect:'error',
            headers:{'Content-Type':'application/json'},body,signal:controller.signal})
          if(r.status===202&&(await r.json()).receipt===current.packet.id){
            current.sent=true
            break
          }
          if(r.status>=400&&r.status<500&&r.status!==408&&r.status!==404&&r.status!==405)break
        }catch{ /* Network failure or incomplete response. */ }
        finally{clearTimeout(timer)}
      }
      current.failed=!current.sent
    }
    finally{
      current.sending=false
      if(run===current&&state==='preview')deliveryState()
    }
  }
  plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);point(e)}
  plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))point(e)}
  plot.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    move(e.key==='Home'?-Infinity:e.key==='End'?Infinity:e.key==='ArrowRight'?1:-1)
  }
  new ResizeObserver(chart).observe(plot)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&state==='live'){stop();message(words().benchAbort)}
  })
  field.addEventListener('contextlost',()=>{if(state==='live')finish('context-lost')})
  get('benchStart').onclick=start
  get('benchStop').onclick=stop
  get('benchBack').onclick=()=>state==='preview'?back():menu()
  get('benchMillis').onclick=()=>{metric=GAP;chart()}
  get('benchFPS').onclick=()=>{metric=FPS;chart()}
  get('benchCSV').onclick=()=>saveFrames(run)
  get('benchSave').onclick=()=>{
    if(state==='preview'&&run.failed&&!run.sent&&!run.sending)
      downloadBenchmark(JSON.stringify(run.packet),'application/json','report.json')
  }
  get('benchReview').onclick=preview
  get('benchSend').onclick=send
  const controls=()=>[...root.querySelectorAll('button,[role=slider]')].filter(el=>el.offsetWidth&&!el.disabled).map(el=>el.id)
  return {open,close,frame,back,move,controls,running:()=>state==='live'}
}
