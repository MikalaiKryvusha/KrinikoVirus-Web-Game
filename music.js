import { soundtrack } from './soundtrack.js'

// The same playlist is used by the library, the compact card and the expanded card.
export function chooseTrack(items, rating, previous, failed, random=Math.random) {
  let pool=items.filter(item=>rating(item)>0 && !failed.has(item.id))
  if(pool.length>1) pool=pool.filter(item=>item!==previous)
  const weight=item=>2**(rating(item)-3)
  let pick=random()*pool.reduce((n,item)=>n+weight(item),0)
  return pool.find(item=>(pick-=weight(item))<0)??pool.at(-1)
}

// The private library uses content IDs, while the public edition uses slugs.
// Route by the shared recording title, including local previews with spaces.
export function sceneTracks(items,scene) {
  if(scene==='library')return items
  return items.filter(item=>{
    const name=item.title.trim().toLowerCase().replace(/\s+/g,'_')
    if(name==='glass_slide_skirmish')return scene==='menu'
    if(name==='cold_logic_of_war')return scene==='results'
    return scene==='battle'
  })
}

// One element cannot play two songs at once. Two halves replace a crossfade.
const FADE_OUT_MS=500
const FADE_IN_MS=700
const MUSIC_TIMEOUT_MS=3*60*1000

// Save each complete chunk even if the rest of the response stalls. A 206
// must continue our prefix. A server ignoring Range sends a fresh 200.
async function fetchPart(item){
  const controller=new AbortController()
  const start=item.received
  let timer
  const progress=()=>{
    clearTimeout(timer)
    timer=setTimeout(()=>controller.abort(),MUSIC_TIMEOUT_MS)
  }
  try{
    progress()
    const res=await fetch(item.remote,{signal:controller.signal,priority:item.priority??'low',
      headers:start?{Range:'bytes='+start+'-'}:{},
      cache:item.unavailable||start?'reload':'default'})
    if(![200,206].includes(res.status) || !res.body || res.headers.get('Content-Type')?.startsWith('text/')){
      if(res.status===416)item.received=0
      await res.body?.cancel()
      throw Error('Invalid track response')
    }
    let limit=item.bytes
    if(res.status===206){
      const range=/^bytes (\d+)-(\d+)\/(\d+)$/i.exec(res.headers.get('Content-Range'))
      if(!range || +range[1]!==start || +range[2]<start || +range[2]>=item.bytes || +range[3]!==item.bytes){
        await res.body.cancel()
        throw Error('Unexpected track range')
      }
      limit=Number(range[2])+1
    }else item.received=0
    const reader=res.body.getReader()
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      if(!value.byteLength)continue
      if(item.received+value.byteLength>limit){
        await reader.cancel()
        item.received=0
        throw Error('Oversized track')
      }
      item.data.set(value,item.received)
      item.received+=value.byteLength
      progress()
    }
    if(item.received<=start)throw Error('Download made no progress')
  }finally{
    clearTimeout(timer)
    // An aborted reader rejects before the browser closes its connection.
    // Back off before handing the queue to another transfer.
    if(controller.signal.aborted)await new Promise(resolve=>setTimeout(resolve,1000))
  }
}

async function fetchRecording(item){
  item.data??=new Uint8Array(item.bytes)
  item.received??=0
  while(item.received<item.bytes)await fetchPart(item)
  if(globalThis.crypto?.subtle){
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',item.data))
    if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==item.sha256){
      item.received=0
      throw Error('Wrong track')
    }
  }
  const url=URL.createObjectURL(new Blob([item.data],{type:'audio/mpeg'}))
  item.data=null
  return url
}

const privateLibrary=()=>location.protocol!=='file:' && location.pathname==='/game'

// The loader and the serial queue share one transfer and its partial bytes.
// The loader may stop waiting without cancelling or restarting the request.
let menuTrack
export function startTheme(menuVisible){
  const first=soundtrack[0]
  if(privateLibrary() || !first?.url.startsWith('music/'))return
  if(!menuTrack){
    menuTrack={...first,remote:first.url,url:'',priority:'high',menuVisible}
    menuTrack.transfer=fetchRecording(menuTrack).catch(()=>null)
  }
  return menuTrack.transfer
}

// Cached 1.6.1 pages await this hook with no deadline of their own.
export function prepareTheme(){startTheme()}

