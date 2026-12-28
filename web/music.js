import { soundtrack } from './soundtrack.js'

// The same playlist is used by the library, the compact card and the expanded card.
export function chooseTrack(items, rating, previous, failed, random=Math.random) {
  let pool=items.filter(item=>rating(item)>0 && !failed.has(item.id))
  if(pool.length>1) pool=pool.filter(item=>item!==previous)
  const weight=item=>2**(rating(item)-3)
  let pick=random()*pool.reduce((n,item)=>n+weight(item),0)
  return pool.find(item=>(pick-=weight(item))<0)??pool.at(-1)
}

export function menuTheme(items) {
  return items.find(item=>item.title.trim().toLowerCase().replaceAll(' ','_')==='glass_slide_skirmish')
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
  const hosted=location.protocol!=='file:' && location.pathname==='/game'
  get('uploadLink').hidden=!hosted
  const audio=new Audio()
  audio.preload='none'
  const items=[], ratings=new Map(), failed=new Set()
  let current=null, state='home',compactTimer,hideTimer,hover=false,serial=0
  let muted=read('musicPaused')==='yes',loading=false,error=''
  let blocked=false
  const inMenu=()=>['home','choose','setup','help','author','preferences'].includes(state)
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
    audio.volume=Number(volume.value)/100
    get('musicPercent').textContent=volume.value+'%'
    volume.style.setProperty('--progress',volume.value+'%')
  }
  volume.value=read('musicVolume')??'55'
  setVolume()
  volume.oninput=()=>{setVolume();save('musicVolume',volume.value)}

  function mode(name) {
    if(name==='gone'){
      clearTimeout(compactTimer)
      clearTimeout(hideTimer)
      hover=false
    }
    player.inert=name==='gone'
    player.dataset.size=name
    card.inert=name!=='large'
    open.hidden=name==='large'
  }
  function arm(delay=3000){
    clearTimeout(compactTimer);clearTimeout(hideTimer)
    if(hover || !current || player.dataset.size==='gone')return
    compactTimer=setTimeout(()=>mode('small'),delay)
    hideTimer=setTimeout(()=>mode('gone'),6000)
  }
  function expand() {
    if(!current) return
    if(player.dataset.size!=='large'){
      mode('large')
      player.classList.add('opening')
      setTimeout(()=>player.classList.remove('opening'),230)
    }
    arm()
  }
  function announce(){
    if(!current || !['home','play'].includes(state))return
    if(player.dataset.size!=='large')mode('small')
    arm()
  }
  open.onclick=()=>{
    if(!current){
      const candidate=chooseTrack(items,rating,null,new Set())
      if(candidate)toggle(candidate)
      else if(!items.length)files.click()
      else { current=items[0];render();expand() }
    }else expand()
  }
  player.onpointerenter=e=>{
    if(e.pointerType==='mouse' && current){hover=true;expand()}
  }
  player.onpointerleave=e=>{
    if(e.pointerType==='mouse'){hover=false;arm(1000)}
  }
  player.addEventListener('pointerdown',()=>arm())
  player.addEventListener('focusin',()=>{if(player.dataset.size==='large')arm()})
  player.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.stopPropagation();hover=false;mode('gone')}
  })

  function rate(item,n){
    const value=rating(item)===n?0:n
    remember(item,value)
    if(value && error==='excluded')error=''
    if(!value && item===current && !audio.paused){
      if(items.some(other=>rating(other)>0))next()
      else {serial++;audio.pause();error='excluded'}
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
      b.textContent='★'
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
    list.replaceChildren()
    for(const item of items) {
      const row=document.createElement('div')
      row.className='musicEntry'
      const button=document.createElement('button')
      const playing=current===item && !audio.paused
      button.innerHTML=note
      button.setAttribute('aria-pressed',String(playing))
      button.title=playing?t.silence:t.listening
      button.setAttribute('aria-label',(playing?t.silence:t.listening)+' · '+item.title)
      button.onclick=()=>toggle(item)
      const title=document.createElement('span')
      title.textContent=displayTitle(item)
      title.title=item.title
      const stars=document.createElement('div')
      stars.className='starGroup'
      drawStars(stars,item)
      row.append(button,title,stars)
      list.append(row)
    }
    list.scrollTop=oldScroll
    get('musicNotice').textContent=error ? t[error] : items.length?'':t.noAudio
  }
  function render(){
    const t=words()
    const playing=current && !audio.paused
    player.hidden=state!=='play' && !(state==='home' && current)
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
    get('skip').disabled=!items.some(item=>rating(item)>0)
    if(!current)mode('empty')
    if(state==='library')library()
  }

  function playbackError(token,item){
    if(token!==serial || !item || muted)return
    failed.add(item.id)
    next()
  }
  async function play(item,restart=false) {
    if(!item){
      serial++
      audio.pause()
      current=null
      error=failed.size?'retryAudio':'excluded'
      render()
      return
    }
    const token=++serial
    audio.onerror=()=>{if(audio.error)playbackError(token,item)}
    blocked=false
    error=''
    if(item!==current||restart) {
      audio.pause()
      current=item
      audio.src=item.url
    }
    render()
    announce()
    try {
      await audio.play()
      if(serial!==token)return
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
      audio.pause()
      render()
    }else{
      failed.clear()
      setPaused(false)
      play(item)
    }
    arm()
  }
  function next(){
    const theme=menuTheme(items)
    if(inMenu() && theme){
      if(rating(theme)>0&&!failed.has(theme.id))play(theme,true)
      else play(null)
    }else play(chooseTrack(items,rating,current,failed),true)
  }
  function enterMenu(){
    const theme=menuTheme(items)
    if(muted || !theme)return
    if(!rating(theme)){
      serial++
      audio.pause()
      current=null
      render()
    }else if(current!==theme || audio.paused)play(theme)
  }
  // With autoplay restrictions, retry within the next genuine user gesture.
  function unlock(){
    if(blocked && current && !muted && state!=='library')play(current)
  }
  document.addEventListener('click',unlock,true)
  document.addEventListener('keydown',unlock,true)
  get('skip').onclick=()=>{failed.clear();setPaused(false);next();arm()}
  get('vinyl').onclick=()=>toggle(current)
  audio.onended=()=>{failed.clear();if(!muted)next()}
  audio.onpause=render
  audio.onplaying=()=>{render();if(state==='home')announce()}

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
      if(items.length!==before && !muted){
        if(inMenu())enterMenu()
        else if(state==='play' && !current)next()
      }
    } catch {error='failedList'}
    finally {loading=false;render()}
  }
  get('chooseAudio').onclick=()=>files.click()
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
    if(state!=='play'){hover=false;mode('gone')}
    if(state==='library'||state==='setup')refresh()
    if(state==='home')enterMenu()
    if(state==='play' && before!=='play'){
      // A new battle draws from the full pool, including the menu theme.
      if(!muted && items.length && before!=='pause'){
        failed.clear()
        play(chooseTrack(items,rating,null,failed))
      }else if(!muted && items.length && (!current || audio.paused)){
        failed.clear()
        if(current&&rating(current))play(current)
        else next()
      }
      announce()
    }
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
    if(player.dataset.size==='large'){hover=false;mode('gone')}
    else expand()
    return true
  }
  return {show,render,reveal,arm}
}
