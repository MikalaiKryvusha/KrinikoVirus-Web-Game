import { randomSource, RADIUS, palette, WAVE_RADIUS, STEP } from './match.js'

const colors = palette
// The field, brief and active timer share the same silhouettes.
export const boostArt={
  rush:{color:'#c6a0ff',path:'M14 2 4 14h7l-1 8 10-13h-7z'},
  reserve:{color:'#9df790',path:'M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0C19 10 14 6 12 2Z M9 15q0 3 3 3'},
  wave:{color:'#68daff',path:'M5 5Q-1 12 5 19 M8 8Q5 12 8 16 M19 5Q25 12 19 19 M16 8Q19 12 16 16 M12 11v2'}
}
const boostShapes={}
function paintBoost(c,m,time){
  const {item,active}=m.boosts
  if(active){
    const age=(m.ticks-active.from)*STEP
    if(age<.65){
      c.save()
      c.globalAlpha=1-age/.65
      const radius=active.kind==='wave'?WAVE_RADIUS:55
      disk(c,active.x,active.y,10+radius*(1-(1-age/.65)**2),null,colors[m.players[active.owner].color-1],4)
      c.restore()
    }
  }
  if(!item)return
  const {kind,x,y}=item,{color,path}=boostArt[kind]
  c.save()
  c.translate(x,y)
  const scale=Math.max(1,21*m.w/c.canvas.clientWidth/46)*(1+.045*Math.sin(time*5))
  c.scale(scale,scale)
  if((item.until-m.ticks)*STEP<3)c.globalAlpha=.72+.28*Math.sin(time*13)
  glow(c,0,0,46,color+'60')
  c.lineJoin=c.lineCap='round'
  c.beginPath()
  for(let i=0;i<6;i++)c.lineTo(23*Math.sin(i*Math.PI/3),23*Math.cos(i*Math.PI/3))
  c.closePath()
  c.fillStyle='#06132b'
  c.fill()
  c.lineWidth=2.4;c.strokeStyle=color;c.stroke()
  c.scale(1.32,1.32)
  c.translate(-12,-12)
  const glyph=boostShapes[kind]??=new Path2D(path)
  if(kind==='rush'){c.fillStyle=color;c.fill(glyph)}
  c.stroke(glyph)
  c.restore()
}
const shades = ['#006b82','#922049','#2448ab','#af4f14','#8031b3','#3d843a','#736344','#8e266b']
function disk(c,x,y,r,fill,line,width=1) {
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  if (fill) { c.fillStyle=fill; c.fill() }
  if (line) { c.strokeStyle=line; c.lineWidth=width; c.stroke() }
}
function glow(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,color.slice(0,7)+'00')
  disk(c,x,y,r,g)
}
function layer(w,h=w) {
  const el=document.createElement('canvas')
  el.width=w; el.height=h
  return el
}

