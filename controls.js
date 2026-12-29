// Interface controls shared by every screen. A list inside .scrollPane gets
// the game's own scroll rail, a button with .infoButton opens the .infoTip
// right after it. A new screen adds the markup and needs no code of its own.
// [TESTED: 2026-12-29 · tests/shared-controls-browser.mjs, testcases/reports/2026-12-29_interface_light.md]
import {clamp} from './match.js'

// An upright phone shows the landscape stage turned by a quarter.
export const portrait=matchMedia('(orientation: portrait)')

// The rail lives in a gutter beside the list and only while something is
// hidden. Native bars of touch browsers lie on top of the content instead.
export function attachScroll(list){
  const track=document.createElement('div'),thumb=document.createElement('div')
  track.className='scrollTrack'
  track.setAttribute('aria-hidden','true')
  track.append(thumb)
  list.after(track)
  function update(){
    const range=list.scrollHeight-list.clientHeight
    track.hidden=range<=1
    if(track.hidden)return
    const size=Math.max(22,track.clientHeight*list.clientHeight/list.scrollHeight)
    thumb.style.height=size+'px'
    thumb.style.top=(track.clientHeight-size)*clamp(list.scrollTop/range,0,1)+'px'
  }
  function position(event){
    const rect=track.getBoundingClientRect()
    return portrait.matches?rect.right-event.clientX:event.clientY-rect.top
  }
  let grab=0
  track.onpointerdown=e=>{
    track.setPointerCapture(e.pointerId)
    grab=e.target===track?thumb.offsetHeight/2:position(e)-thumb.offsetTop
    track.onpointermove(e)
  }
  track.onpointermove=e=>{
    if(!track.hasPointerCapture(e.pointerId))return
    const length=track.clientHeight-thumb.offsetHeight
    if(length>0)list.scrollTop=(list.scrollHeight-list.clientHeight)*clamp((position(e)-grab)/length,0,1)
  }
  list.addEventListener('scroll',update)
  // Lists replace their rows after an upload, a rating or a change of tab.
  // The gutter changes the width of the list, so answer after the observer.
  const resize=new ResizeObserver(()=>requestAnimationFrame(update))
  function observeRows(){
    resize.disconnect()
    resize.observe(list)
    for(const row of list.children)resize.observe(row)
    update()
  }
  new MutationObserver(observeRows).observe(list,{childList:true})
  observeRows()
}
for(const list of document.querySelectorAll('.scrollPane>:first-child'))attachScroll(list)

// Only one screen is visible at a time, so at most one hint is open.
export function dismissHint(){
  const open=document.querySelector('.infoButton[aria-expanded=true]')
  open?.setAttribute('aria-expanded','false')
  return Boolean(open)
}
// Input outside the hint closes it and still reaches its target.
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.infoButton,.infoTip'))dismissHint()
},true)
document.addEventListener('click',e=>{
  const button=e.target.closest('.infoButton')
  if(button){if(!dismissHint())button.setAttribute('aria-expanded','true')}
  else if(!e.target.closest('.infoTip'))dismissHint()
})
