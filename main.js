import { linkRoom } from './network.js'
import { createLobby, deviceName, devices } from './lobby.js'
import { modeSeconds, metric, palette, createMatch, reshapeField, step, STEP, flag, moveFlag, validFlagMove, score, DEFAULT_MINUTES, MAX_MINUTES, SMALL_LIMIT, clamp, randomSource } from './match.js'
import { MatchHistory, standings } from './history.js'
import { openResults } from './results.js'
import { createMusic } from './music.js'
import { portrait, dismissHint } from './controls.js'
import { prepareBlasts, blastsOf, blastShake, paintBlasts, blastPoint } from './blast.js'
import { isInstant } from './boostrules.js'
import { loadSounds, playPickup, createEars } from './sounds.js'
import { strings, language, languageNames } from './text.js'
import { backdrop, paint, loudMoment, LOUD_MOMENTS, paintMenu, fitField, flagGeometry, flagSide, prepareTexture, illustrate, teamDigits } from './paint.js'
import { boostArt, drawBoostCanvas } from './boostart.js'
import { forgetPictures } from './swarm.js'
import { OBJECTIVE_TARGET, scoreTargets, isRace, modeInfo, TICKS_PER_SECOND, DECAY_SECONDS } from './objectives.js'
import { gameBuild } from './version.js'
import { FrameRate, frameRates } from './frames.js'
import { createBenchmark } from './benchmark.js'

const $ = id => document.getElementById(id)
const field = $('field'), ctx = field.getContext('2d',{alpha:false})
// One crown serves the winner, the Hunter and two mode symbols. Pass the
// place for the centre of its inked area, 11.25 units below its own top.
const crownPath=(cx,cy,scale)=>'M'+[[2,5.2],[7.2,9],[12,1.8],[16.8,9],[22,5.2],[19.7,17],[4.3,17]]
  .map(([x,y])=>(cx+(x-12)*scale).toFixed(2)+' '+(cy+(y-11.25)*scale).toFixed(2)).join('L')+'Z'
const icons = {
  author:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 6 0 0 1 16 0',
  close:'M6 6 18 18 M6 18 18 6',
  external:'M6 18 18 6 M7 6H18V17',
  left:'M15 5l-7 7 7 7',
  last:crownPath(12,12,1),
  time:'M9 2h6 M12 2v3 M18 7l2-2 M12 6a8 8 0 1 1-8 8 8 8 0 0 1 8-8 M12 14l4-4',
  // Straight 45-degree blades. Leave a gap in the rear blade at the crossing.
  kills:'M15.9 18.9L3.5 6.5 2 2l4.5 1.5 12.4 12.4 '+
    'M14 7l3.5-3.5L22 2l-1.5 4.5L17 10 M5.1 15.9L7 14 M8.1 18.9L10 17 '+
    'M14.4 20.4l6-6 M17.4 17.4l3.6 3.6 M20.3 21.7l1.4-1.4 '+
    'M3.6 14.4l6 6 M6.6 17.4L3 21 M2.3 20.3l1.4 1.4',
  growth:'M12 21v-9 Q12 2 22 3 Q21 13 12 13 M12 17 Q2 17 2 8 Q12 8 12 17',
  domination:'M3 8a4 4 0 1 1 8 0 4 4 0 1 1-8 0 M13 16a4 4 0 1 1 8 0 4 4 0 1 1-8 0 M6 16v3h3 M18 8V5h-3',
  ctf:'M5 22V3 M5 4c5-5 9 5 16 0v10c-7 5-11-5-16 0',
  hunt:'M12 2V6 M12 18v4 M2 12h4 M18 12h4 M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 '+crownPath(12,12,.42),
  survival:'M12 2l9 4v6q-1 7-9 10-8-3-9-10V6z M6 12h3l2-4 3 8 1-4h3',
  expand:'M9 4H4v5 M15 4h5v5 M4 15v5h5 M20 15v5h-5',
  install:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  shrink:'M4 9h5V4 M20 9h-5V4 M9 20v-5H4 M15 20v-5h5',
  settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10 M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  benchmark:'M3 17a10 10 0 1 1 18 0 M12 14l5-6 M4 13h2 M18 13h2 M12 4v2 M6 7l1.5 1.5 M7 20h10',
  pause:'M8 5v14m8-14v14', play:'M6 4l13 8-13 8z',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7v.2',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3l-1 2m0 3v.2'
}
const icon = name => `<svg viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${name==='pause'?4:2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`
// The symbol of a mode keeps its own colour on every screen.
const modeIcon=id=>icon(id).replace('<svg','<svg class="modeIcon" data-mode="'+id+'"')
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
for(const a of document.querySelectorAll('#authorCard a'))a.querySelector('.address').textContent=a.href
$('gameVersion').textContent=gameBuild.version+' ('+gameBuild.number+')'
$('releaseDate').dateTime=gameBuild.releaseDate
function read(key) { try { return localStorage.getItem('kv.'+key) } catch { return null } }
function save(key,val) { try { localStorage.setItem('kv.'+key,val) } catch { /* Session-only settings. */ } }
const entryURL=new URL(location.href)
const requestedLanguage=entryURL.searchParams.get('lang')
let locale=language(requestedLanguage,[read('locale'),...(navigator.languages || [navigator.language])])
if(requestedLanguage && location.protocol!=='file:'){
  // A link in a language is a wish too. Keep it for the next visit and for the
  // installed game, unless the player has already chosen a language here.
  if(!read('locale') && Object.hasOwn(languageNames,requestedLanguage.toLowerCase().split(/[-_]/)[0]))save('locale',locale)
  entryURL.searchParams.delete('lang')
  history.replaceState(null,'',entryURL)
}
const modes=Object.keys(modeSeconds)
const matchMinutes={},matchTargets={}
for(const id of modes.filter(isRace)){
  const saved=Number(read('target.'+id))
  matchTargets[id]=scoreTargets.includes(saved)?saved:OBJECTIVE_TARGET
}
for(const n of scoreTargets)$('target').add(new Option('★ '+n,String(n)))
$('target').onchange=()=>{
  matchTargets[mode]=Number($('target').value)
  save('target.'+mode,$('target').value)
  $(mode).querySelector('small').textContent='★'+matchTargets[mode]
}
for(const id of modes)if(modeSeconds[id]){
  const saved=Number(read('minutes.'+id))
  matchMinutes[id]=Number.isInteger(saved)&&saved>=1&&saved<=MAX_MINUTES?saved:DEFAULT_MINUTES
}
for(let n=1;n<=MAX_MINUTES;n++)$('minutes').add(new Option(n+':00',String(n)))
$('minutes').onchange=()=>{
  matchMinutes[mode]=Number($('minutes').value)
  save('minutes.'+mode,$('minutes').value)
  $(mode).querySelector('small').textContent=matchMinutes[mode]+':00'
}
const modeText={last:'last',time:'time',domination:'domination',ctf:'ctf',growth:'growthMode',survival:'survival',hunt:'hunt'}
const savedMode=read('mode')
let t=strings[locale], mode=savedMode==='kills'?'domination':modes.includes(savedMode)?savedMode:'last'
// An explicit rate is a device preference, independent of the room and roster.
const displayRate=new FrameRate(read('fps'))
const fpsPicker=$('fps')
fpsPicker.add(new Option('','auto'))
for(const rate of frameRates)fpsPicker.add(new Option(rate+' FPS',String(rate)))
function showRate(){
  const measured=displayRate.detected
  fpsPicker.options[0].textContent=t.automatic+(measured?' · '+measured+' FPS':'')
  const choice=String(displayRate.choice??'auto')
  if(fpsPicker.value!==choice)fpsPicker.value=choice
  $('fpsValue').textContent=fpsPicker.selectedOptions[0].textContent
}
fpsPicker.onchange=()=>{
  displayRate.choose(fpsPicker.value)
  save('fps',String(displayRate.choice??'auto'))
  showRate()
}
// The topic list and the card grid share the dialog's focus loop.
const lessons={growth:'rule1',hunger:'hungerInfo',self:'rule2',pull:'pullInfo',combat:'rule3',team:'teamInfo',padName:'controls'}
let selectedTopic='growth'
let selectedModeLesson='hunt'
function lessonButton(topic,isMode){
  const el=document.createElement('button')
  el.id=(isMode?'lesson-':'topic-')+topic
  el.dataset.t=isMode?modeText[topic]:topic
  el.setAttribute('aria-controls','lesson')
  el.onclick=()=>openLesson(topic,isMode)
  return el
}
const basics=Object.keys(lessons).map(topic=>lessonButton(topic,false))
const modeLessons=['hunt','domination','ctf',...modes.filter(id=>!['hunt','domination','ctf'].includes(id))]
  .map(id=>lessonButton(id,true))
let topics=basics,redrawLesson=()=>{}
function openLesson(topic,isMode){
  if(isMode)selectedModeLesson=topic
  else selectedTopic=topic
  for(const el of topics)el.setAttribute('aria-pressed',String(el.dataset.t===(isMode?modeText[topic]:topic)))
  const lesson=$('lesson')
  lesson.lastElementChild.textContent=isMode?[modeInfo(t,topic,matchTargets[topic]),t[topic+'Tip']].filter(Boolean).join(' '):t[lessons[topic]]
  lesson.scrollTop=0
  redrawLesson=()=>illustrate(lesson.firstElementChild,isMode?'mode-'+topic:topic)
  redrawLesson()
}

