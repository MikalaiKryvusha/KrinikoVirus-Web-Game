import { FIRST_SITE, createMatch, step, STEP, flag, score, duration, clamp } from './match.js'
import { strings, language } from './text.js'
import { backdrop, paint, flagGeometry } from './paint.js'

const $ = id => document.getElementById(id)
const field = $('field'), ctx = field.getContext('2d',{alpha:false})
const icons = {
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
let locale=language(read('locale'),navigator.languages || [navigator.language])
let t, mode=read('mode')==='time'?'time':'last'
let audio, sound=read('sound')!=='off'
let m, state='home', bg, cursor, padUse=false, previous=[], accumulator=0, lastTime=0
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

function labels() {
  t=strings[locale]
  document.documentElement.lang=locale
  for(const el of document.querySelectorAll('[data-t]')) el.textContent=t[el.dataset.t]
  for(const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label',t[el.dataset.label])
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
  const dpr=Math.min(window.devicePixelRatio || 1,2,2000/Math.max(1,field.clientWidth))
  field.width=Math.max(1,Math.round(field.clientWidth*dpr))
  field.height=Math.max(1,Math.round(field.clientHeight*dpr))
  bg=backdrop(field.width,field.height,!m)
  if (m) {
    ctx.setTransform(field.width/m.w,0,0,field.height/m.h,0,0)
    paint(ctx,m,bg,padUse && cursor)
  } else ctx.drawImage(bg,0,0)
}
new ResizeObserver(resize).observe(field)

function focus(el) {
  document.querySelector('.pad')?.classList.remove('pad')
  if(padUse) { el.classList.add('pad'); el.focus() }
}
function show(next) {
  state=next
  $('stage').dataset.state=state
  $('stage').classList.toggle('active',!!m)
  $('home').hidden=$('home').inert=!!m
  $('hud').hidden=$('foot').hidden=!m
  $('pause').hidden=state!=='play'
  $('overlay').hidden=['play','home','setup','preferences'].includes(state)
  $('intro').hidden=state!=='home'
  $('setup').hidden=state!=='setup'
  $('preferences').hidden=state!=='preferences'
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
  } else if(!m) focus($(state==='home'?'play':state==='setup'?'begin':'lang'))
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
function command(p) {
  if(state!=='play') return
  const hit=m.players[0].flags.find(q=>{
    const f=flagGeometry(q,m,field.clientWidth,field.clientHeight), dx=(p.x-f.x)*f.side
    return dx>=-4 && dx<=34 && p.y>=f.y-42 && p.y<=f.y
  })
  const action=flag(m,0,hit??p,Math.max(26,21*m.w/field.clientWidth))
  notice=action==='limit'?'limit':action==='add'?'remove':m.sites.length?'first':''
  expires=m.ticks+(action==='limit'?140:220)
  if (action==='add') tone(540,980)
  else if(action==='remove') tone(470,195)
  else tone(145,84)
  hud()
}
field.onpointerdown=e=>{
  if(e.button!==0||state!=='play') return
  const box=field.getBoundingClientRect()
  const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height
  command(portrait.matches ? {x:y*m.w,y:(1-x)*m.h} : {x:x*m.w,y:y*m.h})
}
window.addEventListener('pointerdown',()=>{padUse=false;document.querySelector('.pad')?.classList.remove('pad')},true)
window.addEventListener('keydown',e=>{
  if(e.key==='Escape') !m?home():pause()
  if(e.key===' ' && state==='play') { e.preventDefault();pause() }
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
    else if(!m || m.winner!==null) home()
    else pause()
  } else if(state==='play'){
    const speed=dt*480
    cursor.x=clamp(cursor.x+axis(0)*speed,0,m.w)
    cursor.y=clamp(cursor.y+axis(1)*speed,0,m.h)
    if(hit(0)) command(cursor)
  } else if(padUse) {
    const controls={home:['play','settings','help'],setup:['begin','last','time','level','temper','cancel'],preferences:['lang','sound','done']}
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
    paint(ctx,m,bg,padUse && cursor)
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
