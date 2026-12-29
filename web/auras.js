// How a colony shows the boosts it carries. The shield and the crest of the
// Berserk stand in web/paint.js. Everything here is a few cheap strokes or one
// prerendered glow per virus, since a match can hold thousands of them.
// Effects swell in and melt away with the timer. Plan 21 records the choice.
// [TESTED: 2026-12-29 · tests/auras-browser.mjs, testcases/reports/2026-12-29_auras.md]
import {STEP} from './match.js'

const TAU=2*Math.PI,swell=(t,p)=>.5-.5*Math.cos(t+p)
// A round light that fades with the quintic curve and shows no rim.
export function softSpot(colour,size=48){
  const el=document.createElement('canvas')
  el.width=el.height=size
  const c=el.getContext('2d'),half=size/2,g=c.createRadialGradient(half,half,0,half,half,half)
  for(let i=0;i<=8;i++){
    const w=i/8,a=1-w*w*w*(w*(w*6-15)+10)
    g.addColorStop(w,colour+Math.round(255*a).toString(16).padStart(2,'0'))
  }
  c.fillStyle=g;c.fillRect(0,0,size,size)
  return el
}
const spots={}
const spot=(name,colour)=>spots[name]??=softSpot(colour)

// From 0 to 1 within half a second after the pickup and back at the end.
const IN_SECONDS=.5,OUT_SECONDS=.8
export const auraPower=(effect,ticks)=>effect?Math.max(0,Math.min(1,(ticks-effect.start)*STEP/IN_SECONDS,(effect.until-ticks)*STEP/OUT_SECONDS)):0
const carriers=(units,effects,kind,ticks,draw)=>{
  const power=effects.map(e=>auraPower(e[kind],ticks))
  if(power.some(Boolean))for(const u of units)if(power[u.team])draw(u,power[u.team])
}

// Drawing thousands of small strokes costs far more than copying a picture.
// Draw every direction once and pick the nearest one for each virus.
function wheel(frames,size,sector,paint){
  const el=document.createElement('canvas')
  el.width=frames*size;el.height=size
  const c=el.getContext('2d')
  for(let i=0;i<frames;i++){
    c.save()
    c.translate((i+.5)*size,size/2);c.rotate(i*sector/frames);c.scale(size/32,size/32)
    paint(c)
    c.restore()
  }
  return (target,angle,x,y,half)=>{
    const i=((Math.round(angle/sector*frames)%frames)+frames)%frames
    target.drawImage(el,i*size,0,size,size,x-half,y-half,2*half,2*half)
  }
}

// Stimulator. A slow rosy breath passes through the colony like a sigh. Each
// virus swells a little later than its neighbour, lingers and melts. In a
// crowd the glows share the light, so a dense colony stays soft.
const BREATH_SECONDS=3.8,CROWD_CELL=26
const breath=(u,time)=>swell(time*TAU/BREATH_SECONDS,-.011*u.x-.008*u.y+.5*Math.sin(u.phase))**1.5
export function paintBlush(c,units,effects,time,ticks,w){
  if(!effects.some(e=>auraPower(e.fertility,ticks)))return
  const columns=Math.ceil(w/CROWD_CELL)+3,crowd=[],place=u=>(1+Math.floor(u.y/CROWD_CELL))*columns+1+Math.floor(u.x/CROWD_CELL)
  carriers(units,effects,'fertility',ticks,u=>{const i=place(u);crowd[i]=(crowd[i]??0)+1})
  const rose=spot('blush','#ff4f8b')
  c.save()
  c.globalCompositeOperation='screen'
  carriers(units,effects,'fertility',ticks,(u,power)=>{
    let near=0
    const i=place(u)
    for(const row of [-columns,0,columns])near+=(crowd[i+row-1]??0)+(crowd[i+row]??0)+(crowd[i+row+1]??0)
    const b=breath(u,time),half=20+8*b
    c.globalAlpha=power*(.24+.68*b)/(1+.09*(near-1))
    c.drawImage(rose,u.x-half,u.y-half,2*half,2*half)
  })
  c.restore()
}

// Budding. The virus slowly parts into two halves and closes again.
export function twinShift(u,time,power){
  const f=4.6*power*swell(time*1.9,u.phase)**2
  // The second half fades in while the two still lie on each other.
  return [f*Math.cos(2*u.phase),f*Math.sin(2*u.phase),Math.min(1,f/1.4)]
}

