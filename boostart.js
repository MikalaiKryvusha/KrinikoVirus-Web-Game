// One vector drawing for the map, help and timer. Only the compact timer
// drops the six-sided surround. Animation never advances the simulation.
import { EXPIRY_WARNING } from './boostrules.js'
const boostMotion=matchMedia('(prefers-reduced-motion: reduce)')
const turn=Math.PI*2
const shell=new Path2D('M-2 -22Q0 -23 2 -22L18 -13Q20 -12 20 -10V10Q20 12 18 13L2 22Q0 23 -2 22L-18 13Q-20 12 -20 10V-10Q-20 -12 -18 -13Z')
const bolt=new Path2D('M2 -14H11L2 -3H10L-7 15L-3 3H-11Z')
const facet=new Path2D('M11 -14L-2 0L10 -3L-7 15L1 1L-11 3L2 -14Z')
const drop=new Path2D('M0 -15C-1 -11 -11 -3 -11 4A11 11 0 0 0 11 4C11 -3 1 -11 0 -15Z')
const glint=new Path2D('M0 -1Q.1 -.1 1 0Q.1 .1 0 1Q-.1 .1 -1 0Q-.1 -.1 0 -1Z')

function tint(gradient,...stops){
  stops.forEach((value,i)=>gradient.addColorStop(i/(stops.length-1),value))
  return gradient
}
function ink(c,path,fill,line,width){
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(path)}
}
function star(c,x,y,r){
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  ink(c,glint,'white')
  c.restore()
}

// A narrow highlight travels down the blade while short arcs jump away
// from its edges. The bolt itself stays solid, even between discharges.
function rushGlyph(c,t){
  const phase=t/1.5%1
  const charge=Math.sin(Math.PI*phase)**8
  const y=phase*54-27
  ink(c,bolt,tint(c.createLinearGradient(0,y-12,0,y+12),'#d079ff','#fffaff','#b99bff'),'#f7ddff',1.25)
  ink(c,facet,'#fff9')
  c.save()
  c.globalAlpha*=charge
  ink(c,bolt,'#fff9')
  for(const sign of [-1,1]){
    c.save()
    c.scale(sign,sign)
    c.beginPath()
    c.moveTo(-2,-9)
    c.lineTo(-8,-8+Math.sin(phase*turn*3))
    c.lineTo(-7,-12)
    c.lineTo(-14,-7)
    c.strokeStyle='#e7c4ff';c.lineWidth=1.35;c.stroke()
    star(c,-14,-7,3)
    c.restore()
  }
  c.restore()
}

// Two liquid surfaces move in opposite directions inside the same droplet.
function reserveGlyph(c,t){
  const angle=turn*t/3
  ink(c,drop,tint(c.createLinearGradient(0,-14,0,14),'#d9ff93','#13aa76','#064d68'))
  c.save()
  c.clip(drop)
  for(const side of [-1,1]){
    const level=2+2.5*Math.sin(angle)+side*1.3
    const tilt=4*Math.cos(angle)*side
    c.beginPath()
    c.moveTo(-12,level+tilt)
    c.bezierCurveTo(-3,level+tilt,3,level-tilt,12,level-tilt)
    c.lineTo(12,16);c.lineTo(-12,16);c.closePath()
    c.fillStyle=side<0?'#9bffb4':tint(c.createLinearGradient(0,level-3,0,15),'#ceff70','#43f894','#02b8ad')
    c.fill()
  }
  for(let i=0;i<3;i++){
    const f=(t/3+i/3)%1
    c.beginPath()
    c.arc((i-1)*4+Math.sin(f*turn),14-f*22,1.35*Math.sin(Math.PI*f),0,turn)
    c.fillStyle='#edfff1';c.fill()
  }
  c.restore()
  ink(c,drop,null,'#ceffaf',1.6)
  c.beginPath();c.moveTo(-7,1);c.quadraticCurveTo(-7,4,-6,6)
  c.strokeStyle='white';c.lineWidth=2;c.stroke()
  star(c,6,-3+1.5*Math.cos(angle),2.6+Math.sin(angle))
}

