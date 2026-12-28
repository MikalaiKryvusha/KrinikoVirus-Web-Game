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

const FADE_MS=1000

// Keep gain independent of the volume slider. A retired stream cannot
// advance the playlist or report errors while its tail is fading out.
function musicMixer(){
  const tails=new Set()
  let context=null,master=1
  function apply(channel){
    const value=channel.level*master
    if(channel.gain)channel.gain.gain.value=value
    else channel.audio.volume=value
  }
  function channel(){
    const audio=new Audio()
    audio.preload='none'
    const voice={audio,level:0,timer:null}
    // Some mobile browsers leave media volume fixed at one. Use the
    // Web Audio gain stage there, keeping playback on the media element.
    audio.volume=0
    if(audio.volume!==0 && window.AudioContext){
      try{
        context??=new AudioContext()
        voice.gain=context.createGain()
        voice.source=context.createMediaElementSource(audio)
        voice.source.connect(voice.gain).connect(context.destination)
      }catch{voice.gain=null}
    }
    apply(voice)
    return voice
  }
  function stop(voice){
    clearInterval(voice.timer)
    voice.audio.pause()
    voice.source?.disconnect()
    voice.gain?.disconnect()
    tails.delete(voice)
  }
  function fade(voice,target,ms=FADE_MS){
    clearInterval(voice.timer)
    const from=voice.level, start=performance.now()
    const tick=()=>{
      const progress=Math.min(1,(performance.now()-start)/ms)
      voice.level=from+(target-from)*progress
      apply(voice)
      if(progress>=1){
        clearInterval(voice.timer)
        if(!target)stop(voice)
      }
    }
    voice.timer=setInterval(tick,20)
  }
  function retire(voice){
    const a=voice.audio
    a.onpause=a.onplaying=a.onerror=a.onended=a.ontimeupdate=null
    if(a.paused||!voice.level)return stop(voice)
    tails.add(voice)
    const left=(a.duration-a.currentTime)*1000
    fade(voice,0,left>0?Math.min(left,FADE_MS):FADE_MS)
  }
  return {
    channel,retire,
    unlock(){if(context?.state==='suspended')context.resume().catch(()=>{})},
    start(voice){fade(voice,1)},
    pause(voice){
      for(const tail of tails)stop(tail)
      clearInterval(voice.timer)
      voice.audio.pause()
      voice.level=0
      apply(voice)
    },
    volume(voice,value){
      master=value
      for(const tail of tails)apply(tail)
      if(!voice.audio.src)voice.level=1
      apply(voice)
    }
  }
}
export function displayTitle(item){
  return item.title.replaceAll('_',' ').replace(/(^| )([a-z])/g,(_,space,letter)=>space+letter.toUpperCase())
    .replace(/ (At|Of) /g,word=>word.toLowerCase())
}

