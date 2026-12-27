import { FIRST_SITE, createMatch, step, STEP, flag, moveFlag, score, duration, clamp } from './match.js'
import { createMusic } from './music.js'
import { strings, language } from './text.js'
import { backdrop, paint, flagGeometry, prepareTexture } from './paint.js'

const $ = id => document.getElementById(id)
const field = $('field'), ctx = field.getContext('2d',{alpha:false})
const icons = {
  expand:'M9 4H4v5 M15 4h5v5 M4 15v5h5 M20 15v5h-5',
  shrink:'M4 9h5V4 M20 9h-5V4 M9 20v-5H4 M15 20v-5h5',
  settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10 M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  muted:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
  pause:'M8 5v14m8-14v14', play:'M6 4l13 8-13 8z',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3l-1 2m0 3v.2'
}
const icon = name => `<svg viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='pause'?4:2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`
for(const el of document.querySelectorAll('[data-icon]')) el.innerHTML=icon(el.dataset.icon)
function read(key) { try { return localStorage.getItem('kv.'+key) } catch { return null } }
function save(key,val) { try { localStorage.setItem('kv.'+key,val) } catch { /* Session-only settings. */ } }
const entryURL=new URL(location.href)
const requestedLanguage=entryURL.searchParams.get('lang')
let locale=language(requestedLanguage,[read('locale'),...(navigator.languages || [navigator.language])])
if(requestedLanguage && Object.hasOwn(strings,requestedLanguage) && location.protocol!=='file:'){
  entryURL.searchParams.delete('lang')
  history.replaceState(null,'',entryURL)
}
let t, mode=read('mode')==='time'?'time':'last'
let audio, sound=read('sound')!=='off'
let backgroundMode, m, state='home', bg, cursor, padUse=false, previous=[], accumulator=0, lastTime=0
let notice='', expires=0

function tone(hz, end=hz*1.25, length=.12) {
  if(!sound || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if(audio.state==='suspended') audio.resume().catch(()=>{})
    const o=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime
    o.frequency.setValueAtTime(hz,now)
    o.frequency.exponentialRampToValueAtTime(end,now+length)
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.exponentialRampToValueAtTime(.065,now+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,now+length)
    o.connect(gain).connect(audio.destination)
    o.start(); o.stop(now+length)
  } catch { /* Audio availability must not block a match. */ }
}