// Successive wave fronts radiate from a bright, pulsing nucleus.
function waveGlyph(c,t){
  const phase=t%1
  for(let i=0;i<3;i++){
    const f=(i+phase)/3
    const radius=4.5+13*f
    c.save()
    c.globalAlpha*=Math.sin(Math.PI*f)**.75
    c.lineWidth=3.8-1.6*f
    c.strokeStyle=tint(c.createLinearGradient(0,-radius,0,radius),'#3976ff','#c4ffff','#338dff')
    for(const a of [0,Math.PI]){
      c.beginPath()
      c.arc(0,0,radius,a-.82,a+.82)
      c.stroke()
    }
    c.restore()
  }
  const r=4+.7*Math.cos(turn*phase)
  c.beginPath();c.arc(0,0,r,0,turn)
  c.fillStyle=tint(c.createRadialGradient(-1,-1,0,0,0,r),'white','#9dffff','#26c3ff')
  c.fill()
}

// Translucent shell with a clear core, blue edge and a curved highlight.
export function sphereGlyph(c,t=0,small=false){
  const blue=c.createRadialGradient(0,0,0,0,0,17)
  blue.addColorStop(0,'#2c78ff04')
  blue.addColorStop(.52,'#286aff12')
  blue.addColorStop(.77,'#337bff65')
  blue.addColorStop(.9,'#73bcffbf')
  blue.addColorStop(.96,'#a4d6ff9e')
  blue.addColorStop(1,'#2975ff00')
  c.beginPath();c.arc(0,0,17,0,turn);c.fillStyle=blue;c.fill()
  c.beginPath();c.arc(0,0,13.4,3.55,4.52)
  c.lineCap='round';c.lineWidth=1.6;c.strokeStyle='#e6fbffe0';c.stroke()
  if(!small){
    const angle=3.95+.38*Math.sin(turn*t/3)
    star(c,13.4*Math.cos(angle),13.4*Math.sin(angle),3.7)
    star(c,4,4,4+Math.sin(turn*t))
  }
}

// Twin fangs snap shut. The amber nucleus stays visible at timer scale.
function berserkGlyph(c,t){
  const bite=(1-Math.cos(turn*t))**3/8
  for(const sign of [-1,1]){
    c.save()
    c.scale(sign,1)
    c.rotate(.23*bite)
    c.beginPath()
    c.moveTo(2,-13);c.lineTo(13,-8);c.quadraticCurveTo(14,6,3,14)
    c.lineTo(6,0);c.lineTo(2,-4);c.lineTo(7,-4);c.closePath()
    c.fillStyle=tint(c.createLinearGradient(0,-12,0,14),'#ef283e','#ff974c','#fff0ad')
    c.strokeStyle='#ffeaca';c.lineWidth=1.15;c.fill();c.stroke()
    c.restore()
  }
  star(c,0,1,3+3*bite)
}

// Three membrane lobes open around a hot core, scattering sparks.
function bombGlyph(c,t){
  const f=t/1.5%1
  c.save()
  c.rotate(f*turn/3)
  for(let i=0;i<3;i++){
    c.rotate(turn/3)
    c.beginPath()
    c.arc(0,-8,5+Math.sin(f*Math.PI),-.3,Math.PI+.3)
    c.lineWidth=3.5;c.strokeStyle='#ffe967';c.stroke()
    star(c,0,-10-5*f,3*(1-f))
  }
  c.restore()
  star(c,0,0,5+2*Math.cos(f*turn))
}

// A glowing growth marker with three rising petals.
function stimulantGlyph(c,t){
  c.save()
  c.rotate(Math.PI/4)
  c.fillStyle=tint(c.createLinearGradient(-7,-7,7,7),'#fffceb','#ffc75e','#ff739f')
  c.fillRect(-6,-6,12,12)
  c.restore()
  for(let i=0;i<3;i++){
    const f=(t/2+i/3)%1
    c.save()
    c.rotate(i*turn/3)
    c.translate(0,-8-6*f)
    c.globalAlpha*=Math.sin(f*Math.PI)
    c.beginPath();c.moveTo(-5,2);c.lineTo(0,-2);c.lineTo(5,2)
    c.strokeStyle='#ffcbf0';c.lineWidth=2.8;c.stroke()
    c.restore()
  }
}

// One cell divides into two with a slight rotation and a bright nucleus.
function divisionGlyph(c,t){
  const phase=turn*t/2
  const spread=4.8-3.4*Math.cos(phase)
  c.save()
  c.rotate(-.64+.18*Math.sin(phase))
  for(const sign of [-1,1]){
    const x=sign*spread
    c.beginPath()
    c.arc(x,0,9-spread*.22,0,turn)
    c.fillStyle=tint(c.createRadialGradient(x,0,0,x,0,9),'#cbffff','#24cab9cc','#127f8655')
    c.fill()
    c.lineWidth=1.6;c.strokeStyle='#d5fff9';c.stroke()
    c.beginPath();c.arc(x,-.5,2.7,0,turn);c.fillStyle='#fff4f8';c.fill()
  }
  c.restore()
  star(c,8,7,3.8+Math.sin(phase))
}