export function createMusic({get,read,save,words}) {
  const note='<svg class="musicNote" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13 2h2c0 3 6 3.8 6 8.3 0 1.8-1 3.5-2.6 4.5 1.5-4-1.6-5.3-3.4-6.2v8.5c0 3.1-3.1 5.2-6.5 5.2-2.7 0-4.5-1.6-4.5-3.6 0-3.1 4.7-5.7 8.8-4.4z"/></svg>'
  get('settingsNote').innerHTML=note
  get('discMark').innerHTML=note
  const player=get('player'), card=get('musicCard'), open=get('openPlayer')
  const list=get('musicList'), volume=get('musicVolume'), files=get('audioFiles')
  // The hint belongs to the info button. Outside input still reaches its target.
  const info=get('musicInfo')
  function dismissHelp(){
    if(info.getAttribute('aria-expanded')!=='true')return false
    info.setAttribute('aria-expanded','false')
    return true
  }
  info.onclick=()=>{if(!dismissHelp())info.setAttribute('aria-expanded','true')}
  document.addEventListener('pointerdown',e=>{
    if(state==='library' && !e.target.closest('#musicInfo,#musicHelp'))dismissHelp()
  },true)
  const hosted=location.protocol!=='file:' && location.pathname==='/game'
  get('uploadLink').hidden=!hosted
  const mixer=musicMixer()
  let voice=mixer.channel(),audio=voice.audio
  const items=[], ratings=new Map(), failed=new Set()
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
  function setPaused(value){
    muted=value
    save('musicPaused',value?'yes':'no')
  }
  function setVolume(){
    mixer.volume(voice,Number(volume.value)/100)
    get('musicPercent').textContent=volume.value+'%'
    volume.style.setProperty('--progress',volume.value+'%')
  }
  volume.value=read('musicVolume')??'55'
  setVolume()
  volume.oninput=()=>{setVolume();save('musicVolume',volume.value)}

  function mode(name) {
    // Keep the last scale throughout a slide. Only an explicit opening or
    // the idle collapse resizes the card while it is on screen.
    const away=name==='gone'
    player.classList.toggle('resizing',!player.inert && !away && player.dataset.size!==name)
    if(name==='gone'){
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
    if(!current || (!results() && !['home','play'].includes(state)))return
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
  player.addEventListener('pointerdown',()=>arm())
  player.addEventListener('focusin',()=>{if(player.dataset.size==='large')arm()})
  player.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.stopPropagation();mode('gone')}
  })

  function rate(item,n){
    const value=rating(item)===n?0:n
    remember(item,value)
    if(value && error==='excluded')error=''
    if(!value && item===current && !audio.paused){
      next()
    }
    render()
    arm()
  }
  function drawStars(el,item){
    el.replaceChildren()
    if(!item)return
    for(let n=1;n<=5;n++){
      const b=document.createElement('button')
      b.type='button'
      // Centre the filled star at (12,12) independently of the system font baseline.
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><polygon points="12,1 14.47,8.6 22.46,8.6 16,13.3 18.47,20.9 12,16.2 5.53,20.9 8,13.3 1.54,8.6 9.53,8.6"/></svg>'
      b.className=n<=rating(item)?'lit':''
      b.title=words().stars+' '+n+' / 5'
      b.setAttribute('aria-label',b.title)
      b.setAttribute('aria-pressed',String(n===rating(item)))
      b.onclick=()=>rate(item,n)
      el.append(b)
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
      const playing=current===item && !audio.paused
      button.innerHTML=note
      button.setAttribute('aria-pressed',String(playing))
      button.title=playing?t.silence:t.listening
      const name=displayTitle(item)
      button.setAttribute('aria-label',(playing?t.silence:t.listening)+' · '+name)
      button.onclick=()=>{
        toggle(item)
        if(!muted && current){mode('small');arm()}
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
    const playing=current && !audio.paused
    player.hidden=state!=='play' && !(current && (results() || state==='home' || state==='library'))
    player.classList.toggle('playing',Boolean(playing))
    player.classList.toggle('empty',!current)
    const title=current ? displayTitle(current) : error ? t[error] : t.chooseMusic
    open.setAttribute('aria-label',t.music+' · '+title)
    open.title=title
    get('trackTitle').textContent=title
    get('trackTitle').title=title
    get('vinyl').title=playing?t.silence:t.listening
    get('vinyl').setAttribute('aria-label',playing?t.silence:t.listening)
    drawStars(get('cardStars'),current)
    get('skip').disabled=!pool().some(item=>rating(item)>0)
    if(!current)mode('empty')
    if(state==='library')library()
  }

  function playbackError(token,item){
    if(token!==serial || !item || muted)return
    failed.add(item.id)
    next()
  }
  async function play(item,restart=false) {
    const token=++serial
    blocked=false
    if(!item){
      mixer.retire(voice)
      voice=mixer.channel()
      audio=voice.audio
      current=null
      error=failed.size?'retryAudio':'excluded'
      render()
      return
    }
    error=''
    if(item!==current||restart||!audio.src) {
      mixer.retire(voice)
      voice=mixer.channel()
      audio=voice.audio
      current=item
      audio.src=item.url
    }
    if(scene==='battle')lastBattle=item
    const selected=voice
    audio.onerror=()=>{if(selected.audio.error)playbackError(token,item)}
    audio.onpause=render
    audio.onplaying=()=>{if(token===serial){render();if(state==='home')announce()}}
    audio.onended=()=>{if(token===serial&&!muted){failed.clear();next()}}
    audio.ontimeupdate=()=>{
      if(token!==serial||muted||audio.paused||audio.duration<=2)return
      if(audio.duration-audio.currentTime<=FADE_MS/1000){failed.clear();next()}
    }
    render()
    announce()
    if(muted)return
    try {
      mixer.unlock()
      await audio.play()
      if(serial!==token)return
      mixer.start(selected)
      render()
    } catch(e) {
      if(serial!==token)return
      if(e.name==='NotAllowedError'){blocked=true;render();return}
      playbackError(token,item)
    }
  }
  function toggle(item){
    if(!item)return
    if(current===item&&!audio.paused){
      serial++
      setPaused(true)
      mixer.pause(voice)
      render()
    }else{
      failed.clear()
      setPaused(false)
      play(item)
    }
    arm()
  }
  function next(){
    const choices=pool()
    const previous=scene==='battle'?lastBattle:current
    play(chooseTrack(choices,rating,previous,failed),true)
  }
  // With autoplay restrictions, retry within the next genuine user gesture.
  function unlock(event){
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
      const res=await fetch('/tracks',{cache:'no-store',signal:AbortSignal.timeout(8000)})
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
    const before=state
    state=nextState
    if(state!=='library')dismissHelp()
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
    if(results() || (state==='play' && before!=='play'))announce()
    render()
  }
  if(!hosted)for(const track of soundtrack)add(track)
  if(hosted){
    refresh()
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
    setInterval(()=>{if(!document.hidden && (state==='play'||state==='library'))refresh()},20000)
  }
  function reveal(){
    if(!current)return false
    // Recall a hidden record at compact size, just like a new track.
    // M and the controller can then activate the visible card.
    if(player.inert){mode('small');arm()}
    else if(expanded())mode('gone')
    else expand()
    return true
  }
  return {show,render,reveal,arm,expanded,dismissHelp}
}
