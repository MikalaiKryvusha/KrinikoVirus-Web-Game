// Final match report, mounted only while the result overlay is visible.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_220.md]
import {palette,clamp} from './match.js'
import {TICKS_PER_SECOND,modeInfo} from './objectives.js'

export function openResults(m,t,modeName,personName,teamNumber,portrait){
  const $=id=>document.getElementById(id)
  const overlay=$('overlay'),panel=overlay.querySelector('.panel')
  const nav=$('resultNav'),stats=$('stats'),body=$('analysis'),tip=$('resultTip'),veil=$('colonyVeil')
  const history=m.history,teams=history.teams,players=m.players
  const samples=[...history.samples.values()].sort((a,b)=>a.tick-b.tick)
  const end=m.ticks,fps=TICKS_PER_SECOND
  const color=p=>palette[p.color-1]
  const teamColor=id=>color(players.find(p=>p.team===id))
  const tabs=['summary','graphs','events']
  const seconds=m.mode==='survival'
  const scoreName=seconds?t.bestRun:['last','growth'].includes(m.mode)?t.teamResult:t.scores
  const labels={count:t.population,score:scoreName,lost:t.losses}
  const hidden=new Set()
  let view='summary',metric='count',grouped=false,tick=end,opener
  const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
  const arrows=icon('M9 6l6 6-6 6')
  const icons=[icon('M4 5h16M4 12h16M4 19h16'),icon('M3 4v16h18M6 15l4-5 4 2 6-7'),icon('M12 6v6l4 2M12 2a10 10 0 1 0 .01 0Z')]
  const time=(at,exact=true)=>{
    const s=Math.floor(at/fps),part=Math.round(at%fps*100/fps)
    const sep=document.documentElement.lang==='ru'?',':'.'
    return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+(exact&&part?sep+String(part).padStart(2,'0'):'')
  }
  const button=(key,value,label)=>'<button type="button" data-'+key+'="'+value+'">'+label+'</button>'
  const select=el=>el.focus({preventScroll:true})
  const observer=new ResizeObserver(()=>{if(view==='graphs'&&body.firstChild)plot()})

  overlay.classList.add('finished')
  nav.hidden=false
  nav.innerHTML='<div class="matchCaption">'+modeName+'　·　<bdi dir="ltr">'+time(end,false)+'</bdi></div>'+
    '<button id="resultInfo" aria-controls="resultTip" aria-expanded="false">'+icon('M12 11v6M12 7v.5M12 2a10 10 0 1 0 .01 0Z')+'</button>'+
    '<div role="tablist">'+tabs.map((key,i)=>'<button role="tab" id="tab-'+key+'" aria-controls="'+(i?'analysis':'stats')+'">'+icons[i]+t[key]+'</button>').join('')+'</div>'
  const info=$('resultInfo'),buttons=[...nav.querySelectorAll('[role=tab]')]
  info.setAttribute('aria-label',t.help)
  for(const name of stats.querySelectorAll('.statTeam .statName')){
    const id=name.dataset.colony
    name.innerHTML=button('person',id,personName(players[id])+arrows)
  }
  function hideTip(){
    tip.hidden=true
    info.setAttribute('aria-expanded','false')
  }
  function explain(){
    if(!tip.hidden)return hideTip()
    const help=view==='summary'?[t.summaryHelp,modeInfo(t,m.mode,m.objective?.target)]:view==='events'?[t.eventHelp]:
      [t.graphHelp,metric==='lost'?t.lossHelp:metric==='score'?modeInfo(t,m.mode,m.objective?.target):'']
    tip.innerHTML=help.filter(Boolean).map(text=>'<p>'+text+'</p>').join('')
    tip.hidden=false
    tip.scrollTop=0
    info.setAttribute('aria-expanded','true')
  }
  const outside=e=>{if(!tip.contains(e.target)&&!info.contains(e.target))hideTip()}
  document.addEventListener('pointerdown',outside)
  function showTab(next,focus=true){
    hideTip()
    observer.disconnect()
    view=next
    panel.dataset.tab=view
    stats.hidden=view!=='summary'
    body.hidden=!stats.hidden
    body.replaceChildren()
    const selected=buttons[tabs.indexOf(view)]
    for(const tab of buttons){
      tab.tabIndex=tab===selected?0:-1
      tab.setAttribute('aria-selected',tab===selected)
    }
    body.setAttribute('role','tabpanel')
    body.setAttribute('aria-labelledby',selected.id)
    if(view==='graphs')chart()
    if(view==='events'){
      body.innerHTML=history.events.map(e=>{
        const badge=e.team===-1?'':'<span class="sideNumber" style="--unit:'+teamColor(e.team)+'">'+teamNumber(e.team)+'</span>'
        const text=e.kind==='newHunter'?personName(players[e.what])+' · '+t.hunter:
          e.team===-1?t.tied:t.team+' '+e.team+' '+t[e.kind]+(e.what?' '+e.what:'')
        return button('event',e.tick,'<bdi dir="ltr">'+time(e.tick)+'</bdi>'+badge+text+arrows)
      }).join('')
      body.scrollTop=0
    }
    if(focus)select(selected)
  }
  function details(id,source){
    const player=players[id],peak=history.peaks[id]
    const rows=[[t.startCount,history.initial[id]],[t.endCount,player.count],[t.born,player.born],
      [t.losses,history.initial[id]+player.born-player.count],[t.kills,player.kills],
      [t.peak,peak.count[id]+' <small dir="ltr">· '+time(peak.tick)+'</small>']]
    opener=source
    veil.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="colonyTitle">'+
      '<h2 id="colonyTitle"><span style="color:'+color(player)+'">'+personName(player)+'</span> · '+t.team+' '+player.team+'</h2>'+
      '<button id="closeColony">'+icon('M6 6l12 12M6 18 18 6')+'</button><dl>'+
      rows.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+
      '</dl><button class="primary" data-peak="'+peak.tick+'">'+icons[1]+t.timeline+' · <bdi dir="ltr">'+time(peak.tick)+'</bdi></button></section>'
    panel.inert=true
    veil.hidden=false
    $('closeColony').setAttribute('aria-label',t.close)
    select($('closeColony'))
  }
  function closeDetails(){
    veil.hidden=true
    panel.inert=false
    veil.replaceChildren()
    select(opener)
  }
  function values(at){
    const v=at[metric]
    if(metric==='score')return seconds?v.map(n=>n/fps):v
    if(!grouped)return v
    return teams.map(team=>v.reduce((sum,n,i)=>sum+(players[i].team===team?n:0),0))
  }

  // Keep the cursor between metrics. Paths are redrawn on resize and when
  // selecting a series. Dragging only moves the marks and the readout.
  let read,seek
  function chart(){
    body.innerHTML='<div class="metrics">'+Object.keys(labels).map(key=>button('metric',key,labels[key])).join('')+
      (metric==='score'?'':button('group','',grouped?t.colonies:t.teams))+'</div>'+
      '<div id="plot" role="slider" dir="ltr" tabindex="0" aria-valuemin="0" aria-valuemax="'+end+'"></div><div id="legend"></div>'
    for(const el of body.querySelectorAll('[data-metric]'))el.setAttribute('aria-pressed',el.dataset.metric===metric)
    const graph=$('plot')
    graph.setAttribute('aria-label',labels[metric])
    graph.onpointerdown=e=>{
      graph.setPointerCapture(e.pointerId)
      seek(e)
    }
    graph.onpointermove=e=>{if(e.pointerType==='mouse'||graph.hasPointerCapture(e.pointerId))seek(e)}
    plot()
    observer.observe(graph)
  }
  function plot(){
    const graph=$('plot'),legend=$('legend')
    const width=graph.clientWidth,height=graph.clientHeight
    const byTeam=metric==='score'||grouped
    const colors=byTeam?teams.map(teamColor):players.map(color)
    const data=samples.map(values)
    let max=1
    for(const row of data)for(const value of row)max=Math.max(max,value)
    const unit=max>200?100:max>10?10:2
    const ceiling=Math.ceil(max/unit)*unit
    const left=10+String(ceiling).length*7,right=width-24,top=21,bottom=height-17
    const x=at=>left+(right-left)*at/Math.max(1,end)
    const y=n=>bottom-(bottom-top)*n/ceiling
    let paths=''
    for(const v of [0,ceiling/2,ceiling]){
      paths+='<path d="M'+left+' '+y(v)+'H'+right+'" stroke="#bce8ff36" stroke-dasharray="3 4"/><text x="'+(left-6)+'" y="'+(y(v)+4)+'" text-anchor="end">'+v+'</text>'
    }
    const interval=[1,2,5,10,15,30,60,120,180,300,600].find(s=>s*fps*4>=end)??Math.ceil(end/fps/4)
    for(let at=0;at<end*.9;at+=interval*fps){
      paths+='<text x="'+x(at)+'" y="'+(height-2)+'" text-anchor="middle">'+time(at)+'</text>'
    }
    paths+='<text x="'+right+'" y="'+(height-2)+'" text-anchor="middle">'+time(end,end<fps)+'</text>'
    colors.forEach((color,i)=>{
      const points=data.map((row,j)=>x(samples[j].tick).toFixed(2)+','+y(row[i]).toFixed(2)).join(' ')
      paths+='<polyline points="'+points+'" stroke="'+color+'" stroke-width="2.4" stroke-linejoin="round" fill="none" '+(!byTeam&&i%2?'stroke-dasharray="6 4"':'')+'/>'
    })
    graph.innerHTML='<svg aria-hidden="true" viewBox="0 0 '+width+' '+height+'">'+paths+'<g/></svg><output></output>'
    const selected=legend.contains(document.activeElement)?document.activeElement.dataset.line:null
    legend.innerHTML=colors.map((c,i)=>button('line',i,'<span style="--unit:'+c+'" class="'+(!byTeam&&i%2?'dash':'')+'"></span>'+
      '<bdi>'+(byTeam?t.team+' '+teams[i]:personName(players[i]))+'</bdi> <strong></strong>')).join('')
    const lines=[...graph.querySelectorAll('polyline')]
    const names=[...legend.children],label=graph.querySelector('output')
    read=()=>{
      const v=values(history.samples.get(tick)),X=x(tick)
      let marks='<path d="M'+X+' '+top+'V'+bottom+'" stroke="#effcffab"/>'
      const spoken=[]
      names.forEach((el,i)=>{
        const enabled=!hidden.has(i)
        lines[i].style.display=enabled?'':'none'
        el.setAttribute('aria-pressed',enabled)
        el.lastChild.textContent=seconds&&metric==='score'?v[i].toFixed(2)+t.seconds:v[i]
        if(enabled){
          spoken.push(el.textContent)
          marks+='<circle cx="'+X+'" cy="'+y(v[i])+'" r="4" fill="'+colors[i]+'" stroke="#052134" stroke-width="1.5"/>'
        }
      })
      graph.querySelector('g').innerHTML=marks
      label.textContent=time(tick)
      const half=label.offsetWidth/2
      label.style.left=clamp(X,half,width-half)+'px'
      graph.setAttribute('aria-valuenow',tick)
      graph.setAttribute('aria-valuetext',label.textContent+' '+spoken.join(', '))
    }
    seek=e=>{
      const r=graph.getBoundingClientRect()
      const pos=width*(portrait.matches?(e.clientY-r.top)/r.height:(e.clientX-r.left)/r.width)
      const raw=clamp((pos-left)/(right-left),0,1)*end
      const whole=Math.min(Math.round(raw/fps),Math.floor(end/fps))*fps
      tick=end-raw<Math.abs(raw-whole)?end:whole
      read()
    }
    read()
    if(selected!==null)select(names[selected])
  }

  function move(direction){
    if(direction>0)tick=Math.min(end,(Math.floor(tick/fps)+1)*fps)
    else tick=Math.max(0,(Math.ceil(tick/fps)-1)*fps)
    read()
  }
  function onKey(e){
    if(e.target.matches('[role=tab]')){
      const i=buttons.indexOf(e.target),forward=document.documentElement.dir==='rtl'?-1:1
      const next={ArrowRight:i+forward,ArrowLeft:i-forward,Home:0,End:tabs.length-1}
      if(!Object.hasOwn(next,e.key))return
      e.preventDefault()
      showTab(tabs[(next[e.key]+tabs.length)%tabs.length])
    }else if(e.target.id==='plot'){
      const step={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1,Home:0,End:0}
      if(!Object.hasOwn(step,e.key))return
      e.preventDefault()
      if(step[e.key])move(step[e.key])
      else {tick=e.key==='Home'?0:end;read()}
    }
  }
  function click(e){
    if(e.target===veil)return closeDetails()
    const el=e.target.closest('button')
    if(!el)return
    if(el===info)return explain()
    hideTip()
    const data=el.dataset
    if(el.id==='closeColony')closeDetails()
    else if(buttons.includes(el))showTab(tabs[buttons.indexOf(el)])
    else if('person' in data)details(Number(data.person),el)
    else if('peak' in data||'event' in data){
      if('peak' in data){closeDetails();grouped=false}
      tick=Number(data.peak??data.event)
      metric='peak' in data?'count':'score'
      hidden.clear()
      showTab('graphs',false)
      select($('plot'))
    }else if('metric' in data||'group' in data){
      if('group' in data)grouped=!grouped
      else metric=data.metric
      hidden.clear()
      showTab('graphs',false)
      select(body.querySelector(data.metric?'[data-metric="'+metric+'"]':'[data-group]'))
    }else if('line' in data){
      const index=Number(data.line)
      if(!hidden.delete(index)){
        if(hidden.size+1<el.parentElement.childElementCount)hidden.add(index)
        else hidden.clear()
      }
      read()
    }
  }
  overlay.addEventListener('keydown',onKey)
  overlay.addEventListener('click',click)
  showTab('summary',false)
  return {
    move,
    back(){
      if(!tip.hidden){hideTip();return true}
      if(!veil.hidden){closeDetails();return true}
      if(view!=='summary'){showTab('summary');return true}
      return false
    },
    destroy(){
      observer.disconnect()
      document.removeEventListener('pointerdown',outside)
      overlay.removeEventListener('keydown',onKey)
      overlay.removeEventListener('click',click)
      overlay.classList.remove('finished')
      delete panel.dataset.tab
      panel.inert=false
      for(const el of [veil,nav,tip,body]){el.hidden=true;el.replaceChildren()}
      stats.replaceChildren()
    }
  }
}