// Uneven retreating chevrons move away from a steady central eye.
function phobiaGlyph(c,t){
  const phase=turn*t
  for(const sign of [-1,1]){
    c.save()
    c.scale(sign,1)
    c.translate(2*Math.sin(phase),.8*Math.sin(3*phase))
    c.beginPath();c.moveTo(9,-7);c.lineTo(14,0);c.lineTo(9,7)
    c.lineWidth=2.8;c.strokeStyle='#ff7188';c.stroke()
    c.restore()
  }
  c.beginPath()
  c.ellipse(0,0,6,9,0,0,turn)
  c.fillStyle='#ffebea';c.fill()
  c.beginPath();c.ellipse(0,0,2.4,6,0,0,turn)
  c.fillStyle='#8c0f44';c.fill()
}

export const boostArt={
  rush:{color:'#c493ff',shade:'#893aff',draw:rushGlyph},
  reserve:{color:'#a5ff91',shade:'#08cd8c',draw:reserveGlyph},
  wave:{color:'#73e5ff',shade:'#208dff',draw:waveGlyph},
  immunity:{color:'#91baff',shade:'#305bff',draw:sphereGlyph},
  berserk:{color:'#ff9c78',shade:'#ff273c',draw:berserkGlyph},
  biobomb:{color:'#ffed73',shade:'#f8950b',draw:bombGlyph},
  fertility:{color:'#ffa9df',shade:'#dd249d',draw:stimulantGlyph},
  budding:{color:'#81fff0',shade:'#00c7aa',draw:divisionGlyph},
  phobia:{color:'#ff8699',shade:'#cd164a',draw:phobiaGlyph}
}

// A 2x/3x backing surface keeps small symbols sharp. Only visible icons
// are redrawn, at most 30 times per second per canvas.
export function drawBoostCanvas(canvas,kind,seconds,framed=false){
  const index=boostMotion.matches ? -1 : Math.floor(seconds*30)
  if(canvas.phase===index && canvas.kind===kind)return
  canvas.phase=index
  canvas.kind=kind
  const c=canvas.getContext('2d')
  const size=canvas.width
  c.clearRect(0,0,size,size)
  drawBoost(c,kind,size/2,size/2,framed?size*.72:size,seconds,framed)
}

// Pulse for the last seconds of simulation time. With reduced
// motion, ask the caller to outline its shape at full opacity instead.
export function applyExpiryWarning(c,remaining=Infinity){
  if(remaining>EXPIRY_WARNING)return false
  if(boostMotion.matches)return true
  c.globalAlpha*=.68+.32*Math.cos(turn*remaining)
  return false
}

function boostShell(c,{color,shade},t,outline){
  const pulse=(1+Math.cos(turn*t/3))/2
  const halo=c.createRadialGradient(0,0,14,0,0,36+6*pulse)
  c.fillStyle=tint(halo,shade+'bd',shade+'28',shade+'00')
  c.fillRect(-43,-43,86,86)
  ink(c,shell,tint(c.createLinearGradient(0,-22,0,22),'#193047','#060e23','#03142b'),'#041323',4)
  ink(c,shell,tint(c.createRadialGradient(0,2,1,0,0,23),shade+'72',shade+'13',color+'52'),
    tint(c.createLinearGradient(-13,-19,13,19),'#ffffff',color,shade,color),1.6)
  c.save()
  c.setLineDash([4,62])
  c.lineDashOffset=-t*22
  c.globalAlpha*=.55+.45*pulse
  ink(c,shell,null,'#ffffff',1.45)
  c.restore()
  if(outline)ink(c,shell,null,'#ffffff',2.4)
}

export function drawBoost(c,kind,x,y,size,seconds,framed=false,remaining=Infinity){
  const art=boostArt[kind]
  const t=boostMotion.matches ? .4 : seconds
  const scale=size/(framed?46:36)
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.lineJoin=c.lineCap='round'
  const outline=applyExpiryWarning(c,remaining)
  if(framed)boostShell(c,art,t,outline)
  art.draw(c,t)
  c.restore()
}