const fullscreenButton=$('fullscreen')
const fullscreenActive=()=>Boolean(document.fullscreenElement || document.webkitFullscreenElement)
let messageTimer
function syncFullscreen() {
  const active=fullscreenActive()
  const name=active?'shrink':'expand'
  fullscreenButton.innerHTML=icon(name)
  fullscreenButton.setAttribute('aria-pressed',String(active))
  fullscreenButton.setAttribute('aria-label',t[name])
  fullscreenButton.title=t[name]
  $('screenMessage').hidden=true
}
for(const event of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(event,syncFullscreen)
fullscreenButton.onclick=async()=>{
  const root=document.documentElement
  const exit=fullscreenActive()
  const change=exit ? document.exitFullscreen??document.webkitExitFullscreen :
    root.requestFullscreen??root.webkitRequestFullscreen
  try {
    if(!change)throw Error('Fullscreen unavailable')
    await change.call(exit?document:root)
    syncFullscreen()
  } catch {
    syncFullscreen()
    const message=$('screenMessage')
    message.textContent=t.unavailable
    message.hidden=false
    clearTimeout(messageTimer)
    messageTimer=setTimeout(()=>{message.hidden=true},3000)
  }
}

const music=createMusic({get:$,read,save,words:()=>t})
function labels() {
  t=strings[locale]
  syncFullscreen()
  document.documentElement.lang=locale
  for(const el of document.querySelectorAll('[data-t]')) el.textContent=t[el.dataset.t]
  for(const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label',t[el.dataset.label])
  music.render()
  $('locale').textContent=locale==='en'?'English':'Русский'
  $('speaker').innerHTML=icon(sound?'sound':'muted')
  $('sound').setAttribute('aria-pressed',String(sound))
  for (const id of ['time','last']) $(id).setAttribute('aria-pressed',String(id===mode))
  $('description').textContent=t[mode+'Hint']
  $('skill').textContent=t.levels[$('level').value-1]
  $('nature').textContent=t.tempers[$('temper').value-1]
  for (const [id,label] of [['level','skill'],['temper','nature']]) {
    $(id).setAttribute('aria-valuetext',$(label).value)
    $(id).style.setProperty('--progress',25*($(id).value-1)+'%')
  }
}
for (const id of ['level','temper']) {
  const value=Number(read(id))
  $(id).value=Number.isInteger(value) && value>=1 && value<=5 ? value : 3
  $(id).oninput=()=>{save(id,$(id).value);labels()}
}
$('lang').onclick=()=>{locale=locale==='en'?'ru':'en';save('locale',locale);labels()}
$('sound').onclick=()=>{sound=!sound;save('sound',sound?'on':'off');tone(430);labels()}
for (const id of ['time','last']) $(id).onclick=()=>{mode=id;save('mode',mode);labels();tone(320)}

const portrait=matchMedia('(orientation: portrait)')
function resize() {
  cancelGesture()
  const dpr=Math.min(window.devicePixelRatio || 1,2,2000/Math.max(1,field.clientWidth))
  const w=Math.max(1,Math.round(field.clientWidth*dpr))
  const h=Math.max(1,Math.round(field.clientHeight*dpr))
  if(field.width===w && field.height===h && backgroundMode===!!m)return
  backgroundMode=!!m
  field.width=w
  field.height=h
  bg=backdrop(field.width,field.height,!m)
  if (m) {
    ctx.setTransform(field.width/m.w,0,0,field.height/m.h,0,0)
    paint(ctx,m,bg,padUse && cursor,gesture?.held ? gesture.point : null)
  } else ctx.drawImage(bg,0,0)
}
new ResizeObserver(resize).observe(field)

function focus(el) {
  document.querySelector('.pad')?.classList.remove('pad')
  if(padUse) { el.classList.add('pad'); el.focus() }
}
function show(next) {
  cancelGesture()
  state=next
  $('stage').dataset.state=state
  $('stage').classList.toggle('active',!!m)
  $('home').hidden=$('home').inert=!!m
  $('hud').hidden=$('foot').hidden=!m
  $('pause').hidden=state!=='play'
  $('overlay').hidden=['play','home','setup','preferences','library'].includes(state)
  $('intro').hidden=state!=='home'
  $('setup').hidden=state!=='setup'
  $('preferences').hidden=state!=='preferences'
  $('library').hidden=state!=='library'
  music.show(state)
  $('home').inert=$('hud').inert=!$('overlay').hidden
  if (!$('overlay').hidden) {
    const help=state==='help'
    $('heading').textContent=t[state]
    $('action').textContent=t[help?'ok':state==='pause'?'resume':'again']
    $('rules').hidden=!help
    $('back').hidden=help
    $('stats').hidden=help
    if(!help) {
      const [a,b]=m.players
      const values=['',t.you,t.ai,t.total,a.count,b.count,t.born,a.born,b.born,t.kills,a.kills,b.kills,t.points,score(a),score(b)]
      $('stats').replaceChildren(...values.map(v=>{const el=document.createElement('span');el.textContent=v;return el}))
    }
    focus($('action'))
  } else if(!m) focus($(state==='home'?'play':state==='setup'?'begin':state==='library'?'musicVolume':'lang'))
  lastTime=performance.now()
}
function start() {
  $('stage').classList.add('active')
  const ratio=field.clientWidth/field.clientHeight
  const h=Math.round(Math.sqrt(1000000/ratio)), w=Math.round(h*ratio)
  m=createMatch(w,h,Date.now(),mode,true,Number($('level').value),Number($('temper').value))
  cursor={x:w/2,y:h/2}
  accumulator=0;notice='first';expires=0
  show('play')
  resize();hud();tone(220,560,.24)
}
function home() { m=null;show('home');resize() }
function pause() { if (state==='play') show('pause'); else if(state==='pause') show('play') }
$('play').onclick=()=>show('setup')
$('begin').onclick=start
$('settings').onclick=()=>show('preferences')
$('musicSettings').onclick=()=>show('library')
$('closeMusic').onclick=()=>show('preferences')
$('cancel').onclick=$('done').onclick=home
$('pause').onclick=pause
$('help').onclick=()=>show('help')
$('action').onclick=()=>state==='help'?home():state==='pause'?pause():start()
$('back').onclick=home
document.addEventListener('visibilitychange',()=>{if(document.hidden && state==='play') pause()})

function hud() {
  if (m.ticks>=FIRST_SITE && !expires) expires=510
  const [a,b]=m.players
  const timed=m.mode==='time'
  function set(id,val){if($(id).textContent!==String(val)) $(id).textContent=val}
  set('mine',timed?a.count+' · '+score(a):a.count)
  set('theirs',timed?b.count+' · '+score(b):b.count)
  const sec=timed?Math.ceil(duration-m.ticks*STEP):Math.floor(m.ticks*STEP)
  set('clock',Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'))
  set('hint',m.ticks<expires?(t[notice]??''):'')
}
const HOLD_MS=330
let gesture=null
function cancelGesture() {
  if(!gesture)return
  clearTimeout(gesture.timer)
  const id=gesture.id
  gesture=null
  if(field.hasPointerCapture(id)) field.releasePointerCapture(id)
}
function flagAt(p,touch) {
  const width=field.clientWidth,height=field.clientHeight
  const sx=width/m.w, sy=height/m.h
  let best=Infinity, hit
  for(const q of m.players[0].flags) {
    const f=flagGeometry(q,m,width,height)
    const dx=(p.x-f.x)*f.side, dy=p.y-f.y
    const base=Math.hypot((p.x-q.x)*sx,(p.y-q.y)*sy)
    const shape=Math.hypot((dx-clamp(dx,-4,34))*sx,(dy-clamp(dy,-42,0))*sy)
    const distance=touch ? Math.min(base,Math.hypot(dx*sx,dy*sy),shape+13) :
      (shape===0 ? 0 : base)
    if(distance<best && distance<=(touch?36:Math.max(26*sx,21))) {
      best=distance; hit=q
    }
  }
  return hit
}
function command(p,hit=flagAt(p,false)) {
  if(state!=='play' || gesture) return
  const action=flag(m,0,hit??p,0)
  notice=action==='limit'?'limit':action==='remove' && m.sites.length?'first':''
  expires=m.ticks+(action==='limit'?140:220)
  if (action==='add') tone(540,980)
  else if(action==='remove') tone(470,195)
  else tone(145,84)
  hud()
}
function position(e) {
  const box=field.getBoundingClientRect()
  const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height
  return portrait.matches ? {x:y*m.w,y:(1-x)*m.h} : {x:x*m.w,y:y*m.h}
}
field.oncontextmenu=e=>e.preventDefault()
field.onpointerdown=e=>{
  if(e.button!==0||state!=='play'||gesture) return
  const p=position(e)
  const hit=flagAt(p,e.pointerType!=='mouse')
  if(!hit) {command(p,null);return}
  field.setPointerCapture(e.pointerId)
  gesture={id:e.pointerId,source:hit,x:e.clientX,y:e.clientY,point:p,held:false,moved:false}
  gesture.timer=setTimeout(()=>{
    gesture.held=true
    tone(370,570,.09)
  },HOLD_MS)
}
field.onpointermove=e=>{
  if(e.pointerId!==gesture?.id)return
  gesture.point=position(e)
  if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>9)gesture.moved=true
}
field.onpointerup=e=>{
  if(e.pointerId!==gesture?.id)return
  const {held,moved,source}=gesture
  const end=position(e)
  cancelGesture()
  if(state!=='play'||!m.players[0].flags.includes(source))return
  if(!held && !moved) command(source,source)
  if(held && moved) {
    const movedFlag=moveFlag(m,0,source,end)
    if(movedFlag) { tone(460,750); expires=m.ticks }
    else tone(145,84)
  }
}
field.onpointercancel=field.onlostpointercapture=e=>{
  if(e.pointerId===gesture?.id) cancelGesture()
}
window.addEventListener('blur',cancelGesture)
window.addEventListener('pointerdown',()=>{padUse=false;document.querySelector('.pad')?.classList.remove('pad')},true)
window.addEventListener('keydown',e=>{
  if(state==='play' && e.code==='KeyM' && !e.repeat)music.reveal()
  if(e.key==='Escape' && !fullscreenActive()) state==='library'?show('preferences'):!m?home():pause()
  if(e.key===' ' && state==='play' && !e.target.closest('button,input,a')) { e.preventDefault();pause() }
})

let padAvailable=true
function gamepad(dt) {
  if(!padAvailable)return
  let pad
  try { pad=Array.from(navigator.getGamepads?.()??[]).find(Boolean) }
  catch { padAvailable=false;padUse=false;return }
  if(!pad){previous=[];padUse=false;return}
  const keys=pad.buttons.map(b=>b.pressed)
  const hit=i=>keys[i]&&!previous[i]
  const axis=i=>Math.abs(pad.axes[i])>.18?pad.axes[i]:0
  if(keys.some(Boolean)||axis(0)||axis(1)) padUse=true
  if(hit(9)||hit(1)) {
    if(state==='setup' && hit(9)) start()
    else if(state==='home' && hit(9)) show('setup')
    else if(state==='library') show('preferences')
    else if(!m || m.winner!==null) home()
    else pause()
  } else if(state==='play'){
    if(hit(3)) music.reveal()
    if($('player').dataset.size==='large' && (hit(3)||hit(14)||hit(15)||hit(0))) {
      const row=[$('vinyl'),...$('cardStars').children,$('skip')]
      const index=Math.max(0,row.indexOf(document.activeElement))
      const n=(index+Number(!!hit(15))-Number(!!hit(14))+row.length)%row.length
      if(hit(0))row[n].click()
      focus([$('vinyl'),...$('cardStars').children,$('skip')][n])
      music.arm()
      previous=keys
      return
    }
    const speed=dt*480
    cursor.x=clamp(cursor.x+axis(0)*speed,0,m.w)
    cursor.y=clamp(cursor.y+axis(1)*speed,0,m.h)
    if(hit(0)) command(cursor)
  } else if(padUse) {
    const controls={home:['play','settings','help'],setup:['begin','last','time','level','temper','cancel'],preferences:['lang','sound','musicSettings','done'],library:['musicVolume','chooseAudio','closeMusic']}
    const items=(controls[state]??['action','back']).map($).filter(el=>!el.hidden)
    const index=Math.max(0,items.indexOf(document.activeElement))
    const el=items[index]
    const direction=Number(!!hit(15))-Number(!!hit(14))
    if(direction && el.type==='range'){
      el.value=Number(el.value)+direction
      el.oninput()
    } else if(hit(0) && el.type!=='range') el.click()
    else focus(items[(index+Number(!!hit(13))-Number(!!hit(12))+direction+items.length)%items.length])
  }
  previous=keys
}
function frame(now) {
  const dt=clamp((now-lastTime)/1000,0,.1)
  lastTime=now
  gamepad(dt)
  if(state==='play') {
    accumulator+=dt
    const kills=m.players[0].kills
    while(accumulator>=STEP){step(m);accumulator-=STEP}
    if(kills<m.players[0].kills && m.ticks%6===0) tone(100,50,.08)
    paint(ctx,m,bg,padUse && cursor,gesture?.held ? gesture.point : null)
    hud()
    if(m.winner!==null) {
      show(['win','lose'][m.winner]??'tied')
      tone(315,m.winner===0?810:100,.45)
    }
  }
  requestAnimationFrame(frame)
}
labels()
home()
requestAnimationFrame(frame)
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const warm=()=>{
    if(prepareTexture()){
      bg=backdrop(field.width,field.height,!m)
      if(!m)ctx.drawImage(bg,0,0)
    }
  }
  if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1600})
  else setTimeout(warm,100)
}))