// Help is available even when boosts are disabled for the next match.
const guideCards=Object.keys(boostArt).map(kind=>{
  const el=document.createElement('button')
  el.id='guide-'+kind
  el.style.setProperty('--accent',boostArt[kind].color)
  el.innerHTML='<canvas aria-hidden="true" width="180" height="180"></canvas><strong data-t="'+kind+'"></strong>'
  el.setAttribute('aria-controls','boostDetail')
  el.onclick=()=>selectBoost(kind)
  $('boostChoices').append(el)
  return {el,kind}
})
function selectBoost(kind){
  for(const entry of guideCards)entry.el.setAttribute('aria-pressed',String(entry.kind===kind))
  const detail=$('boostDetail')
  detail.style.setProperty('--accent',boostArt[kind].color)
  detail.textContent=t[kind+'Info']
  detail.scrollTop=0
}
function helpPage(items,showModes=false){
  $('helpBasics').setAttribute('aria-pressed',String(!items&&!showModes))
  $('helpModes').setAttribute('aria-pressed',String(showModes))
  $('helpBoosts').setAttribute('aria-pressed',String(items))
  $('basics').hidden=items
  $('boostRules').hidden=!items
  if(items){
    $('boostChoices').scrollTop=0
    selectBoost('rush')
  }
  else {
    topics=showModes?modeLessons:basics
    for(const button of topics)button.textContent=t[button.dataset.t]
    $('topics').replaceChildren(...topics)
    $('topics').setAttribute('aria-label',showModes?t.modeGuide:t.basics)
    openLesson(showModes?selectedModeLesson:selectedTopic,showModes)
    const active=$('topics').querySelector('[aria-pressed=true]')
    $('topics').scrollTop=active.offsetTop-topics[0].offsetTop
  }
}
$('helpBasics').onclick=()=>helpPage(false)
$('helpModes').onclick=()=>helpPage(false,true)
$('helpBoosts').onclick=()=>helpPage(true)
let boosts=read('boosts')==='on'
$('boosts').setAttribute('aria-checked',String(boosts))
$('boosts').onclick=()=>{
  boosts=!boosts
  $('boosts').setAttribute('aria-checked',String(boosts))
  save('boosts',boosts?'on':'off')
  netNotice('')
}
// Mode cards are actions, not persistent switches. Use one focus target for
// mouse, keyboard, touch and controller. A stationary pointer on entry is idle.
let modePress=null
const modeList=$('modes')
$('choose').addEventListener('focusout',e=>e.target.classList.remove('pad'))
modeList.onpointerdown=e=>{
  const button=e.target.closest('button')
  if(!button || !e.isPrimary || e.button!==0)return
  modePress={button,id:e.pointerId,x:e.clientX,y:e.clientY,swiped:false}
  button.focus({preventScroll:true})
}
modeList.onpointermove=e=>{
  if(e.pointerType==='mouse' && !e.buttons){
    e.target.closest('button')?.focus({preventScroll:true})
  }else if(modePress?.id===e.pointerId && Math.hypot(e.clientX-modePress.x,e.clientY-modePress.y)>8){
    modePress.swiped=true
    modePress.button.blur()
  }
}
modeList.onpointercancel=e=>{
  if(modePress?.id===e.pointerId){modePress.button.blur();modePress=null}
}
// A horizontal fling can consume the next tap. Keep vertical list scrolling.
modeList.addEventListener('touchmove',e=>{
  if(!modePress || !e.cancelable || e.touches.length!==1)return
  const {clientX,clientY}=e.touches[0]
  const dx=Math.abs(clientX-modePress.x),dy=Math.abs(clientY-modePress.y)
  if(portrait.matches?dy>dx:dx>dy)e.preventDefault()
},{passive:false})
for(const id of modes){
  const button=document.createElement('button')
  button.id=id
  button.innerHTML=modeIcon(id)+'<strong></strong><span></span><small></small>'
  button.onpointerleave=e=>{
    if(e.pointerType==='mouse' && !button.classList.contains('pad'))button.blur()
  }
  button.onclick=e=>{
    if(e.detail && modePress?.swiped){button.blur();return}
    mode=id
    save('mode',mode)
    labels()
    show('setup')
    tone(320)
  }
  $('modes').append(button)
}
// Loudness of the game's own sounds from 0, off, to 1. Whoever had switched the
// sound off in an earlier version keeps it off.
let audio, loudness=Number(read('soundVolume')??(read('sound')==='off'?0:80))/100
let backgroundMode, battleImage, m, state='home', bg, cursors=new Map(), padUse=false, accumulator=0, lastTime=0

function tone(hz, end=hz*1.25, length=.12) {
  if(!loudness || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if(audio.state==='suspended') audio.resume().catch(()=>{})
    const o=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime
    o.frequency.setValueAtTime(hz,now)
    o.frequency.exponentialRampToValueAtTime(end,now+length)
    gain.gain.setValueAtTime(.0001,now)
    gain.gain.exponentialRampToValueAtTime(.093*loudness,now+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,now+length)
    o.connect(gain).connect(audio.destination)
    o.start(); o.stop(now+length)
  } catch { /* Audio availability must not block a match. */ }
}

