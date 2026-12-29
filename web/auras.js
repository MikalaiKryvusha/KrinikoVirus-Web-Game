// How a colony shows the boosts it carries. The shield and the crest of the
// Berserk stand in web/paint.js. Everything here copies prepared pictures, so
// that `c` may be a canvas or the batch of web/swarm.js.
// Effects swell in and melt away with the timer. Plan 21 records the choice.
// [TESTED: 2026-12-29 · tests/auras-browser.mjs, testcases/reports/2026-12-29_auras.md]
import {STEP,palette} from './match.js'
import {shelf} from './swarm.js'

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
const spots=shelf(),streaks=shelf()
const spot=(name,colour)=>spots[name]??=softSpot(colour)

// From 0 to 1 within half a second after the pickup and back at the end.
const IN_SECONDS=.5,OUT_SECONDS=.8
export const auraPower=(effect,ticks)=>effect?Math.max(0,Math.min(1,(ticks-effect.start)*STEP/IN_SECONDS,(effect.until-ticks)*STEP/OUT_SECONDS)):0
const carriers=(units,effects,kind,ticks,draw)=>{
  const power=effects.map(e=>auraPower(e[kind],ticks))
  // One colony after the other. Changing the picture for every virus would
  // cost the graphics card more than the drawing itself.
  for(const [team,strength] of power.entries())if(strength)for(const u of units)if(u.team===team)draw(u,strength)
}

// Drawing thousands of small strokes costs far more than copying a picture.
// Draw every direction once and pick the nearest one for each virus. Rows hold
// the stages of a movement, `span` is the width of one picture in field units.
// The pictures fill lines of a sheet that fits any graphics card.
const SHEET=2048
export function wheel(frames,size,sector,paint,rows=1,span=32){
  const el=document.createElement('canvas'),columns=Math.min(frames*rows,Math.floor(SHEET/size))
  const place=n=>[n%columns*size,Math.floor(n/columns)*size]
  el.width=columns*size;el.height=Math.ceil(frames*rows/columns)*size
  const c=el.getContext('2d')
  for(let row=0;row<rows;row++)for(let i=0;i<frames;i++){
    const [left,top]=place(row*frames+i)
    c.save()
    // Nothing may spill into the neighbour.
    c.beginPath();c.rect(left,top,size,size);c.clip()
    c.translate(left+size/2,top+size/2);c.rotate(i*sector/frames);c.scale(size/span,size/span)
    paint(c,i*sector/frames,rows>1?row/(rows-1):0)
    c.restore()
  }
  return (target,angle,x,y,half,stage=0)=>{
    const i=((Math.round(angle/sector*frames)%frames)+frames)%frames
    const n=Math.round(stage*(rows-1))*frames+i
    target.drawImage(el,n%columns*size,Math.floor(n/columns)*size,size,size,x-half,y-half,2*half,2*half)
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

// Velocity trembles from tick to tick. The eye follows a calm heading, so ease
// it in match time, equal at every frame rate. A resting virus throws no sparks.
const headings=new WeakMap()
export function heading(u,time){
  let h=headings.get(u)
  if(!h)headings.set(u,h={vx:u.vx,vy:u.vy,at:time,x:0,y:0,speed:0})
  if(time!==h.at){
    const k=1-Math.exp(-Math.max(0,Math.min(.2,time-h.at))/.2)
    h.vx+=(u.vx-h.vx)*k;h.vy+=(u.vy-h.vy)*k;h.at=time
  }
  const n=Math.sqrt(h.vx*h.vx+h.vy*h.vy)||1
  h.x=h.vx/n;h.y=h.vy/n;h.speed=Math.min(1,n/26)
  return h
}
const part01=v=>v-Math.floor(v)

// Caffeine. Violet sparks stay behind each virus and burn out. Draw them
// beneath the swarm. The owner chose this look on 29 December 2026, 20:16.
const SPARKS=3
export function paintSparks(c,units,effects,time,ticks){
  if(!effects.some(e=>auraPower(e.rush,ticks)))return
  const violet=spot('spark','#b06cff')
  c.save()
  carriers(units,effects,'rush',ticks,(u,power)=>{
    // The course follows the match, also when reduced motion stops the sparks.
    const h=heading(u,ticks*STEP)
    if(h.speed<.05)return
    for(let i=0;i<SPARKS;i++){
      const f=part01(time*1.7+u.phase+i/SPARKS),side=4*Math.sin(u.phase*7+i*2.4),r=4.2*(1-f)+1.2,a=.95*power*h.speed*(1-f)
      if(a<.03)continue
      const x=u.x-h.x*(7+20*f)-h.y*side,y=u.y-h.y*(7+20*f)+h.x*side
      c.globalAlpha=a
      c.drawImage(violet,x-r,y-r,2*r,2*r)
    }
  })
  c.restore()
}

// A virus in the air draws a pale streak, longer at speed.
export function paintFlights(c,units){
  const gust=streaks.gust??=wheel(48,40,TAU,g=>{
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

// Budding. The nucleus of the dividing cell parts into two, threads of the
// spindle stretch between the poles, then the halves come together again. The
// nuclei look like that of the virus itself, in the colour of the colony. The
// owner chose this on 29 December 2026, 20:16.
// The light always falls from the upper left, whatever the turn of the cell.
function paintNucleus(g,x,colour,turn,r){
  g.beginPath();g.arc(x,0,r,0,TAU)
  g.fillStyle=colour;g.fill();g.fillStyle='#02142199';g.fill()
  g.strokeStyle=colour;g.lineWidth=.42*r;g.stroke()
  const at=-.75*Math.PI-turn
  g.beginPath();g.arc(x+.54*r*Math.cos(at),.54*r*Math.sin(at),.4*r,0,TAU);g.fillStyle='#fff';g.fill()
}
const paintSpindle=colour=>(g,turn,apart)=>{
  const x=3.15*apart,r=2.15-.6*apart
  g.fillStyle='#04202e'
  g.beginPath();g.ellipse(0,0,3.1+2*apart,3.1+.8*apart,0,0,TAU);g.fill()
  g.strokeStyle=colour+Math.round(115*apart).toString(16).padStart(2,'0');g.lineWidth=.38
  for(const bow of [-3.4,0,3.4]){g.beginPath();g.moveTo(-x,0);g.quadraticCurveTo(0,bow*apart,x,0);g.stroke()}
  for(const side of apart?[-1,1]:[1])paintNucleus(g,side*x,colour,turn,r)
}

const spindles=shelf(),SPINDLE_STAGES=16,SPINDLE_SPAN=13
export function paintAuras(c,units,effects,time,ticks,players){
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
  carriers(units,effects,'budding',ticks,(u,power)=>{
    const colour=players[u.team].color-1,spindle=spindles[colour]??=wheel(40,40,Math.PI,paintSpindle(palette[colour]),SPINDLE_STAGES,SPINDLE_SPAN)
    c.globalAlpha=power
    spindle(c,2*u.phase+.35*time,u.x,u.y,SPINDLE_SPAN/2,swell(1.5*time,u.phase)**1.5)
  })
  // Biophobia. Three small arrows push outwards and turn slowly.
  const arrows=streaks.arrows??=wheel(40,64,TAU/3,g=>{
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