// The game owns one audio element for its whole life. Browsers grant sound
// to an element after a tap, so a second one could stay silent. A change of
// track fades this element out, swaps the recording and fades it back in.
// [TESTED: 2026-12-29 · tests/music-browser.mjs, tests/music-return-browser.mjs, testcases/reports/2026-12-29_200.md]
function musicMixer(){
  const audio=new Audio()
  audio.preload='none'
  let level=0,master=1,timer=null,settle=null
  let context=null,gain=null
  const mixer={audio,onaudible:null}
  function apply(){
    const value=level*master
    if(gain)gain.gain.value=value
    else audio.volume=value
    if(value>0)mixer.onaudible?.()
  }
  // Some mobile browsers leave media volume fixed at one. Use the
  // Web Audio gain stage there, keeping playback on the media element.
  audio.volume=0
  if(audio.volume!==0 && window.AudioContext){
    try{
      context=new AudioContext()
      gain=context.createGain()
      context.createMediaElementSource(audio).connect(gain).connect(context.destination)
      context.onstatechange=()=>mixer.onaudible?.()
    }catch{gain=null}
  }
  apply()
  // Resolve early when another fade takes over. Callers check their token.
  function fade(target,ms){
    clearInterval(timer)
    settle?.()
    const from=level,start=performance.now(),span=ms*Math.abs(target-from)
    return new Promise(resolve=>{
      settle=resolve
      const tick=()=>{
        const progress=span?Math.min(1,(performance.now()-start)/span):1
        level=from+(target-from)*progress
        apply()
        if(progress<1)return
        clearInterval(timer)
        resolve()
      }
      timer=setInterval(tick,20)
      tick()
    })
  }
  function silence(){
    clearInterval(timer)
    settle?.()
    audio.pause()
    level=0
    apply()
  }
  return Object.assign(mixer,{
    fade,silence,
    playing:()=>!audio.paused && !audio.ended && level>0,
    audible:()=>level*master>0 && !audio.muted && (gain?context.state==='running':audio.volume>0),
    unlock(){if(context && context.state!=='running')context.resume().catch(()=>{})},
    volume(value){master=value;apply()}
  })
}
export function displayTitle(item){
  if(item.title==='pathogen_s_march')return 'Pathogen’s March'
  return item.title.replaceAll('_',' ').replace(/(^| )([a-z])/g,(_,space,letter)=>space+letter.toUpperCase())
    .replace(/ (At|Of) /g,word=>word.toLowerCase())
}