let listen=createEars()
function hearPickups(){
  for(const {kind,side} of listen(m)){
    if(!loudness || !window.AudioContext)continue
    try{
      audio ??= new AudioContext()
      if(audio.state==='suspended') audio.resume().catch(()=>{})
      playPickup(audio,kind,side,loudness)
    }catch{ /* Audio availability must not block a match. */ }
  }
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

let invitationEntry=null
let guestSourceKey='',panelSeat=null
function netNotice(key){
  $('netStatus').textContent=t[key]??''
  $('netStatus').hidden=!key
}
function hidePanel(){
  $('roomPanel').hidden=true
  $('home').inert=false
}
function panel(joining){
  if(!joining)menuHistory('invite')
  $('roomPanel').hidden=false
  $('home').inert=true
  $('roomHeading').textContent=joining?t.joinMatch:t.invite
  $('inviteBox').hidden=joining
  $('joinBox').hidden=!joining
  $('roomStatus').textContent=''
  $('retryRoom').hidden=true
}
function roomRefresh(){
  lobby.render()
  if(panelSeat!==null && !$('roomPanel').hidden){
    if(net.joined(panelSeat))$('roomStatus').textContent=t.joined
    else if($('roomStatus').textContent===t.joined)$('roomStatus').textContent=t.waiting
  }
}
const net=linkRoom({
  ready:roomRefresh,
  begin:(...args)=>{hidePanel();netNotice('');beginMatch(...args)},
  paused:value=>{
    if(!m||m.winner!==null)return
    if(value)net.advance(m)
    if(m.winner!==null){finishMatch();return}
    hud()
    show(value?'pause':'play')
    if(value)refreshSnapshot()
  },
  gate: (needMe,n)=>{
    $('readyState').textContent=needMe?'':t.waitConfirm+' '+n
    $('action').hidden=!needMe
    $('action').disabled=false
    $('back').hidden=needMe
  },
  notice:netNotice,
  closed:()=>{hidePanel();home();netNotice('expired')}
})
async function invitation(seat){
  panelSeat=seat
  panel(false)
  $('roomStatus').textContent=t.preparing
  $('inviteLink').value=''
  $('copyInvite').disabled=$('shareInvite').disabled=true
  $('shareInvite').hidden=!navigator.share
  try{
    const url=await net.invite(seat)
    if(!url||seat!==panelSeat)return
    $('inviteLink').value=url
    $('copyInvite').disabled=$('shareInvite').disabled=false
    $('roomStatus').textContent=net.joined(seat)?t.joined:t.waiting
  }catch{
    if(seat!==panelSeat)return
    $('roomStatus').textContent=t.networkError
    $('retryRoom').hidden=false
  }
}
$('retryRoom').onclick=()=>invitation(panelSeat)
$('copyInvite').onclick=async()=>{
  const input=$('inviteLink')
  try{await navigator.clipboard.writeText(input.value);$('roomStatus').textContent=t.copied}
  catch{input.focus();input.select()}
}
$('shareInvite').onclick=async()=>{
  try{await navigator.share({title:'Krinik-O-Virus',url:$('inviteLink').value})}
  catch(e){if(e.name!=='AbortError')$('copyInvite').click()}
}
$('roomBack').onclick=()=>{
  if(!$('joinBox').hidden){
    net.leave()
    invitationEntry=null
    history.replaceState(history.state,'',location.pathname+location.search)
  }
  panelSeat=null
  hidePanel()
  menuHistory(state)
}
// A link opened in an existing tab can change just the URL fragment.
// Reset the old picker and do not interrupt a match or a host room.
function openInvitation(){
  if(m || state!=='home')return
  const code=location.hash.startsWith('#join=')?location.hash.slice(6):null
  if(code===(invitationEntry?.code??null))return
  if(net.guest())net.leave()
  invitationEntry=code?{code}:null
  panelSeat=null
  if(!code){hidePanel();return}
  // A direct invitation has no preceding in-game menu. Keep the token
  // only in the fragment, never in the state object or the parent URL.
  if(!['guest','guestPlay'].includes(history.state?.kvMenu)){
    const link=location.href
    history.replaceState({kvMenu:'home'},'',location.pathname+location.search)
    history.pushState({kvMenu:'guest'},'',link)
  }
  guestSourceKey=''
  $('guestControl').disabled=false
  $('guestControl').replaceChildren()
  panel(true)
  guestDevices()
}
function guestDevices(){
  const sources=devices(padList())
  if(guestSourceKey===sources.join(',') && $('guestControl').options.length)return
  guestSourceKey=sources.join(',')
  const old=$('guestControl').value
  $('guestControl').replaceChildren(...sources.map(k=>new Option(deviceName(k,t),k)))
  if(sources.includes(old))$('guestControl').value=old
  $('joinMatch').disabled=!sources.length
}
$('joinMatch').onclick=async()=>{
  const entry=invitationEntry
  if(!entry)return
  $('joinMatch').disabled=true
  $('guestControl').disabled=true
  try{
    await net.join(entry.code,$('guestControl').value)
    if(entry===invitationEntry)$('roomStatus').textContent=t.waitStart
  }catch(e){
    if(entry!==invitationEntry)return
    $('roomStatus').textContent=e.status===412?t.buildMismatch:[409,403,410].includes(e.status)?t.expired:t.networkError
    $('joinMatch').disabled=$('guestControl').disabled=false
  }
}
const lobby=createLobby({get:$,read,save,words:()=>t,mode:()=>mode,invite:invitation,joined:net.joined,revoke:net.revoke})
const music=createMusic({get:$,read,save,words:()=>t})
function labels() {
  t=strings[locale]
  syncFullscreen()
  document.documentElement.lang=locale
  document.documentElement.dir=locale==='ar'?'rtl':'ltr'
  // The install window follows the language of the game. Offline has neither.
  document.getElementById('manifest')?.setAttribute('href','site/'+locale+'.webmanifest')
  document.querySelector('meta[name=description]')?.setAttribute('content',t.about)
  const release=new Date(gameBuild.releaseDate).toLocaleDateString(locale,{dateStyle:'long',timeZone:'UTC'})
  $('releaseDate').textContent=(locale==='ru'?'от ':'· ')+release
  for(const el of document.querySelectorAll('[data-t]')) el.textContent=t[el.dataset.t]
  for(const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label',t[el.dataset.label])
  music.render()
  $('locale').textContent=languageNames[locale]
  $('lang').value=locale
  showRate()
  $('quickLang').value=locale
  $('languageCode').textContent=locale.toUpperCase()
  $('quickLang').title=t.language
  music.label()
  showLoudness()
  for(const id of modes){
    $(id).querySelector('strong').textContent=t[modeText[id]]
    $(id).querySelector('span').textContent=t[id+'Hint']
    $(id).querySelector('small').textContent=matchMinutes[id]?matchMinutes[id]+':00':id==='last'?'∞':'★'+matchTargets[id]
  }
  $('ruleName').textContent=t[modeText[mode]]
  $('modeSymbol').innerHTML=modeIcon(mode)
  $('target').hidden=!isRace(mode)
  if(isRace(mode))$('target').value=String(matchTargets[mode])
  $('target').title=t.points
  $('minutes').hidden=!modeSeconds[mode]
  $('minutes').title=t.limitTime
  if(modeSeconds[mode])$('minutes').value=String(matchMinutes[mode])
  $('cancel').title=t.changeMode
  lobby.render()
}
function setLanguage(value){
  locale=value
  save('locale',locale)
  labels()
}
for(const select of [$('lang'),$('quickLang')]){
  for(const [code,name] of Object.entries(languageNames)){
    const option=new Option(name,code)
    option.lang=code
    option.dir=code==='ar'?'rtl':'ltr'
    select.add(option)
  }
  select.onchange=()=>setLanguage(select.value)
}
function showLoudness(){
  const share=Math.round(100*loudness)
  $('soundVolume').value=share
  $('soundPercent').textContent=share?share+'%':t.off
  $('soundVolume').style.setProperty('--progress',share+'%')
}
$('soundVolume').oninput=()=>{loudness=$('soundVolume').value/100;save('soundVolume',$('soundVolume').value);showLoudness()}
// Let the player hear the level that was chosen.
$('soundVolume').onchange=()=>tone(430)

// The native popup lives outside the rotated stage. Choose a side in
// landscape coordinates, then map its near edge back to the viewport.
function placePicker(el){
  if(el?.tagName!=='SELECT' || !CSS.supports('appearance','base-select'))return
  const r=el.getBoundingClientRect()
  const rotated=portrait.matches
  const width=rotated?innerHeight:innerWidth, height=rotated?innerWidth:innerHeight
  const left=rotated?r.top:r.left, right=rotated?r.bottom:r.right
  const top=rotated?height-r.right:r.top, bottom=rotated?height-r.left:r.bottom
  const margin=8,gap=4
  const above=top>height-bottom
  const y=above?top-gap:bottom+gap
  const minWidth=el.classList.contains('teamCell')?54:el.id==='minutes'||el.id==='target'?98:160
  const size=Math.min(width-2*margin,Math.max(minWidth,right-left))
  const x=clamp((left+right-size)/2,margin,width-size-margin)
  const space=(above?y:height-y)-margin
  el.style.setProperty('--picker-x',(rotated?height-y:x)+'px')
  el.style.setProperty('--picker-y',(rotated?x:y)+'px')
  el.style.setProperty('--picker-width',size+'px')
  el.style.setProperty('--picker-height',Math.min(260,space)+'px')
  el.style.setProperty('--picker-angle',rotated?'90deg':'0deg')
  el.style.setProperty('--picker-shift',above?'-100%':'0%')
}
for(const type of ['pointerdown','focusin','keydown'])
  document.addEventListener(type,e=>placePicker(e.target),true)
// Focus may be inside the top-layer popup during a rotation.
window.addEventListener('resize',()=>placePicker(document.activeElement?.closest('select')))
const stillMenu=matchMedia('(prefers-reduced-motion: reduce)')
let menuTime=0,roomTickAt=0,density
// Both clients draw from the room seed without advancing any simulation stream.
// The same seed also survives reshaping the local briefing. Cache by image,
// since a rematch can keep the viewport size while changing the background.
// [TESTED: 2026-12-29 · tests/battle-art-browser.mjs, testcases/reports/2026-12-29_210.md]
const battleArt=Array.from($('battleArt').children)
for(const image of battleArt)image.addEventListener('load',()=>{
  if(m && battleImage===image){
    bg=backdrop(field.width,field.height,false,image)
    drawMatch()
  }
})
function resize() {
  cancelGesture()
  density=window.devicePixelRatio
  const dpr=Math.min(window.devicePixelRatio || 1,2,2000/Math.max(1,field.clientWidth))
  const w=Math.max(1,Math.round(field.clientWidth*dpr))
  const h=Math.max(1,Math.round(field.clientHeight*dpr))
  const image=m?battleImage:null
  if(field.width===w && field.height===h && backgroundMode===image)return
  backgroundMode=image
  field.width=w
  field.height=h
  bg=backdrop(field.width,field.height,!m,image)
  // Until START an offline field can still take the new shape of the screen.
  if(state==='brief' && reshape)reshape()
  else if(m){
    // Fullscreen and rotation change the shape of the screen in the middle of
    // a match. The field follows. Only a room keeps the shape it was made in.
    if(!net.active()){
      const old=[m.w,m.h]
      reshapeField(m,...fieldSize())
      for(const c of cursors.values()){c.x*=m.w/old[0];c.y*=m.h/old[1]}
    }
    drawMatch()
  }
  else paintMenu(ctx,bg,menuTime)
  return true
}
// Derive the transform for every frame. A rematch can bring a field of
// another shape without any change in the size of the canvas.
let displayedLens
function drawMatch(phase=1,scene=m,background=bg){
  const view=fitField(scene,field.width,field.height)
  const blasts=blastsOf(scene,phase),jolt=blastShake(scene,blasts)
  if(jolt){
    const {zoom,x,y}=jolt,{width,height}=field
    ctx.setTransform(zoom,0,0,zoom,x*view.scale-(zoom-1)*width/2,y*view.scale-(zoom-1)*height/2)
    ctx.transform(view.scale,0,0,view.scale,view.x,view.y)
  }else ctx.setTransform(view.scale,0,0,view.scale,view.x,view.y)
  paint(ctx,scene,background,cursors.values(),previews(),view,phase)
  displayedLens=paintBlasts(ctx,scene,blasts)
}
// The first field is painted before the rules enter. Let the CSS animation
// finish before preparing additional pictures, one scene per frame.
let rehearsed=LOUD_MOMENTS,briefEntrance
const rehearse=()=>{rehearsed=0}
function rehearseOne(){
  // Without boosts only the death rings differ per colony. The first two
  // passes also cover a fresh and a fading growth site.
  if(!m || document.hidden || rehearsed>=(m.boosts?LOUD_MOMENTS:m.players.length))return
  if(state==='brief'&&briefEntrance?.playState==='running')return
  if(!rehearsed&&m.boosts)prepareBlasts()
  drawMatch(1,loudMoment(m,rehearsed++))
  drawMatch()
}
new ResizeObserver(resize).observe(field)
// A driver reset or a full memory takes the graphics process away from the
// browser. Every canvas is blank afterwards, so draw all pictures again. Each
// canvas has an event of its own. The small ones follow when all are back.
let healing
document.addEventListener('contextrestored',e=>{
  if(e.target===field){
    forgetPictures()
    prepareTexture()
    backgroundMode=undefined
    resize()
    if(m)rehearse()
  }
  clearTimeout(healing)
  healing=setTimeout(()=>{
    for(const el of document.querySelectorAll('canvas'))delete el.phase
    if(state==='help')redrawLesson()
    if(m)hud()
  },60)
},true)

function focus(el) {
  document.querySelector('.pad')?.classList.remove('pad')
  if(padUse) { el.classList.add('pad'); el.focus() }
}
// Menu navigation only stores screen names. Invitation fragments have
// their own lifecycle. Never replay a match or confirm a seat on Forward.
const menuDepth={home:0,choose:1,setup:2,preferences:1,benchmark:2,library:2,author:1,help:1,invite:3,guest:1,guestPlay:2}
let restoring=false
function menuHistory(next){
  if(restoring)return
  const prior=history.state?.kvMenu
  if(location.hash){
    if(next==='play' && prior==='guest')history.pushState({kvMenu:'guestPlay'},'')
    return
  }
  // Back from play consumed the roster entry to pause. Restore it on
  // resume so repeated pauses cannot walk back out of the game.
  if(next==='play' && prior==='choose')next='setup'
  if(!Object.hasOwn(menuDepth,next))return
  if(prior===next)return
  const delta=menuDepth[next]-(menuDepth[prior]??0)
  if(delta<0)history.go(delta)
  else if(delta>0)history.pushState(next==='invite'?{kvMenu:next,seat:panelSeat}:{kvMenu:next},'')
  else history.replaceState({kvMenu:next},'')
}
function backAction(){
  if(startingRoom)return
  if(dismissHint()||report?.back())return
  if(!$('roomPanel').hidden)return $('roomBack').click()
  if(state==='setup')return $('cancel').click()
  if(state==='library')return $('closeMusic').click()
  if(state==='benchmark')return bench.back()
  if(state==='play'||state==='pause')return pause()
  if(state==='brief'){
    if(!$('back').hidden)$('back').click()
    else if(!net.active())history.back()
    return
  }
  if(state!=='home')home()
}
window.addEventListener('popstate',event=>{
  const target=event.state?.kvMenu
  if(!Object.hasOwn(menuDepth,target))return
  if(startingRoom){history.pushState({kvMenu:'setup'},'');return}
  if(location.hash && !m){openInvitation();return}
  if(m){
    // Keep the entry that owns the results when Back closes a nested view.
    // This restores setup for local play and guestPlay for a shared link.
    if(dismissHint()||report?.back()){menuHistory('play');return}
    if((target==='setup'||target==='guestPlay') && state==='pause')pause()
    else if(state==='play')pause()
    else if(state==='brief' && !$('back').hidden)$('back').click()
    else if(state==='brief'){
      // Do not start a match on Back. Before local kickoff the roster
      // is still editable. A shared briefing stays under room control.
      if(!net.active()){
        m=null
        cursors.clear()
        show('setup')
        resize()
      }else if(net.guest())home()
      else menuHistory('setup')
    }else home()
    return
  }
  restoring=true
  try{
    if(!$('roomPanel').hidden)$('roomBack').click()
    if(target===state)return
    if(target==='home')home()
    else if(target==='invite'){
      // Reuse the host's cached ticket. Forward must not create a room.
      const seat=event.state.seat
      if(state!=='setup'||$('slot'+seat)?.value!=='guest'){history.back();return}
      if(net.hasInvite(seat))invitation(seat)
      else{
        panelSeat=seat
        panel(false)
        $('inviteLink').value=''
        $('copyInvite').disabled=$('shareInvite').disabled=true
        $('retryRoom').hidden=false
      }
    }else if(target!=='guest'&&target!=='guestPlay')show(target)
  }finally{restoring=false}
})

// Browser edge gestures normally produce popstate. In a standalone view
// also accept a horizontal drag from the leading edge of the landscape stage.
// Native navigation cancels the touch. Leave fields and list gestures alone.
let edgeTouch
window.addEventListener('touchstart',event=>{
  edgeTouch=null
  if(event.touches.length!==1 || state==='play' || event.target.closest('input,select,.scrollPane,button,a,#player,[role=slider]'))return
  const {clientX,clientY}=event.touches[0]
  const x=portrait.matches?clientY:clientX
  const rtl=document.documentElement.dir==='rtl'
  if((rtl?$('stage').clientWidth-x:x)<=26)edgeTouch={clientX,clientY,rtl,state}
},{passive:true})
// Once an edge drag is horizontal, suppress inertial scrolling. Otherwise
// Chromium can consume the first tap on the newly revealed menu.
window.addEventListener('touchmove',event=>{
  if(!edgeTouch||!event.cancelable)return
  const dx=event.touches[0].clientX-edgeTouch.clientX
  const dy=event.touches[0].clientY-edgeTouch.clientY
  if(Math.abs(portrait.matches?dy:dx)>Math.abs(portrait.matches?dx:dy))event.preventDefault()
},{passive:false})
window.addEventListener('touchcancel',()=>{edgeTouch=null})
window.addEventListener('touchend',event=>{
  const start=edgeTouch
  edgeTouch=null
  if(!start||start.state!==state||event.touches.length)return
  const dx=event.changedTouches[0].clientX-start.clientX
  const dy=event.changedTouches[0].clientY-start.clientY
  const forward=(portrait.matches?dy:dx)*(start.rtl?-1:1)
  if(forward<=64 || forward<=2*Math.abs(portrait.matches?dx:dy))return
  // Edge navigation follows browser Back. Escape and the controller
  // pause button can still toggle pause without leaving the match.
  if(state==='pause')$('back').click()
  else backAction()
},{passive:true})

let report
function show(next) {
  if(state==='benchmark'&&next!==state)bench.close()
  report?.destroy()
  report=null
  dismissHint()
  menuHistory(next)
  cancelGesture()
  // Freeze the committed positions after cancelling any lifted flag.
  if(next==='pause'){drawMatch();hud()}
  if(next==='setup')lobby.sync(padList(),preferred)
  $('action').disabled=false
  $('action').hidden=false
  $('reconnect').hidden=true
  state=next
  $('stage').dataset.state=state
  $('stage').classList.toggle('active',!!m)
  $('home').hidden=$('home').inert=!!m
  $('hud').hidden=!m
  $('boostList').hidden=!m?.boosts
  if(!m)$('boostList').replaceChildren()
  $('pause').hidden=state!=='play'
  $('overlay').hidden=['play','home','choose','setup','preferences','library','benchmark'].includes(state)
  $('intro').hidden=state!=='home'
  $('quickLanguage').hidden=state!=='home' && state!=='preferences'
  $('choose').hidden=state!=='choose'
  $('setup').hidden=state!=='setup'
  $('preferences').hidden=state!=='preferences'
  $('benchmark').hidden=state!=='benchmark'
  $('library').hidden=state!=='library'
  music.show(state)
  $('home').inert=$('hud').inert=!$('overlay').hidden
  if (!$('overlay').hidden) {
    const help=state==='help',brief=state==='brief',author=state==='author'
    $('heading').textContent=author?t.authorName:state==='result'?t.teamWin+' '+m.winner:t[state]
    $('authorCard').hidden=!author
    $('action').textContent=t[help?'ok':state==='pause'?'resume':'again']
    $('action').hidden=author || net.active() && state!=='pause' && !brief
    $('rules').hidden=!help
    $('back').hidden=help||brief||author
    $('stats').hidden=help||brief||author
    $('modeRules').hidden=!brief
    if(help)helpPage(false)
    if(brief){
      const seconds=m.limitSeconds
      $('heading').textContent=t[modeText[m.mode]]
      $('ruleIcon').innerHTML=modeIcon(m.mode)
      $('winRule').textContent=modeInfo(t,m.mode,m.objective?.target)
      $('controlRule').textContent=seconds?t.limitTime+' '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):''
      if(net.guest())$('controlRule').textContent+=(seconds?' · ':'')+t.boosts+(m.boosts?' ✓':' ×')
      $('readyState').textContent=''
      $('action').textContent=t.confirm
    }else if(!help&&!author){
      scoreboard()
      if(state!=='pause')report=openResults(m,t,t[modeText[m.mode]],personName,teamNumber)
    }
    const first=author?$('closeAuthor'):$('action').hidden?$('back'):$('action')
    if(padUse)focus(first)
    else first.focus({preventScroll:true})
  } else if(state==='benchmark'){
    bench.open()
  } else if(state==='choose'){
    modePress=null
    document.querySelector('.pad')?.classList.remove('pad')
    $('choose').focus({preventScroll:true})
  } else if(!m) focus($(state==='home'?'play':state==='setup'?'begin':state==='library'?'musicVolume':'lang'))
  lastTime=performance.now()
}
function personName(p){
  return (p.role==='ai'?t.cpu:p.role==='guest'?t.guest:t.player)+' '+(p.seat+1)
}
// Diagnostic witness at a shared pause. Never send the unit array.
async function refreshSnapshot(){
  const match=m
  const panel=$('stats')
  const tick=m.ticks
  delete panel.dataset.check
  const data=JSON.stringify([tick,m.mode,m.limitSeconds,m.sites,m.boosts,m.sightings,m.objective,
    m.objective?.carrier?m.units.indexOf(m.objective.carrier):null,
    m.hunt?m.units.indexOf(m.hunt.queen):null,
    m.players.map(p=>[p.count,p.born,p.kills,p.flags,p.level,p.temper,p.nextBot,p.turns,p.plan?.situation,p.plan?.feelings,p.streak,p.longest,p.huntScore]),
    m.units.map(u=>[u.team,u.x,u.y,u.vx,u.vy,u.noiseX,u.noiseY,u.spentAt])])
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))
  if(m===match && m.ticks===tick && state==='pause'){
    panel.dataset.check=Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
    panel.dataset.tick=tick
  }
}
// One block per team. Its colonies stand together and the value that decides
// the match stands once, on the right. The winners come first, with a crown
// and a soft golden light. The pause menu shows the same table without them.
// [TESTED: 2026-12-29 · tests/results-browser.mjs, testcases/reports/2026-12-29_200.md]
const CROWN='<svg viewBox="0 0 24 20" aria-hidden="true"><path d="'+crownPath(12,10,1)+'"/></svg>'
function scoreboard(){
  const stats=$('stats')
  const teams=new Map()
  for(const p of m.players)teams.set(p.team,[...teams.get(p.team)??[],p])
  const totals=standings(m)
  const allied=[...teams.values()].some(list=>list.length>1)
  const finished=m.winner!==null
  const deathmatchTotal=finished&&m.mode==='last'
  // A solo deathmatch has no separate team score. Its highlighted total
  // belongs in the Born column, before Kills and Lost, without a duplicate.
  const bornFirst=deathmatchTotal&&!allied
  stats.classList.toggle('bornFirst',bornFirst)
  const born=p=>m.history.totalBorn(p)
  // Survival of the colony or its size decides two of the modes.
  const byCount=m.mode==='last'||m.mode==='growth'
  // Two runs can differ by a few hundredths. Show them when a tenth would hide
  // who lasted longer.
  const runs=[...totals.values()]
  const close=runs.some((a,i)=>runs.some((b,j)=>j>i&&a!==b&&(a*STEP).toFixed(1)===(b*STEP).toFixed(1)))
  const seconds=value=>(value*STEP).toFixed(close?2:1)+t.seconds
  const show=m.mode==='survival'?seconds:String
  const separatePopulation=allied||!(finished?deathmatchTotal:byCount)
  const population=finished?[t.born,born]:[t.total,p=>p.count]
  const columns=[
    ...(separatePopulation?[population]:[]),
    [t.kills,p=>p.kills],
    ...(finished?[[t.lost,p=>m.history.totalLost(p)]]:[]),
    // Allies share one score in the objective modes. Elsewhere show each part.
    ...(allied&&!byCount&&!m.objective?[[m.mode==='survival'?t.bestRun:t.points,p=>show(metric(m,p))]]:[])
  ]
  // Deathmatch is won by survival. The crown always follows the engine,
  // even when an eliminated colony produced more viruses than the winner.
  const result=team=>deathmatchTotal?teams.get(team).reduce((sum,p)=>sum+born(p),0):totals.get(team)
  const order=[...teams.keys()]
  if(m.winner!==null)order.sort((a,b)=>(b===m.winner)-(a===m.winner)||result(b)-result(a)||a-b)
  const cell=(text,className='')=>{
    const el=document.createElement('span')
    el.className=className
    el.textContent=text
    el.setAttribute('role','cell')
    return el
  }
  const head=document.createElement('div')
  head.className='statHead'
  head.setAttribute('role','row')
  // With allies the same value can stand twice, for a colony and its team.
  const unit=deathmatchTotal?t.born:byCount?t.total:m.mode==='survival'?t.bestRun:t.points
  function appendStats(line,values,total){
    if(total)values[bornFirst?'unshift':'push'](total)
    line.append(...values)
  }
  head.append(cell(''),cell(''),cell(t.player,'statName'))
  appendStats(head,columns.map(([label])=>cell(label)),cell(columns.some(([label])=>label===unit)?t.team:unit,'statResult'))
  for(const el of head.children)el.setAttribute('role','columnheader')
  head.children[0].setAttribute('aria-label',t.win)
  head.children[1].setAttribute('aria-label',t.team)
  stats.setAttribute('role','table')
  stats.setAttribute('aria-label',t.teamResult)
  stats.style.setProperty('--columns',columns.length)
  stats.dataset.seats=m.players.length
  stats.replaceChildren(head,...order.map(team=>{
    const row=document.createElement('div'),list=teams.get(team),won=team===m.winner
    row.className='statTeam'+(won?' winner':'')
    row.dataset.team=team
    row.setAttribute('role','rowgroup')
    row.style.setProperty('--unit',palette[list[0].color-1])
    row.style.setProperty('--rows',list.length)
    const crown=cell('','statCrown'),badge=cell('','sideNumber'),total=cell(show(result(team)),'statResult')
    if(won){crown.innerHTML=CROWN;crown.title=t.win;crown.setAttribute('aria-label',t.win)}
    badge.innerHTML=teamNumber(team)
    badge.title=t.team+' '+team
    // The first line of a team also holds what the whole team shares.
    for(const el of [crown,badge,total])el.setAttribute('aria-rowspan',list.length)
    row.append(...list.map((p,i)=>{
      const line=document.createElement('div')
      line.setAttribute('role','row')
      const name=cell(personName(p),'statName'+(p.count?'':' fallen'))
      name.dataset.colony=p.id
      name.style.setProperty('--unit',palette[p.color-1])
      line.append(...i?[]:[crown,badge],name)
      appendStats(line,columns.map(([,value])=>cell(value(p))),i?null:total)
      return line
    }))
    return row
  }))
}
const teamNumber=team=>'<svg viewBox="0 0 16 16" role="img"><title>'+team+'</title><path d="'+teamDigits[team-1]+'"/></svg>'
const scoreMeters=new Map()
function setupHud(){
  $('hud').replaceChildren()
  scoreMeters.clear()
  $('boostList').replaceChildren()
  if(m.boosts)for(const player of m.players){
    const row=document.createElement('ul')
    row.style.setProperty('--unit',palette[player.color-1])
    row.setAttribute('aria-label',personName(player))
    $('boostList').append(row)
  }
  $('hud').dataset.boosts=String(!!m.boosts)
  $('hud').dataset.seats=m.players.length
  $('hud').dataset.mode=m.mode
  const teams=new Map()
  for(const [i,p] of m.players.entries()){
    if(!teams.has(p.team)){
      const group=document.createElement('div')
      group.className='hudTeam'
      group.dataset.team=p.team
      group.style.setProperty('--unit',palette[p.color-1])
      teams.set(p.team,group)
    }
    const el=document.createElement('div')
    el.className='count'+(p.control?' local':'')
    el.style.setProperty('--unit',palette[p.color-1])
    el.title=personName(p)+' · '+t.team+' '+p.team
    const number=document.createElement('span')
    number.className='sideNumber'
    number.innerHTML=teamNumber(p.team)
    const tag=document.createElement('span')
    tag.className='seatName'
    tag.textContent=m.players.length<=2?personName(p):''
    const count=document.createElement('b')
    count.title=t.total
    count.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="M10 1v3m0 12v3M1 10h3m12 0h3M4 4l2 2m8 8 2 2M4 16l2-2m8-8 2-2"/></svg>'
    const live=document.createElement('span')
    live.id=i===0?'mine':i===1?'theirs':'colony'+i
    count.append(live)
    const losses=document.createElement('span')
    losses.className='casualties'
    losses.title=t.kills
    losses.innerHTML=icon('kills')
    const kills=document.createElement('span')
    kills.id='kills'+i
    losses.append(kills)
    if(m.mode==='time'||m.mode==='survival'||m.hunt){
      const points=document.createElement('span')
      points.id='points'+i
      points.className='tallyPoints'
      points.title=t.points
      const slot=m.mode==='survival'?document.createElement('span'):losses
      if(slot!==losses){slot.className='runTime';losses.append(slot)}
      slot.append(points)
      if(m.mode==='survival')slot.insertAdjacentHTML('beforeend',
        '<svg class="overgrown" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 1h5.6L15 5.2v5.6L10.8 15H5.2L1 10.8V5.2z"/><path d="M5 8h6"/></svg>')
    }
    el.append(number,count,losses)
    teams.get(p.team).append(el)
  }
  const left=document.createElement('div'),right=document.createElement('div')
  left.className=right.className='hudSide'
  const clock=document.createElement('div')
  clock.id='clock'
  $('hud').dataset.teams=teams.size
  $('hud').append(left,clock,right)
  // Keep allied seats together. With three teams, put the pair of
  // allies on its own side instead of grouping three seats on one side.
  for(const [id,group] of teams){
    const firstSide=teams.size===3 && m.players.length===4
      ?group.childElementCount===2:left.childElementCount<Math.ceil(teams.size/2)
    ;(firstSide?left:right).append(group)
    if(m.objective){
      const meter=document.createElement('div')
      meter.className='teamMeter'
      meter.innerHTML='<i><em></em></i><strong></strong><small></small>'
      meter.setAttribute('role','progressbar')
      meter.setAttribute('aria-label',t.team+' '+id+' · '+t.points)
      meter.setAttribute('aria-valuemax',m.objective.target)
      meter.dataset.team=id
      scoreMeters.set(id,meter)
      group.append(meter)
    }
  }
}
// Rebuilds an offline match that is still waiting for START.
let reshape=null
function beginMatch(roster,seed,w,h,rule,withBoosts,minutes,target){
  reshape=null
  const draw=randomSource(Math.imul(seed,0x45d9f3b))()
  battleImage=battleArt[Math.floor(draw*battleArt.length)]
  m=createMatch(w,h,seed,rule,true,3,3,roster,withBoosts,minutes,target)
  m.history=new MatchHistory(m)
  cursors=new Map()
  for(const p of m.players)if(p.control?.startsWith('pad')){
    cursors.set(p.id,{x:w/2,y:h/2,color:p.color})
  }
  setupHud()
  listen=createEars()
  if(m.boosts)loadSounds()
  accumulator=0
  rehearse()
  if(!resize())drawMatch()
  show('brief')
  // Measure the live HUD only after it has a layout. Its first overlap
  // decision stays on screen for the entire briefing.
  hud()
  briefEntrance=$('overlay').querySelector('.panel').getAnimations?.().find(a=>a.animationName==='panelIn')
}
// Every field has the same area. Its shape follows the screen.
function fieldSize(){
  const ratio=field.clientWidth/field.clientHeight
  const h=Math.round(Math.sqrt(1000000/ratio))
  return [Math.round(h*ratio),h]
}
let startingRoom=false
function start() {
  if(startingRoom)return
  lobby.sync(padList())
  if($('begin').disabled)return
  const roster=lobby.roster()
  if(roster.some(p=>p.role==='guest')){
    // The relay is committing this exact roster. Freeze all input paths
    // until the host receives the briefing or can retry after a failure.
    startingRoom=true
    $('setup').inert=true
    $('begin').disabled=true
    $('boosts').disabled=$('minutes').disabled=true
    net.start(roster,...fieldSize(),mode,boosts,matchMinutes[mode],matchTargets[mode]).catch(error=>{
      lobby.render()
      netNotice(['boostsUnavailable','defaultTimeOnly','objectivesUnavailable'].includes(error.code)?error.code:'networkError')
    }).finally(()=>{
      startingRoom=false
      $('setup').inert=false
      $('boosts').disabled=$('minutes').disabled=false
    })
  }else{
    const seed=Date.now()
    const begin=()=>{
      beginMatch(roster,seed,...fieldSize(),mode,boosts,matchMinutes[mode],matchTargets[mode])
      reshape=begin
    }
    begin()
  }
}
function home(){
  const fromAuthor=state==='author'
  if(invitationEntry){
    if(location.hash==='#join='+invitationEntry.code)history.replaceState(history.state,'',location.pathname+location.search)
    invitationEntry=null
  }
  net.leave();netNotice('');m=null;cursors.clear();show('home');resize()
  // A fragment may have arrived while a dialog or a game owned the screen.
  openInvitation()
  if(invitationEntry)return
  if(fromAuthor){
    if(padUse)focus($('author'))
    else $('author').focus({preventScroll:true})
  }
}
function pause(){
  if(net.active()){
    if(state==='play'||(state==='pause'&&!$('action').disabled))net.pause()
    return
  }
  if(state==='play')show('pause')
  else if(state==='pause'&&!$('action').disabled)show('play')
}
$('play').onclick=()=>show('choose')
$('modeBack').onclick=home
$('settings').onclick=()=>show('preferences')
const bench=createBenchmark({get:$,words:()=>t,field,fieldSize,rate:displayRate,draw:drawMatch,
  focus,leave:()=>show('preferences'),menu:home,restore:()=>{
    ctx.resetTransform()
    displayedLens=null
    paintMenu(ctx,bg,menuTime)
  }})