// Velocity trembles from tick to tick. The eye follows a calm heading, so ease
// it in match time, equal at every frame rate. A resting virus throws no sparks.
const headings=new WeakMap()
export function heading(u,time){
  const h=headings.get(u)??{x:u.vx,y:u.vy,at:time}
  const k=1-Math.exp(-Math.max(0,Math.min(.2,time-h.at))/.2)
  h.x+=(u.vx-h.x)*k;h.y+=(u.vy-h.y)*k;h.at=time
  headings.set(u,h)
  const n=Math.hypot(h.x,h.y)||1
  return {x:h.x/n,y:h.y/n,angle:Math.atan2(h.y,h.x),speed:Math.min(1,n/26)}
}
const part01=v=>v-Math.floor(v)
const chance=(u,i,n)=>part01(Math.sin(u.phase*91.7+i*37.3+n*17.9)*4375.85)

// Caffeine. Tiny sparks fly off behind each virus and drift apart. Draw them
// beneath the swarm. The variant is provisional, see plan 21.
let sparks
export function paintSparks(c,units,effects,time,ticks){
  if(!effects.some(e=>auraPower(e.rush,ticks)))return
  sparks??=wheel(48,28,TAU,g=>{
    g.drawImage(softSpot('#b57bff',32),-9,-9,18,18)
    g.lineCap='round';g.lineWidth=3;g.strokeStyle='#e2c8ff'
    g.beginPath();g.moveTo(0,0);g.lineTo(9,0);g.stroke()
  })
  // A large colony already glitters with one spark per virus.
  const many=effects.map((e,team)=>units.reduce((n,u)=>n+(u.team===team),0)>250?1:2)
  c.save()
  carriers(units,effects,'rush',ticks,(u,power)=>{
    const h=heading(u,time)
    if(h.speed<.05)return
    for(let i=0;i<many[u.team];i++){
      const turn=time*1.15+u.phase+i/2,f=part01(turn),aside=(chance(u,i,Math.floor(turn))-.5)*(5+13*f)
      const a=.72*power*h.speed*Math.sin(Math.PI*Math.min(1,f*1.15))**.8
      if(!(a>.03))continue
      c.globalAlpha=a
      sparks(c,h.angle,u.x-h.x*(8+21*f)-h.y*aside,u.y-h.y*(8+21*f)+h.x*aside,6.6-2.4*f)
    }
  })
  c.restore()
}

// A virus in the air draws a pale streak, longer at speed.
let gust
export function paintFlights(c,units){
  gust??=wheel(48,40,TAU,g=>{
    const r=g.createLinearGradient(0,0,-15,0)
    r.addColorStop(0,'#eafcffb0');r.addColorStop(1,'#eafcff00')
    g.strokeStyle=r;g.lineWidth=3.4;g.lineCap='round'
    g.beginPath();g.moveTo(-3,0);g.lineTo(-15,0);g.stroke()
  })
  c.save()
  for(const u of units)if(u.flight){
    const pace=Math.hypot(u.flight.x,u.flight.y)
    c.globalAlpha=Math.min(1,pace/5)
    gust(c,Math.atan2(u.flight.y,u.flight.x),u.x,u.y,12+Math.min(16,2.2*pace))
  }
  c.restore()
}

let arrows
export function paintAuras(c,units,effects,time,ticks){
  c.save()
  // Autophagy. A well-fed core breathes in green, the rim keeps its colour.
  c.globalCompositeOperation='lighter'
  carriers(units,effects,'reserve',ticks,(u,power)=>{
    const b=swell(time*1.6,u.phase),r=6.5+1.5*b
    c.globalAlpha=power*(.45+.4*b)
    c.drawImage(spot('fed','#7dff8a'),u.x-r,u.y-r,2*r,2*r)
  })
  // The blush of the Stimulator also warms the core.
  carriers(units,effects,'fertility',ticks,(u,power)=>{
    const b=breath(u,time),r=6+2.5*b
    c.globalAlpha=power*(.12+.4*b)
    c.drawImage(spot('warm','#ff9bb8'),u.x-r,u.y-r,2*r,2*r)
  })
  c.globalCompositeOperation='source-over'
  // Biophobia. Three small arrows push outwards and turn slowly.
  arrows??=wheel(40,64,TAU/3,g=>{
    g.lineCap=g.lineJoin='round';g.lineWidth=1.5;g.strokeStyle='#ff7188'
    for(let i=0;i<3;i++){
      g.beginPath();g.moveTo(11.2,-2.5);g.lineTo(13.2,0);g.lineTo(11.2,2.5);g.stroke()
      g.rotate(TAU/3)
    }
  })
  carriers(units,effects,'phobia',ticks,(u,power)=>{
    c.globalAlpha=power
    arrows(c,u.phase+time*.4,u.x,u.y,13.4+1.9*Math.sin(time*4+u.phase))
  })
  c.restore()
}