// The loudest music leaves room for the sounds of the game. The owner set the
// ceiling, music at 50 and sounds at 80 on 29 December 2026, 23:40.
const MUSIC_CEILING=.6
export function createMusic({get,read,save,words}) {
  const note='<svg class="musicNote" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13 2h2c0 3 6 3.8 6 8.3 0 1.8-1 3.5-2.6 4.5 1.5-4-1.6-5.3-3.4-6.2v8.5c0 3.1-3.1 5.2-6.5 5.2-2.7 0-4.5-1.6-4.5-3.6 0-3.1 4.7-5.7 8.8-4.4z"/></svg>'
  get('settingsNote').innerHTML=note
  get('discMark').innerHTML=note
  const player=get('player'), card=get('musicCard'), open=get('openPlayer')
  const list=get('musicList'), volume=get('musicVolume'), files=get('audioFiles')
  const hosted=privateLibrary()
  get('uploadLink').hidden=!hosted
  const mixer=musicMixer(),{audio}=mixer
  // One selection per playback request. The element may still be fading out
  // the previous recording, so keep track of what is loaded separately.
  let voice={playing:false,dismissed:false},loaded=null,live=0
  const items=[], ratings=new Map(), failed=new Set()
  let fetching=null,pendingPlayback=null,retryTimer,retryDelay=3000
  let current=null, state='home',compactTimer,hideTimer,serial=0
  let muted=read('musicPaused')==='yes',loading=false,error=''
  let blocked=false
  let scene='menu',lastBattle=null
  const results=()=>['win','lose','tied','result'].includes(state)
  const pool=()=>sceneTracks(items,scene)
  const rating=item=>ratings.get(item.id)??3
  const remember=(item,value)=>{
    ratings.set(item.id,value)
    save('stars.'+item.id,String(value))
  }
  function add(item){
    if(items.some(t=>t.id===item.id))return
    const saved=read('stars.'+item.id)
    ratings.set(item.id,/^[0-5]$/.test(saved??'')?Number(saved):3)
    items.push(item)
  }
  // Only the packaged MP3s are queued. The standalone game already
  // holds data URLs, and the private upload service streams its own library.
  async function preload(){
    if(fetching)return
    clearTimeout(retryTimer)
    const pending=items.filter(t=>t.remote && !t.url)
    while(pending.length){
      // Prioritise a manual choice or a new scene after the current transfer.
      const index=pending[0].transfer?0:pending.indexOf(current)
      const [item]=pending.splice(index<0?0:index,1)
      fetching=item
      try{
        item.url=await (item.transfer??fetchRecording(item))
        item.transfer=null
        item.unavailable=!item.url
      }catch{
        // Continue through the remaining tracks. Retry missing ones later.
        item.unavailable=true
      }
      fetching=null
      if(item===pendingPlayback){
        if(item.url){
          if(error==='retryAudio')error=''
          if(!muted)play(item)
          else render()
        }else if(scene==='battle' && pool().some(t=>t!==item && !t.unavailable && rating(t)>0 && !failed.has(t.id))){
          next()
        }else{
          error='retryAudio'
          render()
        }
      }else if(item.url && scene==='battle' && pendingPlayback && rating(item)>0 && pool().includes(item)){
        // A retry can recover a different eligible recording first. Only
        // replace a pending battle choice, never the active recording.
        next()
      }
    }
    if(items.some(t=>t.remote && !t.url)){
      retryTimer=setTimeout(preload,retryDelay)
      retryDelay=Math.min(60000,retryDelay*2)
    }
  }
  // A retry is still a pending choice. The note must be able to cancel it
  // even when a previous transfer of the same recording failed.
  const requested=item=>item && item===current && (!audio.paused || pendingPlayback===item)
  function setPaused(value){
    muted=value
    if(value)pendingPlayback=null
    save('musicPaused',value?'yes':'no')
  }
  function setVolume(){
    mixer.volume(MUSIC_CEILING*Number(volume.value)/100)
    // Zero is off, in words, so that nobody looks for the missing music.
    get('musicPercent').textContent=Number(volume.value)?volume.value+'%':words()?.off
    volume.style.setProperty('--progress',volume.value+'%')
  }
  // An earlier choice was made on the old scale, where 60 was as loud as the
  // new 100. Keep what the player hears.
  const earlier=read('musicVolume')
  volume.value=read('musicLevel')??(earlier===null||earlier===undefined?50:Math.min(100,Math.round(earlier/MUSIC_CEILING)))
  setVolume()
  volume.oninput=()=>{setVolume();save('musicLevel',volume.value)}

  function mode(name) {
    // Keep the last scale throughout a slide. Only an explicit opening or
    // the idle collapse resizes the card while it is on screen.
    const away=name==='gone'
    player.classList.toggle('resizing',!player.inert && !away && player.dataset.size!==name)
    if(name==='gone'){
      // Dismiss the selection on screen, even if a skip or rating changed
      // it while the player was open and its transfer is still pending.
      if(!player.inert)voice.dismissed=true
      clearTimeout(compactTimer)
      clearTimeout(hideTimer)
    }
    player.inert=away
    if(!away){
      player.dataset.size=name
      card.inert=name!=='large'
      open.hidden=name==='large'
    }
  }
  const expanded=()=>!player.inert && player.dataset.size==='large'
  function arm(delay=3000){
    clearTimeout(compactTimer);clearTimeout(hideTimer)
    // Inactivity always dismisses the overlay, even with a stationary pointer.
    if(!current || player.inert)return
    compactTimer=setTimeout(()=>mode('small'),delay)
    hideTimer=setTimeout(()=>mode('gone'),6000)
  }
  function expand() {
    if(!current) return
    if(!expanded()){
      mode('large')
      player.classList.add('opening')
      setTimeout(()=>player.classList.remove('opening'),230)
    }
    arm()
  }
  function announce(){
    if(!current || (!results() && !['home','play','library'].includes(state)))return
    if(!expanded())mode('small')
    arm()
  }
  open.onclick=()=>{
    if(!current){
      const candidate=chooseTrack(pool(),rating,null,new Set())
      if(candidate)toggle(candidate)
      else if(!items.length)files.click()
      else { current=pool()[0]??null;render();expand() }
    }else expand()
  }
  player.onpointermove=e=>{if(e.pointerType==='mouse' && expanded())arm()}
  player.onpointerleave=e=>{
    if(e.pointerType==='mouse' && expanded())arm(1000)
  }
  // Measure in landscape coordinates, even when the stage is rotated. A
  // swipe may start on a control. Consume its click without changing playback.
  let swipe=null,dragged=false
  player.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return
    arm()
    dragged=false
    const rotated=matchMedia('(orientation:portrait)').matches
    const box=player.getBoundingClientRect()
    swipe={id:e.pointerId,x:e.clientX,y:e.clientY,rotated,width:rotated?box.height:box.width}
    e.target.setPointerCapture(e.pointerId)
  })
  player.addEventListener('pointercancel',e=>{if(e.pointerId===swipe?.id)swipe=null})
  // Keep the browser from treating a swipe as a fling and consuming the next tap.
  player.addEventListener('touchmove',e=>{
    const point=e.touches[0]
    if(swipe && point && e.cancelable && Math.hypot(point.clientX-swipe.x,point.clientY-swipe.y)>8)e.preventDefault()
  },{passive:false})
  player.addEventListener('pointerup',e=>{
    if(e.pointerId!==swipe?.id)return
    const {x,y,rotated,width}=swipe
    swipe=null
    const left=rotated?y-e.clientY:x-e.clientX
    const across=rotated?x-e.clientX:y-e.clientY
    dragged=Math.hypot(left,across)>8
    if(left>=Math.min(32,width*.4) && left>Math.abs(across)*1.3)mode('gone')
  })
  player.addEventListener('click',e=>{
    if(dragged && e.detail){e.preventDefault();e.stopPropagation()}
  },true)
  player.addEventListener('focusin',()=>{if(player.dataset.size==='large')arm()})
  player.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.stopPropagation();mode('gone')}
  })

  function rate(item,n){
    const value=rating(item)===n?0:n
    remember(item,value)
    if(value && error==='excluded')error=''
    if(!value && item===current && (!muted || scene==='battle')){
      next()
    }
    render()
    arm()
  }
  function drawStars(el,item){
    if(!item){el.replaceChildren();return}
    for(let n=1;n<=5;n++){
      // Preserve pointer capture and focus across a playback update mid-swipe.
      let b=el.children[n-1]
      if(!b){
        b=document.createElement('button')
        b.type='button'
        b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><polygon points="12,1 14.47,8.6 22.46,8.6 16,13.3 18.47,20.9 12,16.2 5.53,20.9 8,13.3 1.54,8.6 9.53,8.6"/></svg>'
        el.append(b)
      }
      b.className=n<=rating(item)?'lit':''
      b.title=words().stars+' '+n+' / 5'
      b.setAttribute('aria-label',b.title)
      b.setAttribute('aria-pressed',String(n===rating(item)))
      b.onclick=()=>rate(item,n)
    }
  }
  function library(){
    const t=words()
    const oldScroll=list.scrollTop
    const focused=list.contains(document.activeElement)
      ? Array.from(list.querySelectorAll('button')).indexOf(document.activeElement) : -1
    list.replaceChildren()
    for(const item of items) {
      const row=document.createElement('div')
      row.className='musicEntry'
      const button=document.createElement('button')
      const playing=requested(item)
      button.innerHTML=note
      button.setAttribute('aria-pressed',String(playing))
      button.title=playing?t.silence:t.listening
      const name=displayTitle(item)
      button.setAttribute('aria-label',(playing?t.silence:t.listening)+' · '+name)
      button.onclick=()=>{
        mode('gone')
        voice.dismissed=false
        toggle(item)
      }
      const title=document.createElement('span')
      title.textContent=title.title=name
      title.dir='auto'
      const stars=document.createElement('div')
      stars.className='starGroup'
      drawStars(stars,item)
      row.append(button,title,stars)
      list.append(row)
    }
    if(focused>=0)list.querySelectorAll('button')[focused]?.focus({preventScroll:true})
    list.scrollTop=oldScroll
    get('musicNotice').textContent=error ? t[error] : items.length?'':t.noAudio
  }
  function render(){
    const t=words()
    const playing=current && voice.playing && !audio.paused
    // Leave the private empty-library picker available. A deliberately
    // disabled battle soundtrack has no player, including after resume.
    const silentBattle=state==='play' && items.length>0 && !pool().some(item=>rating(item)>0)
    player.hidden=silentBattle || (state!=='play' && !(current && (results() || state==='home' || state==='library')))
    player.classList.toggle('playing',Boolean(playing))
    player.classList.toggle('empty',!current)
    const title=current ? displayTitle(current) : error ? t[error] : t.chooseMusic
    open.setAttribute('aria-label',t.music+' · '+title)
    open.title=title
    get('trackTitle').textContent=title
    get('trackTitle').title=title
    get('vinyl').title=requested(current)?t.silence:t.listening
    get('vinyl').setAttribute('aria-label',get('vinyl').title)
    drawStars(get('cardStars'),current)
    get('skip').disabled=!pool().some(item=>rating(item)>0)
    syncLoop()
    if(silentBattle)mode('gone')
    else if(!current)mode(items.length?'gone':'empty')
    if(state==='library')library()
  }

  function playbackError(token,item){
    if(token!==serial || !item || muted)return
    failed.add(item.id)
    next()
  }
  // Events of a recording on its way out must not touch the new selection.
  const currentLive=()=>live===serial && loaded===current
  // Playing and a positive level are both required. Consume the notice
  // once, so seeks, refills and repeats cannot undo a swipe.
  mixer.onaudible=()=>{
    if(voice.announced || !currentLive() || muted || !voice.playing || audio.paused ||
      audio.ended || audio.readyState<2 || !mixer.audible())return
    voice.announced=true
    if(!voice.dismissed && player.inert)announce()
  }
  audio.onvolumechange=()=>mixer.onaudible()
  audio.onpause=audio.onwaiting=()=>{if(currentLive()){voice.playing=false;render()}}
  audio.onplaying=()=>{
    if(!currentLive())return
    voice.playing=true
    mixer.onaudible()
    render()
  }
  audio.onerror=()=>{if(audio.error && currentLive())playbackError(live,loaded)}
  audio.onended=()=>{if(currentLive() && !muted){failed.clear();next()}}
  audio.ontimeupdate=()=>{
    if(!currentLive()||muted||audio.paused||audio.loop||audio.duration<=2)return
    if(audio.duration-audio.currentTime<=FADE_OUT_MS/1000){failed.clear();next()}
  }
  // A scene with a single eligible track repeats it without a new request.
  function syncLoop(){
    const choices=pool().filter(t=>rating(t)>0 && !failed.has(t.id))
    audio.loop=scene!=='library' && choices.length===1 && choices[0]===loaded
  }
  async function play(item,restart=false) {
    const token=++serial
    blocked=false
    // Displaying an excluded track lets the user rate it. Only a playback
    // request can grant a later download permission to start that track.
    pendingPlayback=item && !item.url && !muted?item:null
    error=item?'':failed.size?'retryAudio':'excluded'
    if(item!==current||restart){
      if(item && !expanded())mode('gone')
      voice={playing:false,dismissed:false}
    }
    current=item??null
    if(item && scene==='battle')lastBattle=item
    render()
    // A battle with every track disabled falls silent at once.
    if(!item && scene==='battle' && !pool().some(t=>rating(t)>0))mixer.silence()
    // Skip the wait when nothing is audible. The first play() must stay
    // inside the user gesture that allowed it.
    if((loaded!==item||restart) && mixer.playing()){
      await mixer.fade(0,FADE_OUT_MS)
      if(serial!==token)return
    }
    if(!item || muted || !item.url){mixer.silence();return}
    if(loaded!==item || audio.error){
      mixer.silence()
      loaded=item
      audio.src=item.url
    }else if(restart){
      mixer.silence()
      audio.currentTime=0
    }
    live=token
    syncLoop()
    try {
      mixer.unlock()
      await audio.play()
      if(serial!==token)return
      // Coming back to a song that was still fading fires no playing event.
      voice.playing=!audio.paused
      mixer.fade(1,FADE_IN_MS)
      render()
    } catch(e) {
      if(serial!==token)return
      if(e.name==='NotAllowedError'){blocked=true;render();return}
      playbackError(token,item)
    }
  }
  function toggle(item){
    if(!item)return
    if(requested(item)){
      serial++
      setPaused(true)
      mixer.silence()
      voice.playing=false
      render()
    }else{
      failed.clear()
      setPaused(false)
      play(item)
      if(item.unavailable)preload()
    }
    arm()
  }
  function next(){
    const choices=pool()
    const previous=scene==='battle'?lastBattle:current
    const ready=chooseTrack(choices.filter(t=>t.url),rating,previous,failed)
    // With no playable bytes yet, let the simulation start immediately.
    // The first eligible transfer resumes only if it is still selected.
    const waiting=choices.filter(t=>!t.url && rating(t)>0 && !failed.has(t.id))
    const pending=waiting.includes(fetching)?fetching:waiting.find(t=>!t.unavailable)??waiting[0]
    play(ready ?? pending,true)
  }
  // With autoplay restrictions, retry within the next genuine user gesture.
  function unlock(event){
    if(event.type==='click' && dragged && event.detail && player.contains(event.target))return
    mixer.unlock()
    // The control itself starts playback. Retrying first would make its
    // click handler see a playing track and immediately pause it again.
    if(event.target.closest?.('#vinyl,#skip,.musicEntry button'))return
    if(blocked && current && !muted && state!=='library')play(current)
  }
  document.addEventListener('click',unlock,true)
  document.addEventListener('keydown',unlock,true)
  get('skip').onclick=()=>{failed.clear();setPaused(false);next();arm()}
  get('vinyl').onclick=()=>toggle(current)

  async function refresh(){
    if(!hosted||loading)return
    loading=true
    try {
      const res=await fetch('/tracks',{cache:'no-store',signal:AbortSignal.timeout(MUSIC_TIMEOUT_MS)})
      if(!res.ok)throw Error()
      const before=items.length
      for(const entry of await res.json()){
        if(/^[a-f0-9]{64}$/.test(entry.id))add({id:entry.id,title:entry.title,url:'/audio/'+entry.id})
      }
      if(error==='failedList')error=''
      if(items.length!==before && !current && scene!=='library' && pool().length)next()
    } catch {error='failedList'}
    finally {loading=false;render()}
  }
  files.onchange=()=>{
    let first
    for(const file of files.files){
      const id='local.'+file.size+'.'+file.lastModified+'.'+file.name
      let item=items.find(t=>t.id===id)
      if(!item){
        item={id,title:file.name.replace(/\.[^.]*$/,'')||file.name,url:URL.createObjectURL(file)}
        add(item)
      }
      if(rating(item)>0)first??=item
    }
    files.value=''
    if(first){
      setPaused(false)
      failed.clear()
      play(first,true)
    }else if(!current){error='excluded';render()}
  }
  function show(nextState){
    state=nextState
    if(state!=='play')mode('gone')
    player.toggleAttribute('data-results',results())
    if(state==='library'||state==='setup')refresh()
    const target=state==='brief'?scene:state==='library'?'library':
      results()?'results':
      ['play','pause'].includes(state)?'battle':'menu'
    const changed=target!==scene
    scene=target
    if(scene!=='library' && (changed||!current)){
      failed.clear()
      if(items.length && (!current || !rating(current) || !pool().includes(current)))next()
    }
    render()
  }
  if(!hosted){
    for(const track of soundtrack){
      if(track===soundtrack[0] && menuTrack)add(menuTrack)
      else add(track.url.startsWith('music/')?{...track,remote:track.url,url:''}:track)
    }
    if(items.some(t=>t.remote)){
      const startQueue=()=>{
        window.addEventListener('online',preload)
        preload()
      }
      if(menuTrack?.menuVisible)menuTrack.menuVisible.then(startQueue)
      else requestAnimationFrame(startQueue)
    }
  }
  if(hosted){
    refresh()
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
    setInterval(()=>{if(!document.hidden && (state==='play'||state==='library'))refresh()},20000)
  }
  function reveal(){
    if(!current || player.hidden)return false
    // Recall a hidden record at compact size, just like a new track.
    // M and the controller can then activate the visible card.
    if(player.inert){mode('small');arm()}
    else if(expanded())mode('gone')
    else expand()
    return true
  }
  return {show,render,reveal,arm,expanded,label:setVolume}
}