$('benchSettings').onclick=()=>show('benchmark')
$('musicSettings').onclick=()=>show('library')
$('closeMusic').onclick=()=>show('preferences')
$('cancel').onclick=()=>show('choose')
$('done').onclick=home
$('begin').onclick=start
$('pause').onclick=pause
$('help').onclick=()=>show('help')
$('author').onclick=()=>show('author')
$('closeAuthor').onclick=home
$('overlay').onclick=e=>{if(state==='author'&&e.target===$('overlay'))home()}
$('action').onclick=()=>{
  if(state==='brief'){
    tone(220,560,.24)
    if(!net.active())return show('play')
    $('action').disabled=true
    net.confirm().catch(()=>{
      $('action').disabled=false
      $('readyState').textContent=t.networkError
    })
    return
  }
  if(state==='help')home()
  else if(state==='pause')pause()
  else start()
}
$('back').onclick=home
document.addEventListener('visibilitychange',()=>{
  displayRate.restart()
  if(document.hidden && state==='play')pause()
})

// The list shows what a colony carries. It survives pause and replay. Each badge is keyed by colony
// and kind, with one simulation-clock ring even after a repeat pickup.
function showBoosts(){
  const list=$('boostList')
  const effects=m.boosts.effects
  for(const player of m.players){
    const row=list.children[player.id]
    for(let i=row.children.length-1;i>=0;i--){
      const badge=row.children[i]
      if(!player.count || !effects[player.id][badge.dataset.kind])badge.remove()
    }
    if(!player.count)continue
    for(const effect of Object.values(effects[player.id])){
      const {kind,owner,until,from}=effect
      if(isInstant(kind))continue
      const id='effect-'+owner+'-'+kind
      let badge=$(id)
      if(!badge){
        badge=document.createElement('li')
        badge.className='boostStatus'
        badge.id=id
        badge.dataset.kind=kind
        badge.dataset.owner=owner
        badge.innerHTML='<div><canvas width="80" height="80" aria-hidden="true"></canvas></div><span></span>'
        row.append(badge)
      }
      const left=until-m.ticks
      const value=Math.ceil(left*STEP)+' '+t.seconds
      if(badge.lastChild.textContent!==value){
        badge.lastChild.textContent=value
        badge.setAttribute('aria-label',personName(player)+' · '+t[kind]+' · '+value)
      }
      badge.style.setProperty('--remaining',left/(until-from)+'turn')
      drawBoostCanvas(badge.firstChild.firstChild,kind,(m.ticks-from)*STEP)
    }
  }
}
function hud() {
  const timed=!!m.limitSeconds
  if(m.boosts)showBoosts()
  function set(id,val){if($(id).textContent!==String(val)) $(id).textContent=val}
  for(const p of m.players){
    const id=p.id===0?'mine':p.id===1?'theirs':'colony'+p.id
    set(id,p.count)
    set('kills'+p.id,p.kills)
    if(m.mode==='time')set('points'+p.id,'★'+score(p))
    if(m.hunt){
      const active=m.hunt.queen?.team===p.id
      const counter=$(id).closest('.count')
      if(counter.classList.contains('hunter')!==active){
        counter.classList.toggle('hunter',active)
        counter.title=personName(p)+' · '+t.team+' '+p.team+(active?' · '+t.hunter+' · '+t.queen:'')
      }
      const points=$('points'+p.id),shown=(active?'crown':'star')+p.huntScore
      if(points.dataset.shown!==shown){
        points.dataset.shown=shown
        points.innerHTML=(active?CROWN:'★')+p.huntScore
      }
    }
    if(m.mode==='survival'){
      set('points'+p.id,Math.floor(p.longest*STEP))
      // Past the limit the time stands still until the colony shrinks.
      $(id).closest('.count').classList.toggle('tooMany',p.count>SMALL_LIMIT)
    }
    $(id).closest('.count').classList.toggle('out',!p.count)
  }
  for(const [id,meter] of scoreMeters){
    const {scores,rates,gains,losses}=m.objective
    const value=scores[id],rate=rates[id]
    const amount=value+(gains[id]-losses[id]/DECAY_SECONDS)/TICKS_PER_SECOND
    meter.firstChild.firstChild.style.transform='scaleX('+clamp(amount/m.objective.target,0,1)+')'
    const number=meter.children[1],speed=meter.children[2]
    if(number.textContent!==String(value)){
      number.textContent=value
      meter.setAttribute('aria-valuenow',value)
    }
    // The carrying team shows the white flag itself, an owner the letters of
    // the zones that pay it. A disputed zone pays nobody and costs nothing.
    const owned=m.objective.points?.filter(p=>p.team===Number(id))
    const zones=owned?.filter(p=>!p.shared).map(p=>p.name).join('')
    const label=rate?zones??'flag':value&&!owned?.length?'−':''
    if(speed.dataset.shown!==label){
      speed.dataset.shown=label
      if(label==='flag')speed.innerHTML='<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M2 13V1.5"/><path d="M2 2c3-1.4 5 1.2 8.6 0v5.4C7 8.6 5 6 2 7.4z"/></svg>'
      else speed.textContent=label
    }
  }
  const sec=timed?Math.ceil(m.limitSeconds-m.ticks*STEP):Math.floor(m.ticks*STEP)
  set('clock',Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'))
  // Measure only after the clock has text and its final height.
  if(veilSeen.m!==m || m.ticks<veilSeen.ticks || m.ticks-veilSeen.ticks>=VEIL_TICKS){veilSeen={m,ticks:m.ticks};veilScore()}
}
// Let the game show through the score and the active boosts. A whole block
// fades while viruses or flags are under any part of it.
// [TESTED: 2026-12-29 · tests/overlap-browser.mjs, testcases/reports/2026-12-29_200.md]
const VEIL_TICKS=6
let veilSeen={}
// The turning cloth narrows, but the pole remains a target throughout.
function flagBounds(q,width,height){
  const f=flagGeometry(q,m,width,height),side=flagSide(q)??f.side
  return {l:f.x+Math.min(-4,34*side),r:f.x+Math.max(4,34*side),y:f.y}
}
function veilScore(){
  const {width,height}=fitField(m,field.clientWidth,field.clientHeight)
  // Use the drawn place and direction. Near the top a flag stands lower.
  const poles=[...m.players.flatMap(p=>p.flags),m.objective?.flag].filter(Boolean).map(q=>flagBounds(q,width,height))
  const blocks=[...$('hud').querySelectorAll('.hudTeam,#clock')].map(el=>[el,[el,...el.querySelectorAll('.teamMeter')]])
  if(m.boosts)for(const row of $('boostList').children)blocks.push([row,[...row.children]])
  for(const [el,parts] of blocks){
    const boxes=parts.map(part=>{
      const r=part.getBoundingClientRect()
      const a=position({clientX:r.left,clientY:r.top}),b=position({clientX:r.right,clientY:r.bottom})
      return {l:Math.min(a.x,b.x),r:Math.max(a.x,b.x),t:Math.min(a.y,b.y),b:Math.max(a.y,b.y)}
    })
    // A virus is about nine units wide on each side, a flag stands 40 high.
    const hidden=boxes.some(z=>
      poles.some(f=>f.r>z.l && f.l<z.r && f.y>z.t && f.y-40<z.b) ||
      m.units.some(u=>u.x>z.l-9 && u.x<z.r+9 && u.y>z.t-9 && u.y<z.b+9))
    el.classList.toggle('veiled',hidden)
  }
}
function hasControl(id){
  return m?.players.find(p=>p.control===id && p.count>0)
}
function moveCursor(player,dx,dy,dt){
  if(!cursors.has(player.id))cursors.set(player.id,{x:m.w/2,y:m.h/2,color:player.color})
  const cursor=cursors.get(player.id)
  cursor.x=clamp(cursor.x+dx*dt*480,0,m.w)
  cursor.y=clamp(cursor.y+dy*dt*480,0,m.h)
  return cursor
}
// A deliberate drag picks up immediately. A quiet press lifts the pole
// after a short delay, so an ordinary tap can still remove it.
const HOLD_MS=140,DRAG_PX=6,ROOM_MOVE_MS=200
const gestures=new Map()
function activeGesture(user){
  for(const g of gestures.values())if(g.user.id===user.id)return true
  return false
}
function heldFlag(g){
  // A replay can replace every object in the match while a pointer is down.
  const flags=m.players[g.user.id].flags
  if(flags.includes(g.source))return g.source
  return flags.find(f=>!g.others.some(q=>q.x===f.x&&q.y===f.y))
}
function previews(){
  if(!gestures.size)return null
  const views=[]
  for(const g of gestures.values())if(g.held){
    const source=heldFlag(g)
    if(source)views.push({...g.point,source,color:g.user.color})
  }
  return views
}
function lift(g){
  if(g.held)return
  g.held=true
  clearTimeout(g.timer)
  tone(370,570,.09)
}
function sendDrag(g,final=false){
  // Coalesce fast pointer events. Never drop the last position on release.
  if(g.sent.x===g.point.x && g.sent.y===g.point.y)return
  if(!final && (g.pending || performance.now()<g.nextSend))return
  g.pending=true
  g.nextSend=performance.now()+ROOM_MOVE_MS
  net.order(g.user,'move',g.sent,g.point).finally(()=>{g.pending=false})
  g.sent=g.point
}
function dragTo(g,end){
  if(!validFlagMove(m,g.others,null,end))return false
  if(!net.active() && !moveFlag(m,g.user.id,g.source,end))return false
  g.point=end
  return true
}
function cancelGesture(id,commit=false){
  if(id===undefined){
    for(const key of gestures.keys())cancelGesture(key)
    return
  }
  const gesture=gestures.get(id)
  if(!gesture)return
  // A paused room already froze its command stream at the last accepted sample.
  if(!commit && gesture.moved && m && !net.isPaused() && m.winner===null){
    if(dragTo(gesture,gesture.origin) && net.active())sendDrag(gesture,true)
  }
  clearTimeout(gesture.timer)
  gestures.delete(id)
  if(field.hasPointerCapture(id))field.releasePointerCapture(id)
}
function flagAt(user,p,touch) {
  const {width,height,scale}=fitField(m,field.clientWidth,field.clientHeight)
  let best=Infinity, hit
  for(const q of user.flags) {
    const f=flagBounds(q,width,height)
    const dx=p.x-q.x,dy=p.y-f.y
    const base=Math.hypot(p.x-q.x,p.y-q.y)*scale
    const shape=Math.hypot(p.x-clamp(p.x,f.l,f.r),dy-clamp(dy,-42,0))*scale
    const distance=touch ? Math.min(base,Math.hypot(dx,dy)*scale,shape+13) :
      (shape===0 ? 0 : base)
    if(distance<best && distance<=(touch?36:Math.max(26*scale,21))) {
      best=distance; hit=q
    }
  }
  return hit
}
function command(user,p,hit=flagAt(user,p,false)) {
  if(state!=='play' || activeGesture(user)) return
  let action
  // The margin around a refitted field is not part of the match.
  if(!hit && !(p.x>=0 && p.y>=0 && p.x<=m.w && p.y<=m.h))action='invalid'
  else if(net.active()){
    action=hit?'remove':user.flags.length>=10?'limit':'add'
    if(action!=='limit')net.order(user,action,hit??p)
  }else action=flag(m,user.id,hit??p,0)
  if (action==='add') tone(540,980)
  else if(action==='remove') tone(470,195)
  else tone(145,84)
  hud()
}
function position(e) {
  const box=field.getBoundingClientRect()
  const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height
  const [across,down]=portrait.matches?[y,1-x]:[x,y]
  const width=field.clientWidth,height=field.clientHeight
  const view=fitField(m,width,height)
  const p=displayedLens?blastPoint(displayedLens,across*field.width,down*field.height):
    {x:(across*width-view.x)/view.scale,y:(down*height-view.y)/view.scale}
  // Without visible margins the field reaches every edge of the screen.
  return view.margins?p:{x:clamp(p.x,0,m.w),y:clamp(p.y,0,m.h)}
}
field.oncontextmenu=e=>e.preventDefault()
// Mark the canvas as a click target so mobile Chromium keeps nearby
// taps on the field. The pointer handlers below own the flag gesture.
field.onclick=e=>e.preventDefault()
field.onpointerdown=e=>{
  const removeOnly=e.pointerType==='mouse'&&e.button===2
  if(state!=='play'||(e.button!==0&&!removeOnly))return
  const user=hasControl(e.pointerType==='mouse'?'mouse':'touch')
  if(!user||activeGesture(user))return
  const p=position(e)
  const hit=flagAt(user,p,e.pointerType!=='mouse')
  // A secondary click can only remove an existing flag owned by this player.
  // Reuse the same hit area and room order as a short primary click.
  if(removeOnly){
    if(hit)command(user,hit,hit)
    return
  }
  cursors.delete(user.id)
  if(!hit) {command(user,p,null);return}
  field.setPointerCapture(e.pointerId)
  const origin={...hit}
  const gesture={user,source:hit,x:e.clientX,y:e.clientY,point:origin,origin,held:false,moved:false,
    others:user.flags.filter(q=>q!==hit),sent:origin,nextSend:0}
  gestures.set(e.pointerId,gesture)
  gesture.timer=setTimeout(()=>lift(gesture),HOLD_MS)
}
function followPointer(g,e){
  if(!g.moved && Math.hypot(e.clientX-g.x,e.clientY-g.y)<DRAG_PX)return
  lift(g)
  g.moved=true
  // Follow a finger that leaves the field along the nearest edge.
  const p=position(e)
  return dragTo(g,{x:clamp(p.x,0,m.w),y:clamp(p.y,0,m.h)})
}
field.onpointermove=e=>{
  const g=gestures.get(e.pointerId)
  if(g)followPointer(g,e)
}
field.onpointerup=e=>{
  const g=gestures.get(e.pointerId)
  if(!g)return
  const user=m.players[g.user.id],source=heldFlag(g)
  if(state!=='play'||!user.count||!source)return cancelGesture(e.pointerId)
  const valid=followPointer(g,e)
  cancelGesture(e.pointerId,true)
  if(!g.held)command(user,source,source)
  else if(g.moved){
    if(net.active())sendDrag(g,true)
    if(valid)tone(460,750)
    else tone(145,84)
  }
}
field.onpointercancel=field.onlostpointercapture=e=>{
  cancelGesture(e.pointerId)
}
window.addEventListener('blur',()=>cancelGesture())
window.addEventListener('pointerdown',e=>{preferred=e.pointerType==='mouse'?'mouse':'touch';padUse=false;document.querySelector('.pad')?.classList.remove('pad')},true)
// Keep keyboard navigation in the open dialog, including the help selector.
window.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return
  const panel=!$('roomPanel').hidden?$('roomPanel'):!$('overlay').hidden?$('overlay'):null
  if(!panel)return
  const items=Array.from(panel.querySelectorAll('button,input,select,a[href],[role=slider]'))
    .filter(el=>el.offsetWidth&&!el.disabled&&el.tabIndex>=0&&!el.closest('[inert]'))
  if(!items.length)return
  const i=items.indexOf(document.activeElement)
  if(i<0 || (e.shiftKey?i===0:i===items.length-1)){
    e.preventDefault()
    items[e.shiftKey?items.length-1:0].focus()
  }
})
window.addEventListener('keydown',e=>{
  if(e.key==='Escape' && e.repeat)return
  if(e.key==='Escape' && dismissHint())return
  if(e.key==='Escape' && CSS.supports('selector(select:open)') && document.querySelector('select:open'))return
  if((state==='play'||$('player').hasAttribute('data-results')) && e.code==='KeyM' && !e.repeat)music.reveal()
  if(!$('roomPanel').hidden){if(e.key==='Escape')$('roomBack').click();return}
  if(e.key==='Escape' && !fullscreenActive())backAction()
  if(e.key===' ' && state==='play' && !e.target.closest('button,input,a')) { e.preventDefault();pause() }
})

