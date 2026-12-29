// Standalone design review. No event handler or fixture reaches the game.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_results_design.md]
const $=q=>document.querySelector(q)
const stage=$('#stage'),topBar=$('#top'),panel=$('#panel'),veil=$('#veil'),tip=$('#bubble')
const query=new URLSearchParams(location.search)
let lang=query.get('lang')==='en'?'en':'ru',variant=['A','B','C'].includes(query.get('v'))?query.get('v'):'A'
let view=query.get('view')||'summary',metric='count',together=false,tick=45*match.fps,hidden=new Set()
const words={
  ru:{review:'Макеты',names:['Сводка','Вкладки','Рядом'],current:'Сейчас',sheet:'Лист KUIPS',summary:'Итоги',chart:'Графики',events:'События',timeline:'Ход партии',count:'Численность',lost:'Потери',score:'Очки команд',teams:'Команды',colonies:'Колонии',back:'Назад',peak:'На пике',first:'В начале',end:'В конце',close:'Закрыть',details:'Подробнее',explain:'Пояснение',preview:'Макет',capture:'захватила точку',neutral:'потеряла точку',lead:'вышла вперёд',won:'победила',show:'Показать',hide:'Скрыть',
    help:{total:'Число живых вирусов к концу партии.',kills:'Сколько вирусов соперника уничтожила колония.',points:'В «Доминировании» каждая захваченная точка приносит команде одно очко в секунду. Побеждает команда, которая первой набрала 100 очков.',count:'Число живых вирусов в выбранный момент. Проведите пальцем по графику. Нажмите на имя под графиком, чтобы скрыть линию или вернуть её.',lost:'Все потери с начала партии, включая гибель от голода. К начальной численности прибавляем число родившихся вирусов и вычитаем число живых.',score:'У союзников общий счёт. Пока на точке идёт бой, она не приносит очков. Без обеих точек команда теряет одно очко за пять секунд.',events:'Выберите событие, чтобы увидеть счёт в этот момент. Время указано от начала партии.'}},
  en:{review:'Designs',names:['Summary','Tabs','Side by side'],current:'Current',sheet:'KUIPS sheet',summary:'Summary',chart:'Graphs',events:'Events',timeline:'Match timeline',count:'Population',lost:'Losses',score:'Team score',teams:'Teams',colonies:'Colonies',back:'Back',peak:'Peak',first:'Start',end:'End',close:'Close',details:'Details',explain:'Help',preview:'Preview',capture:'captured',neutral:'lost',lead:'took the lead',won:'won',show:'Show',hide:'Hide',
    help:{total:'Viruses alive at the end of the match.',kills:'Enemy viruses killed by this colony.',points:'In Domination, each zone earns its team one point per second. The first team to reach 100 points wins.',count:'Viruses alive at the selected time. Drag across the graph. Tap a name below it to hide or restore a line.',lost:'All losses since the start, including starvation. Add births to the starting population and subtract the surviving viruses.',score:'Allies share a score. A contested zone earns no points. With neither zone, a team loses one point every five seconds.',events:'Select an event to see the score at that point in the match. Times are measured from the start.'}}
}
const tx=()=>({...labels[lang],...words[lang]})
const final=match.series.at(-1),end=final.tick
const teams=[1,2],colonies=[0,1,2,3],col=match.colors
const color=t=>col[match.teams.indexOf(t)]
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+({
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7v.5"/>',
  arrow:'<path d="m9 6 6 6-6 6"/>',back:'<path d="m15 6-6 6 6 6"/>',
  close:'<path d="M6 6l12 12M6 18 18 6"/>',
  data:'<path d="M3 4v16h18M6 15l4-5 4 2 6-7"/>',
  events:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',summary:'<path d="M4 6h16M4 12h16M4 18h16"/>'
})[name]+'</svg>'
const crown='<svg class="crown" aria-hidden="true" viewBox="0 0 24 24"><path d="M1 6 7 11 12 3 17 11 23 6 19 20 5 20Z"/></svg>'
const btn=(action,body,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+action+'" '+attrs+'>'+body+'</button>'
const active=(value)=>'aria-pressed="'+value+'"'
const badge=t=>'<i class="badge" style="--unit:'+color(t)+'">'+t+'</i>'
const time=t=>Math.floor(t/3600)+':'+String(Math.floor(t/60)%60).padStart(2,'0')
const precise=t=>time(t)+(t%60?(lang==='ru'?',':'.')+String(Math.round(t%60*100/60)).padStart(2,'0'):'')
const person=i=>tx().cpu+' '+(i+1)
const isChart=()=>variant==='C'||view==='chart'
function board(){
  const s=tx()
  const head='<div class="grid head"><span>'+s.player+'</span><span>'+s.total+'</span><span class="hideSmall">'+s.kills+'</span><span>'+s.points+'</span></div>'
  return '<div class="board">'+head+teams.map(t=>{
    const won=match.winner===t
    const list=colonies.filter(i=>match.teams[i]===t)
    return '<div class="grid team '+(won?'won':'')+'">'+(won?crown:'')+badge(t)+
      '<b class="value">'+final.score[t-1]+'</b>'+list.map(i=>
        btn('person:'+i,person(i)+icon('arrow'),'who','style="--unit:'+col[i]+'" aria-label="'+person(i)+' · '+s.details+'"')+
        '<span class="'+(final.count[i]?'':'subtle')+'">'+final.count[i]+'</span><span class="hideSmall">'+final.kills[i]+'</span>').join('')+'</div>'
  }).join('')+'</div>'
}
function values(at){
  if(metric==='score')return at.score
  const v=at[metric]
  return together?teams.map(t=>v.reduce((sum,n,i)=>sum+(match.teams[i]===t?n:0),0)):v
}
function spark(){
  const trace=match.series.map(d=>d.count[0])
  return '<svg class="spark" viewBox="0 0 70 30" fill="none"><polyline stroke="currentColor" stroke-width="2" stroke-linejoin="round" points="'+trace.map((v,i)=>[1+match.series[i].tick/end*68,28-v/720*26].join(',')).join(' ')+'"/></svg>'
}
function chart(){
  const s=tx()
  return '<div class="chart"><div class="bar"><div class="group">'+['count','score','lost'].map(key=>
    btn('metric:'+key,s[key],metric===key?'active':'',active(metric===key))).join('')+'</div>'+
    (metric==='score'?'':btn('group',together?s.colonies:s.teams))+'</div>'+
    '<div class="graph" tabindex="0" role="slider" aria-label="'+s[metric]+'" aria-valuemin="0" aria-valuemax="'+end+'"></div><div class="legend"></div></div>'
}
function events(){
  const s=tx()
  return '<div class="events">'+match.events.map(e=>btn('event:'+e.tick,
    '<b>'+precise(e.tick)+'</b>'+badge(e.team)+'<span>'+s.team+' '+e.team+' '+s[e.kind]+(e.what?' '+e.what:'')+'</span>'+icon('arrow'))).join('')+'</div>'
}
let scales
function plot(){
  const el=$('.graph')
  if(!el)return
  const w=el.clientWidth,h=el.clientHeight
  const compact=h<119
  const left=compact?29:34,right=w-17,y1=compact?18:23,y2=h-(compact?16:21)
  const grouped=metric==='score'||together
  const colors=grouped?teams.map(color):col
  const table=match.series.map(values)
  const max=Math.max(...table.flat()),ceiling=Math.ceil(max/(max>200?100:10))*(max>200?100:10)
  const x=t=>left+(right-left)*t/end, y=v=>y2-(y2-y1)*v/ceiling
  scales={x,y,left,right,y1,y2,colors,grouped,w,h}
  let content='<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'">'
  for(const ratio of [0,.5,1]){
    const v=ceiling*ratio,Y=y(v)
    content+='<path d="M'+left+' '+Y+'H'+right+'" stroke="#bce8ff26" stroke-dasharray="3 4"/><text x="'+(left-6)+'" y="'+(Y+4)+'" text-anchor="end" fill="#abc7da" font-size="'+(compact?10:12)+'">'+v+'</text>'
  }
  for(const t of [0,1800,3600,5400,end]){
    if(t===5400&&w<410)continue
    content+='<text x="'+x(t)+'" y="'+(h-2)+'" font-size="'+(compact?10:12)+'" text-anchor="middle" fill="#abc7da">'+time(t)+'</text>'
  }
  colors.forEach((color,i)=>{
    if(hidden.has(i))return
    const points=table.map((v,k)=>(k?'L':'M')+x(match.series[k].tick).toFixed(2)+' '+y(v[i]).toFixed(2)).join('')
    content+='<path d="'+points+'" stroke="'+color+'" stroke-width="'+(compact?2:2.6)+'" stroke-linecap="round" stroke-linejoin="round" fill="none" '+(!grouped&&i%2?'stroke-dasharray="6 4"':'')+'/>'
  })
  el.innerHTML=content+'<g id="cursor"></g></svg><div class="readout"><b></b></div>'
  const s=tx()
  $('.legend').innerHTML=colors.map((v,i)=>{
    const label=grouped?s.team+' '+(i+1):person(i)
    return btn('line:'+i,'<i class="swatch '+(!grouped&&i%2?'dashed':'')+'" style="--unit:'+v+'"></i>'+label+' <strong></strong>',hidden.has(i)?'off':'',active(!hidden.has(i)))
  }).join('')
  read()
}
function read(){
  const {x,y,y1,y2,colors,w}=scales
  const at=match.series.find(v=>v.tick===tick)
  const v=values(at),X=x(tick)
  let marks='<path d="M'+X+' '+y1+'V'+y2+'" stroke="#effcff9c" stroke-width="1.25"/>'
  const names=[]
  document.querySelectorAll('.legend button').forEach((el,i)=>{
    el.querySelector('strong').textContent=v[i]
    if(!hidden.has(i)){
      names.push(el.textContent)
      marks+='<circle cx="'+X+'" cy="'+y(v[i])+'" r="4" fill="'+colors[i]+'" stroke="#052134" stroke-width="1.7"/>'
    }
  })
  $('#cursor').innerHTML=marks
  const label=$('.readout b')
  label.textContent=precise(tick)
  $('.readout').style.left=Math.max(label.offsetWidth/2,Math.min(w-label.offsetWidth/2,X))+'px'
  $('.graph').setAttribute('aria-valuenow',tick)
  $('.graph').setAttribute('aria-valuetext',label.textContent+' '+names.join(', '))
}
function seek(e){
  const graph=$('.graph'),r=graph.getBoundingClientRect()
  const pos=innerHeight>innerWidth?e.clientY-r.top:e.clientX-r.left
  const raw=(pos-scales.left)/(scales.right-scales.left)*end
  const t=raw>end-12?end:Math.max(0,Math.min(Math.floor(end/60)*60,Math.round(raw/60)*60))
  tick=t;read()
}
function render(){
  const s=tx(),wide=variant==='C',tabs=variant==='B',details=variant==='A'&&view==='chart'
  document.documentElement.lang=lang
  topBar.innerHTML='<a href="sheet.html" class="ident">KUIPS <b>'+s.review+'</b></a><nav>'+['A','B','C'].map((v,i)=>
    btn('variant:'+v,'<strong>'+v+'</strong>'+s.names[i],variant===v?'active':'',active(variant===v))).join('')+
    '</nav><div class="topRight">'+btn('preview:current',s.current)+btn('lang',lang==='ru'?'EN':'RU')+'</div>'
  panel.className=[wide?'wide':'',isChart()?'detail':'',tabs?'tabbed':''].join(' ')
  panel.innerHTML='<div class="hero">'+(details?btn('return',icon('back')+s.summary,'back','aria-label="'+s.back+'"'):'')+
    '<div><h1>'+s.teamWin+' '+match.winner+'</h1><p>'+s.domination+'<i>·</i>'+time(end)+'</p></div>'+
    btn('info',icon('info'),'info','aria-label="'+s.explain+'" aria-expanded="false"')+'</div>'+
    (tabs?'<div class="tabs">'+['summary','chart','events'].map(key=>btn('view:'+key,icon(key)+s[key],key===view?'active':'',active(view===key))).join('')+'</div>':'')+
    '<div id="body" class="'+(wide?'dual':'')+'" style="grid-row:3">'+
    (wide?board()+chart():view==='chart'?chart():view==='events'?events():board())+'</div>'+
    '<div class="foot" style="grid-row:4">'+(variant==='A'&&!details?btn('view:chart',spark()+s.timeline,'action'):'')+
    btn('preview:brief',s.again,'primary')+btn('preview:menu',s.menu)+'</div>'
  if(!tabs)panel.style.gridTemplateRows='auto minmax(0,1fr) auto'
  else panel.style.removeProperty('grid-template-rows')
  if(!tabs){$('#body').style.gridRow='2';$('.foot').style.gridRow='3'}
  plot()
}
let opener
function closeModal(){
  veil.hidden=true;veil.replaceChildren()
  panel.inert=topBar.inert=false
  if(opener?.isConnected)opener.focus({preventScroll:true})
}
function modal(title,content,preview=false){
  opener=document.activeElement
  const s=tx()
  veil.innerHTML='<section id="dialog" role="dialog" aria-modal="true" aria-labelledby="modalHeading" class="'+(preview?'preview':'')+'"><div class="row"><h2 id="modalHeading">'+title+'</h2>'+
    btn('close',icon('close'),'close','aria-label="'+s.close+'"')+'</div>'+content+'</section>'
  panel.inert=topBar.inert=true
  veil.hidden=false
  $('.close').focus({preventScroll:true})
}
function player(i){
  const s=tx(),peak=match.peaks[i]
  modal('<span style="color:'+col[i]+'">'+person(i)+'</span> · '+s.team+' '+match.teams[i],
    '<div class="detailRows">'+[[s.first,match.initial[i]],[s.end,final.count[i]],[s.born,final.born[i]],[s.lost,final.lost[i]],[s.kills,final.kills[i]],[s.peak,peak.value+' <small>· '+precise(peak.tick)+'</small>']].map(([key,v])=>'<div>'+key+'<b>'+v+'</b></div>').join('')+
    '</div>'+btn('peak:'+i,icon('data')+s.timeline+' · '+precise(peak.tick),'primary'))
}
function hideTip(){
  tip.hidden=true
  $('.info')?.setAttribute('aria-expanded','false')
}
function help(){
  if(!tip.hidden){hideTip();return}
  const s=tx()
  const keys=isChart()?[metric]:view==='events'?['events']:['total','kills','points']
  tip.innerHTML=keys.map(key=>'<p><strong>'+s[key]+'</strong> '+s.help[key]+'</p>').join('')
  tip.hidden=false
  $('.info').setAttribute('aria-expanded','true')
  tip.style.top=Math.min(stage.clientHeight-tip.offsetHeight-8,panel.offsetTop+$('.hero').offsetHeight+14)+'px'
  tip.style.left=Math.max(8,panel.offsetLeft+panel.offsetWidth-tip.offsetWidth-18)+'px'
}
function changeChart(next){
  metric=next;hidden.clear()
  view='chart';render()
}
stage.addEventListener('click',e=>{
  if(e.target===veil){closeModal();return}
  const target=e.target.closest('button[data-act]')
  if(!target)return
  const [action,arg]=target.dataset.act.split(':')
  if(action==='info'){help();return}
  hideTip()
  if(action==='close')closeModal()
  if(action==='lang'){lang=lang==='ru'?'en':'ru';render()}
  if(action==='variant'){variant=arg;view='summary';metric='count';hidden.clear();together=false;render()}
  if(action==='view'||action==='return'){view=arg||'summary';render()}
  if(action==='person')player(Number(arg))
  if(action==='peak'){closeModal();tick=match.peaks[arg].tick;together=false;changeChart('count')}
  if(action==='event'){tick=Number(arg);changeChart('score')}
  if(action==='group'){together=!together;changeChart(metric)}
  if(action==='metric')changeChart(arg)
  if(action==='line'){
    const i=Number(arg)
    if(hidden.has(i))hidden.delete(i)
    else if(hidden.size<scales.colors.length-1)hidden.add(i)
    else hidden.clear()
    plot();$('.legend [data-act="line:'+i+'"]').focus({preventScroll:true})
  }
  if(action==='preview'){
    const s=tx(),screen=$('#screens').content.querySelector('#'+arg)
    modal(s.preview+' · '+({current:s.current,menu:s.menu,brief:s.again})[arg],'<img src="'+screen.src+'" alt="">',true)
  }
})
stage.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#bubble,.info'))hideTip()
  const graph=e.target.closest('.graph')
  if(graph){graph.setPointerCapture(e.pointerId);seek(e)}
})
stage.addEventListener('pointermove',e=>{
  if(e.target.closest('.graph')&&(e.pointerType==='mouse'||e.buttons))seek(e)
})
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!tip.hidden)hideTip()
    else if(!veil.hidden)closeModal()
    else if(view!=='summary'){view='summary';render()}
  }
  if(!e.target.matches('.graph'))return
  const keys={ArrowRight:60,ArrowLeft:-60,Home:-end,End:end}
  if(!Object.hasOwn(keys,e.key))return
  e.preventDefault()
  const raw=tick+keys[e.key]
  tick=raw>=end?end:Math.max(0,Math.round(raw/60)*60);read()
})
render()
new ResizeObserver(()=>{hideTip();plot()}).observe(stage)
if(query.has('player'))player(Math.max(0,Math.min(3,Number(query.get('player'))||0)))
if(query.has('help'))help()