// Synthesize the liquid texture once per size. The match does no shader readback.
function liquid() {
  const el=layer(800,600)
  const gl=el.getContext('webgl2',{alpha:false, antialias:false})
  if (!gl) return null
  const p=gl.createProgram()
  for (const [type,src] of [[gl.VERTEX_SHADER,`#version 300 es
    void main() {
      vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`],[gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    out vec4 pixel;
    float hash(vec2 p) { return fract(sin(dot(p,vec2(21.3,71.9)))*4342.73); }
    float noise(vec2 p) {
      vec2 i=floor(p), u=fract(p);
      u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
        mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
    }
    float fbm(vec2 p) {
      float a=0.,r=.52;
      for(int i=0;i<5;i++){a+=noise(p)*r;p=mat2(1.7,-1.2,1.2,1.7)*p+5.;r*=.52;}
      return a;
    }
    void main(){
      vec2 p=gl_FragCoord.xy/vec2(800.,600.);
      float n=fbm(4.*p+fbm(6.*p));
      vec3 tint=mix(vec3(.01,.29,.34),vec3(.18,.05,.28),smoothstep(.05,1.,p.x*.7+p.y*.3));
      pixel=vec4(vec3(.008,.025,.065)+tint*n*n+.012*hash(gl_FragCoord.xy),1.);
    }`]]) {
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    gl.attachShader(p,shader)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p,gl.LINK_STATUS)) return null
  gl.useProgram(p)
  gl.drawArrays(gl.TRIANGLES,0,3)
  const copy=layer(el.width,el.height)
  copy.getContext('2d').drawImage(el,0,0)
  return copy
}
let texture
export function prepareTexture(){
  texture=liquid()
  return Boolean(texture)
}

function cell(team) {
  const rnd=randomSource(33+team), el=layer(640)
  const c=el.getContext('2d'), col=colors[team], shade=shades[team]
  c.translate(320,320)
  glow(c,0,0,320,col+'62')
  const count=[19,13,16,11,15,12,17,14][team]
  for (let i=0;i<count;i++) {
    c.save()
    c.rotate((i+rnd()*.23)*2*Math.PI/count)
    const h=156+rnd()*40
    c.fillStyle=shade
    c.strokeStyle=col
    c.lineWidth=3
    c.beginPath()
    c.moveTo(-20,-112)
    c.quadraticCurveTo(-3,-140,-9,-h)
    c.lineTo(9,-h)
    c.quadraticCurveTo(3,-140,20,-112)
    c.fill();c.stroke()
    if (team%2) {
      c.beginPath(); c.moveTo(-20,-h+6); c.lineTo(0,-h-24);c.lineTo(20,-h+6);c.closePath()
      c.fillStyle=col; c.fill()
    } else disk(c,0,-h,15,col,'#ceffff',3)
    disk(c,-3,-h-4,5,'#fff9')
    c.restore()
  }
  const g=c.createRadialGradient(-47,-62,0,0,0,143)
  for(const [stop,color] of [[0,col],[.33,shade],[.73,'#041127'],[.93,shade],[1,col]]) g.addColorStop(stop,color)
  disk(c,0,0,144,g,col,5)
  disk(c,0,0,126,null,col+'84',3)
  for(let i=0;i<110;i++){
    const a=6.28*rnd(),r=124*Math.sqrt(rnd())
    disk(c,Math.cos(a)*r,Math.sin(a)*r,1+rnd()*7,col+'44',col+'85',1)
  }
  c.save()
  c.rotate(team?.65:-.45)
  for(let j=0;j<2;j++){
    c.strokeStyle=j?col:'#fff9'
    c.lineWidth=6
    c.lineCap='round'
    c.beginPath()
    for(let i=-85;i<86;i++) c.lineTo(i,Math.sin(i*.07+j*Math.PI)*29+8)
    c.stroke()
  }
  c.restore()
  c.lineCap='round'; c.strokeStyle='#ffffffac'; c.lineWidth=9
  c.beginPath();c.arc(-6,-6,125,3.54,4.55);c.stroke()
  return el
}
const art=[cell(0),cell(1)]
const tiny=[]
function sprite(t){
  if(tiny[t])return tiny[t]
  const image=art[t]??cell(t)
  const el=layer(56), c=el.getContext('2d')
  c.drawImage(image,0,0,56,56)
  disk(c,28,28,7,shades[t],colors[t],3)
  disk(c,25,25,3,'white')
  tiny[t]=el
  return el
}

export function backdrop(w,h,menu) {
  const el=layer(w,h), c=el.getContext('2d'), rand=randomSource(284)
  c.fillStyle='#061727'; c.fillRect(0,0,w,h)
  if (texture) c.drawImage(texture,0,0,w,h)
  const compact=w/h>1.75
  const d=Math.min(w,h)
  glow(c,0,h*.72,w*.75,menu?'#00898977':'#005d6826')
  glow(c,w,h*.28,w*.7,menu?'#9c104b67':'#73255322')
  for(let i=0;i<Math.min(4000,w*h/650);i++) {
    const x=rand()*w,y=rand()*h
    disk(c,x,y,(rand()**5*2+.38)*d/890,rand()>.5?'#b8ffff44':'#afbfe02d')
    if(i%27===0) disk(c,x,y,rand()*d/39,'#bbfaff03','#bdefff11',1)
  }
  if (!menu) return el
  function stamp(t,x,y,size,opacity) {
    c.save()
    c.translate(x,y); c.rotate(rand()*6.28); c.globalAlpha=opacity
    c.drawImage(art[t],-size/2,-size/2,size,size)
    c.restore()
  }
  for(const t of [0,1]) {
    for(let i=0;i<58;i++) {
      const a=rand(), b=rand()
      const x=Math.pow(a,1.7)*(compact?.28:.39)
      const y=.12+b*.92
      stamp(t,(t?1-x:x)*w,(t?1-y:y)*h,d*(.03+.16*rand()**4),.15+.66*rand())
    }
    const items=compact?[[.08,.64,.75],[.182,.94,.31],[.05,.17,.23],[.21,.31,.16]]:[[.095,.64,.64],[.238,.86,.25],[.10,.21,.17],[.24,.42,.114]]
    for(const [x,y,size] of items) stamp(t,(t?1-x:x)*w,(t?1-y:y)*h,size*d,1)
  }
  return el
}

export function flagGeometry(p,m,width,height) {
  const underControls=p.x>m.w-110*m.w/width
  const minY=43+(underControls?56*m.h/height:0)
  return {x:p.x,y:Math.max(p.y,minY),side:p.x>m.w-36?-1:1}
}

function marker(c,q,t,clock) {
  const col=colors[t]
  c.save()
  c.translate(q.x,q.y)
  c.scale(q.side,1)
  c.lineCap='round'
  c.beginPath()
  c.moveTo(0,0)
  c.lineTo(0,-38)
  c.lineWidth=6;c.strokeStyle='#041922';c.stroke()
  c.lineWidth=3;c.strokeStyle='#e2f9f9';c.stroke()
  // Propagate the wave along the cloth. Its hoist stays anchored.
  const phase=clock*2.15 + q.x*.012 + q.y*.02
  function edge(i, side) {
    const f=i/16
    const wave=4*f*Math.sin(phase-f*5)
    c.lineTo(1+f*31,-36+wave+side*(19-3*f))
  }
  c.beginPath();c.moveTo(1,-36)
  for(let i=1;i<=16;i++) edge(i,0)
  for(let i=16;i>=0;i--) edge(i,1)
  c.closePath()
  const fabric=c.createLinearGradient(0,0,32,0)
  for(let i=0;i<=8;i++) {
    fabric.addColorStop(i/8,Math.sin(phase-i*.625)>.3?col:colors[t]+'c9')
  }
  c.fillStyle=shades[t];c.fill()
  c.fillStyle=fabric;c.fill()
  c.strokeStyle='#03111f';c.lineWidth=1.6;c.stroke()
  c.restore()
}

export function paint(c, m, bg, cursors, previews) {
  const time=m.ticks/60
  c.drawImage(bg,0,0,m.w,m.h)
  for(const p of m.sites) {
    const {x,y}=p
    // A small golden seed, with no countdown or filled radius.
    glow(c,x,y,32,'#ffb43c56')
    for(let j=0;j<6;j++){
      const a=time*.48+j*Math.PI/3
      const r=24+4*Math.sin(time*2+j)
      disk(c,x+Math.cos(a)*r,y+Math.sin(a)*r,2.4,'#ffe58fbd')
    }
    const size=12+1.6*Math.sin(time*3)
    c.save()
    c.translate(x,y)
    c.rotate(Math.PI/4)
    c.fillStyle='#ffcb5c'
    c.fillRect(-size*.72,-size*.72,size*1.44,size*1.44)
    disk(c,0,0,5,'#fffada')
    c.restore()
  }
  for(const u of m.units) {
    const size=18+2*Math.sin(time*3+u.phase)
    c.drawImage(sprite(m.players[u.team].color-1),u.x-size/2,u.y-size/2,size,size)
  }
  for(const e of m.effects) {
    c.globalAlpha=Math.max(0,1-e.age/.42)
    disk(c,e.x,e.y,6+e.age*55,null,e.collision?'white':colors[m.players[e.team].color-1],2)
  }
  c.globalAlpha=1
  if(m.boosts)paintBoost(c,m,time)
  for(const p of m.players) for(const q of p.flags)
    marker(c,flagGeometry(q,m,c.canvas.clientWidth,c.canvas.clientHeight),p.color-1,time)
  if(previews)for(const preview of previews) {
    c.save()
    c.globalAlpha=.72
    const q=flagGeometry(preview,m,c.canvas.clientWidth,c.canvas.clientHeight)
    c.translate(q.x,q.y)
    c.scale(1.55,1.55)
    marker(c,{x:0,y:0,side:q.side},preview.color-1,time)
    c.restore()
  }
  for(const cursor of cursors||[]) {
    disk(c,cursor.x,cursor.y,18,null,colors[cursor.color-1],3)
    disk(c,cursor.x,cursor.y,3,'white')
  }
}