let preferred, padAvailable=true
const oldButtons=new Map(), heldKeys=new Set()
function padList(){
  if(!padAvailable)return []
  try{return Array.from(navigator.getGamepads?.()??[]).flatMap((pad,i)=>
    pad && pad.connected!==false ? [{pad,index:pad.index??i}]:[])}
  catch{padAvailable=false;return []}
}
function checkControls(pads){
  if(!m || !['play','pause'].includes(state))return
  const lost=m.players.filter(p=>p.count && p.control?.startsWith('pad') && !pads.some(d=>'pad'+d.index===p.control))
  if(lost.length && state==='play'){
    // A room only stops on a confirmed reply, as for the pause button.
    if(net.active())net.pause(true)
    else show('pause')
  }
  if(state==='pause'){
    $('action').disabled=!!lost.length
    $('reconnect').hidden=!lost.length
    if(lost.length)$('reconnect').textContent=t.reconnect+' · '+lost.map(p=>deviceName(p.control,t)).join(', ')
  }
}
// A slider on a controller. Twenty steps from end to end at most, held longer it
// runs on. Only the press that began on a slider turns it, whoever arrives there
// with a held button changes nothing. The value counts as chosen when the same
// controller lets go.
const HOLD_SECONDS=.4,RUN_SECONDS=.07
let turning=null
function turnSlider(el,direction){
  // From right to left the knob starts on the other side.
  const way=getComputedStyle(el).direction==='rtl'?-direction:direction
  el.value=Number(el.value)+way*Math.max(1,(el.max-el.min)/20)
  el.oninput()
}
function gamepad(dt){
  const pads=padList()
  const inRoom=!$('roomPanel').hidden
  if(inRoom&&!$('joinBox').hidden&&!$('guestControl').disabled)guestDevices()
  if(!inRoom&&!startingRoom&&state==='setup')lobby.sync(pads)
  checkControls(pads)
  if(state==='play'){
    const human=hasControl('mouse')
    const dx=Number(heldKeys.has('ArrowRight'))-Number(heldKeys.has('ArrowLeft'))
    const dy=Number(heldKeys.has('ArrowDown'))-Number(heldKeys.has('ArrowUp'))
    if(human&&(dx||dy))moveCursor(human,dx,dy,dt)
  }
  for(const key of oldButtons.keys())if(!pads.some(d=>d.index===key))oldButtons.delete(key)
  if(turning && !oldButtons.has(turning.index))turning=null
  for(const {pad,index} of pads){
    const previous=oldButtons.get(index)??[]
    const keys=Array.from(pad.buttons,b=>b.pressed)
    // Missing buttons on nonstandard controllers count as released.
    const hit=i=>!!keys[i]&&!previous[i]
    const axis=i=>Math.abs(pad.axes[i])>.18?pad.axes[i]:0
    oldButtons.set(index,keys)
    // Sample all edges, but a preceding controller may have just committed
    // the roster. A held button must not later confirm a different screen.
    if(startingRoom||inRoom!==!$('roomPanel').hidden)continue
    if(state==='help'&&!$('basics').hidden&&axis(3))$('lesson').scrollTop+=axis(3)*dt*320
    if(state==='benchmark'&&!$('benchPreview').hidden&&axis(3))$('benchPayload').scrollTop+=axis(3)*dt*320
    if(turning?.index===index&&!keys[14]&&!keys[15]){turning.el.onchange?.();turning=null}
    if(!keys.some(Boolean)&&!axis(0)&&!axis(1))continue
    padUse=true;preferred='pad'+index
    // Keep room actions within their dialog, even before a guest has joined.
    if(inRoom){
      if(hit(1)||hit(9)){$('roomBack').click();continue}
      const items=[...$('roomPanel').querySelectorAll('button,select')].filter(el=>el.offsetWidth&&!el.disabled)
      const pos=items.indexOf(document.activeElement)
      if(!items.length||![0,12,13,14,15].some(hit))continue
      if(pos<0){focus(items[0]);continue}
      const el=items[pos],dx=Number(hit(15))-Number(hit(14))
      if(el.tagName==='SELECT' && dx && el.options.length){
        el.selectedIndex=(el.selectedIndex+dx+el.options.length)%el.options.length
      }else if(hit(0) && el.tagName==='BUTTON')el.click()
      else focus(items[(pos+Number(hit(13))-Number(hit(12))+dx+items.length)%items.length])
      continue
    }
    if(state==='choose' && !hit(1)){
      // Holding the button that opened the list must not also select a mode.
      if(![0,9,12,13,14,15].some(hit))continue
      const active=document.activeElement
      if(!modeList.contains(active) && active!==$('modeBack')){
        focus($(modes[0]))
        continue
      }
      if(hit(9)){active.click();continue}
    }
    if(hit(9)||hit(1)){
      if(state==='setup' && hit(9))start()
      else if(state==='home' && hit(9))show('choose')
      else backAction()
      continue
    }
    if(state==='play'||$('player').hasAttribute('data-results')){
      if(hit(3))music.reveal()
      if(music.expanded() && (hit(3)||hit(14)||hit(15)||hit(0))){
        const row=[$('vinyl'),...$('cardStars').children,$('skip')]
        const n=(Math.max(0,row.indexOf(document.activeElement))+Number(!!hit(15))-Number(!!hit(14))+row.length)%row.length
        if(hit(0))row[n].click()
        // Clearing the last eligible track removes the stars synchronously.
        if(music.expanded()){
          focus([$('vinyl'),...$('cardStars').children,$('skip')][n])
          music.arm()
        }else if(state!=='play')focus($('action').hidden?$('back'):$('action'))
        continue
      }
      // Held buttons do not produce another hit. Keep focus in the player
      // until it closes, even on frames without a new navigation command.
      if(state!=='play' && music.expanded())continue
    }
    if(state==='play'){
      const user=hasControl(preferred)
      if(!user)continue
      const cursor=moveCursor(user,axis(0),axis(1),dt)
      if(hit(0))command(user,cursor)
      continue
    }
    const controls={home:['play','settings','help','author','install','quickLang'],author:['closeAuthor','authorProfile','gameRepo'],choose:[...modes,'modeBack'],setup:['begin','boosts','minutes','target',...lobby.controls(),'cancel'],preferences:['lang','fps','musicSettings','benchSettings','done','quickLang'],library:['musicInfo','musicVolume','soundVolume','uploadLink','closeMusic'],
      benchmark:state==='benchmark'?bench.controls():[],
      help:['action','helpBasics','helpModes','helpBoosts',...($('boostRules').hidden?topics.map(el=>el.id):guideCards.map(({el})=>el.id))]}
    const items=report?[...$('overlay').querySelectorAll('button,[role=slider]')].filter(el=>el.offsetWidth&&!el.closest('[inert]')&&!el.disabled)
      :(controls[state]??['action','back']).map($).filter(el=>el&&!el.hidden&&!el.disabled)
    if(!items.length)continue // Waiting for the room to acknowledge START.
    const pos=Math.max(0,items.indexOf(document.activeElement)),el=items[pos]
    const direction=Number(!!hit(15))-Number(!!hit(14))
    if(direction && el.id==='benchPlot')bench.move(direction)
    else if(direction && el.id==='plot')report.move(direction)
    else if(direction && el.type==='range'){
      turning={el,index,held:0}
      turnSlider(el,direction)
    }else if(turning?.index===index && turning.el===el && !hit(12) && !hit(13)){
      turning.held+=dt
      if(turning.held>=HOLD_SECONDS){turning.held-=RUN_SECONDS;turnSlider(el,Number(!!keys[15])-Number(!!keys[14]))}
    }else if(el.tagName==='SELECT' && (direction||hit(0))){
      const options=Array.from(el.options).filter(opt=>!opt.disabled)
      const current=options.findIndex(opt=>opt.selected)
      el.value=options[(current+(direction||1)+options.length)%options.length].value
      el.onchange()
    }else if(hit(0) && el.type!=='range')el.click()
    else focus(items[(pos+Number(!!hit(13))-Number(!!hit(12))+direction+items.length)%items.length])
  }
}
window.addEventListener('keydown',e=>{
  if(state!=='play' || !hasControl('mouse'))return
  if(e.key.startsWith('Arrow')) {e.preventDefault();heldKeys.add(e.key)}
  if(e.key==='Enter' && !e.repeat && !e.target.closest('button,input,select')){
    const user=hasControl('mouse')
    command(user,moveCursor(user,0,0,0))
  }
})
window.addEventListener('keyup',e=>heldKeys.delete(e.key))
window.addEventListener('blur',()=>heldKeys.clear())
function finishMatch(){
  const locals=m.players.filter(p=>p.control)
  const won=locals.some(p=>p.team===m.winner)
  cancelGesture()
  drawMatch()
  hud()
  show(m.winner===-1?'tied':locals.length===1?(won?'win':'lose'):'result')
  tone(315,won?810:100,.45)
}
function frame(now) {
  const dt=clamp((now-lastTime)/1000,0,.1)
  lastTime=now
  if(!$('boot'))gamepad(dt)
  // Let an early Auto start get its first estimate, then keep one display
  // target throughout the sample. Resume calibration in the menu.
  const measuring=state==='benchmark'&&bench.running()
  if(!document.hidden && (!measuring||displayRate.detected===null) && displayRate.measure(now))showRate()
  const render=!document.hidden && displayRate.due(now)
  // A window can move to a screen of another density and keep its size.
  if(density!==window.devicePixelRatio)resize()
  if(measuring){
    if(render)bench.frame(now)
    requestAnimationFrame(frame)
    return
  }
  rehearseOne()
  // Menu panels share the background clock. A live or paused match owns its canvas.
  if(!m&&!stillMenu.matches&&!document.hidden){
    menuTime+=dt
    if(render)paintMenu(ctx,bg,menuTime)
  }
  if(render && state==='help'&&!$('boostRules').hidden){
    for(const {el,kind} of guideCards)drawBoostCanvas(el.firstChild,kind,now/1000,true)
  }
  if(state==='pause' && net.isPaused()){
    const tick=m.ticks
    net.advance(m)
    if(m.winner!==null)finishMatch()
    else if(tick!==m.ticks){drawMatch();hud();scoreboard();refreshSnapshot()}
  }
  if(state==='play') {
    accumulator+=dt
    const kills=m.players.reduce((n,p)=>n+p.kills,0)
    if(net.active()){
      const before=m.ticks
      for(const g of gestures.values())if(g.moved && heldFlag(g))sendDrag(g)
      net.advance(m);accumulator=0
      if(m.ticks!==before)roomTickAt=now
    }
    else while(accumulator>=STEP){step(m);accumulator-=STEP}
    for(const id of cursors.keys())if(!m.players[id].count)cursors.delete(id)
    if(kills<m.players.reduce((n,p)=>n+p.kills,0) && m.ticks%6===0) tone(100,50,.08)
    // A late guest replays the match in large steps. What rang then is over.
    if(!net.isBehind())hearPickups()
    if(m.winner!==null)finishMatch()
    else if(render){
      const elapsed=net.active()?(now-roomTickAt)/1000:accumulator
      drawMatch(clamp(elapsed/STEP,0,1))
      hud()
    }
  }
  requestAnimationFrame(frame)
}
labels()
home()
window.addEventListener('hashchange',openInvitation)
requestAnimationFrame(frame)
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  const warm=()=>{
    if(prepareTexture()&&!m&&!bench.running()){
      bg=backdrop(field.width,field.height,true)
      paintMenu(ctx,bg,menuTime)
    }
  }
  if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1600})
  else setTimeout(warm,100)
}))
