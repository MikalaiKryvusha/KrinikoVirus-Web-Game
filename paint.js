import { randomSource, RADIUS, palette, STEP, DEATH_SECONDS } from './match.js'
import { WAVE_RADIUS } from './boostrules.js'
import { applyExpiryWarning, drawBoost, sphereGlyph } from './boostart.js'
import { ZONE_RADIUS } from './objectives.js'

const colors = palette
function paintBoost(c,m,time){
  const {item,effects}=m.boosts
  for(const active of effects.flatMap(Object.values)){
    const age=(m.ticks-active.from)*STEP
    if(age<.65){
      c.save()
      c.globalAlpha=1-age/.65
      const bomb=active.kind==='biobomb'
      const radius=active.kind==='wave'||bomb?WAVE_RADIUS:55
      const front=10+(radius-10)*(1-(1-age/.65)**2)
      if(bomb){
        glow(c,active.x,active.y,front,'#ffb21eb0')
        disk(c,active.x,active.y,front*.82,null,'#ffe967',5)
      }
      disk(c,active.x,active.y,front,null,colors[m.players[active.owner].color-1],4)
      c.restore()
    }
  }
  if(!item)return
  const size=Math.max(46,24*m.w/c.canvas.clientWidth)
  drawBoost(c,item.kind,item.x,item.y,size,time,true,(item.until-m.ticks)*STEP)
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
// Rasterize once for all protected cells. Keep the centre transparent.
let bubble
function sphereSprite(){
  if(bubble)return bubble
  bubble=layer(72)
  const c=bubble.getContext('2d')
  c.translate(36,36)
  c.scale(2,2)
  c.lineJoin='round'
  sphereGlyph(c,0,true)
  return bubble
}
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
  glow(c,w*.48,h*.82,d*.62,'#167b9145')
  glow(c,w*.42,h*.08,d*.55,'#1b91a02b')
  // Leave the distant colony haze on the cached base. Nearer sprites
  // move independently without repainting the full particle field.
  const cells=[]
  function stamp(t,x,y,size,opacity,depth) {
    const angle=rand()*6.28
    if(depth){
      cells.push({t,x,y,size,opacity,angle,depth})
      return
    }
    c.save()
    c.translate(x,y); c.rotate(angle); c.globalAlpha=opacity
    c.drawImage(art[t],-size/2,-size/2,size,size)
    c.restore()
  }
  for(const t of [0,1]) {
    for(let i=0;i<58;i++) {
      const a=rand(), b=rand()
      const x=Math.pow(a,1.7)*(compact?.28:.39)
      const y=.12+b*.92
      stamp(t,(t?1-x:x)*w,(t?1-y:y)*h,d*(.03+.16*rand()**4),.15+.66*rand(),i%4===0?.55:0)
    }
    const items=compact?[[.08,.64,.75],[.182,.94,.31],[.05,.17,.23],[.21,.31,.16]]:[[.095,.64,.64],[.238,.86,.25],[.10,.21,.17],[.24,.42,.114]]
    for(const [x,y,size] of items) stamp(t,(t?1-x:x)*w,(t?1-y:y)*h,size*d,1,1+size)
  }
  for(const [x,y,size,id] of [[.33,.12,.17,0],[.45,.07,.07,0],[.60,.14,.12,1],
    [.39,.87,.13,0],[.55,.91,.20,0],[.60,.79,.07,1],[.69,.94,.10,1]]){
    stamp(id,x*w,y*h,d*size,.29,.8)
  }
  // The field's random streams never depend on the time spent in a menu.
  const motes=Array.from({length:72},()=>({x:rand()*w,y:rand()*h,phase:rand()*6.28}))
  return {base:el,cells,motes}
}

export function paintMenu(c,scene,time){
  const {base,cells,motes}=scene
  const scale=Math.min(base.width,base.height)
  c.save()
  c.drawImage(base,0,0)
  for(const p of motes){
    const a=p.phase+time*.34
    c.globalAlpha=.38+.25*Math.sin(a*2)
    disk(c,p.x+scale*.018*Math.sin(a),p.y+scale*.025*Math.cos(a*.8),scale*.0024,'#c7ffff')
  }
  for(const v of cells){
    const a=time*(.23+.055*v.depth)+v.angle
    const d=scale*.022*v.depth
    c.save()
    c.translate(v.x+d*Math.sin(a),v.y+d*Math.cos(a*1.35))
    c.rotate(v.angle+(v.t?1:-1)*time*.036*v.depth)
    c.globalAlpha=v.opacity
    c.drawImage(art[v.t],-v.size/2,-v.size/2,v.size,v.size)
    c.restore()
  }
  c.restore()
}

const objectiveScale=(m,width)=>Math.max(1,m.w/Math.max(1,width)*.64)
const quietObjectives=matchMedia('(prefers-reduced-motion: reduce)')

export function flagGeometry(p,m,width,height) {
  const underControls=p.x>m.w-110*m.w/width
  const minY=43+(underControls?56*m.h/height:0)
  let y=p.y
  // Mount a command flag on the rim so that the control point cannot
  // hide its cloth. Hit testing uses this same geometry and the real base.
  if(m.objective?.points){
    const r=34*objectiveScale(m,width)
    for(const point of m.objective.points){
      if(Math.hypot(p.x-point.x,p.y-point.y)<r+15)y=Math.min(y,point.y-r+4)
    }
  }
  return {x:p.x,y:Math.max(y,minY),side:p.x>m.w-36?-1:1}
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

function growthMarker(c,{x,y,life},time){
  // The expiry cue belongs to this marker only. Keep other sites and flags opaque.
  c.save()
  const outline=applyExpiryWarning(c,life)
  glow(c,x,y,32,'#ffb43c56')
  for(let j=0;j<6;j++){
    const a=time*.48+j*Math.PI/3
    const r=24+4*Math.sin(time*2+j)
    disk(c,x+Math.cos(a)*r,y+Math.sin(a)*r,2.4,'#ffe58fbd')
  }
  const half=(12+1.6*Math.sin(time*3))*.72
  c.translate(x,y)
  c.rotate(Math.PI/4)
  c.fillStyle='#ffcb5c'
  c.fillRect(-half,-half,2*half,2*half)
  if(outline){
    c.strokeStyle='#fff'
    c.lineWidth=2.4
    c.strokeRect(-half,-half,2*half,2*half)
  }
  disk(c,0,0,5,'#fffada')
  c.restore()
}

// The two control points stay marked when a swarm leaves.
function paintObjective(c,m,time){
  const o=m.objective
  const scale=objectiveScale(m,c.canvas.clientWidth)
  c.save()
  c.textAlign='center'
  c.textBaseline='middle'
  c.lineCap=c.lineJoin='round'
  if(o.points){
    for(const p of o.points){
      c.save()
      c.translate(p.x,p.y)
      c.scale(scale,scale)
      const owner=m.players.find(q=>q.team===p.team)
      const col=owner?colors[owner.color-1]:'#ffffff'
      if(p.contested){
        // Keep the face and its white edge steady. Only the light outside
        // the point shifts between pearl white and pale gold.
        const warmth=quietObjectives.matches?.6:.5+.5*Math.cos(time*Math.PI/1.5)
        const halo=c.createRadialGradient(0,0,28,0,0,63+4*warmth)
        const light='255,'+Math.round(255-41*warmth)+','+Math.round(255-130*warmth)
        halo.addColorStop(0,'rgba('+light+',.62)')
        halo.addColorStop(.24,'rgba('+light+',.37)')
        halo.addColorStop(.60,'rgba('+light+',.11)')
        halo.addColorStop(1,'rgba('+light+',0)')
        disk(c,0,0,68,halo)
      }else if(owner)glow(c,0,0,59,col+'55')
      disk(c,0,0,ZONE_RADIUS+1,p.contested?'#021324':'#021324dc','#021324',4)
      disk(c,0,0,ZONE_RADIUS,col+(owner?'50':'19'),col,2)
      c.save()
      c.setLineDash([3,5.9])
      disk(c,0,0,34,null,col+'c9',2)
      c.restore()
      c.fillStyle=col
      c.font='bold 25px system-ui'
      c.fillText(p.name,0,0)
      if(p.team){
        c.fillStyle='#061425'
        c.beginPath()
        c.roundRect(-23,19,46,22,10)
        c.fill();c.strokeStyle=col;c.lineWidth=1.5;c.stroke()
        c.fillStyle=col;c.font='bold 15px system-ui'
        c.fillText('◆ '+p.team,0,30)
      }
      c.restore()
    }
  }else{
    const f=o.flag
    const col=f.player===null?'#ffe9a8':colors[m.players[f.player].color-1]
    c.translate(f.x,f.y)
    c.scale(scale,scale)
    // Keep the cloth inside the field, including along the top edge.
    const up=f.y<70*scale?1:-1,side=f.x>m.w-54*scale?-1:1
    const wave=4*Math.sin(time*3)
    // Both fabric curves move by wave/8 at their midpoint.
    glow(c,side*22,up*(43-wave/8),57,'#ffb317bc')
    disk(c,0,0,13,null,'#251703',5)
    disk(c,0,0,13,null,col,3)
    if(f.player===null)disk(c,0,0,5,'#fff8cd')
    c.scale(side,-up)
    c.strokeStyle='#43250b';c.lineWidth=6
    c.beginPath();c.moveTo(0,-13);c.lineTo(0,-60);c.stroke()
    c.strokeStyle='#ffdc78';c.lineWidth=3;c.stroke()
    disk(c,0,-61,3.8,'#fffacd','#ae6904')
    c.beginPath();c.moveTo(1,-56)
    c.bezierCurveTo(16,-65,28,-47,44,-56+wave)
    c.lineTo(44,-29+wave)
    c.bezierCurveTo(25,-21,18,-39,1,-29)
    c.closePath()
    c.shadowColor='#ffb416';c.shadowBlur=15
    c.fillStyle='#fff';c.fill()
    c.shadowBlur=0
    c.lineWidth=2;c.strokeStyle='#ffcd4e';c.stroke()
    if(f.team){
      c.scale(side,-up)
      c.fillStyle='#102236';c.font='bold 16px system-ui'
      c.fillText(f.team,side*21,up*42)
    }
  }
  c.restore()
}

// Explanatory scenes use the field artwork without running a match or
// consuming its random stream. The three panels read left to right.
export function illustrate(canvas,topic){
  const c=canvas.getContext('2d')
  c.save()
  c.scale(2,2)
  c.fillStyle='#061524';c.fillRect(0,0,480,132)
  const rand=randomSource(33)
  for(let i=0;i<110;i++)disk(c,rand()*480,rand()*132,rand()+.25,'#b4ffff38')
  const virus=(id,x,y,size=26)=>c.drawImage(sprite(id),x-size/2,y-size/2,size,size)
  const arrow=(x,y,dir=1)=>{
    c.save();c.translate(x,y);c.scale(dir,1)
    c.lineWidth=2.5;c.lineCap='round';c.strokeStyle='#acdedf'
    c.stroke(new Path2D('M-16 0H16M8 -7L16 0 8 7'));c.restore()
  }
  if(topic.startsWith('mode-')){
    const scene={w:1,ticks:30,players:[{color:1,team:1},{color:2,team:2}]}
    function swarm(team,x,y,n){
      for(let j=0;j<n;j++){
        const a=j*2.4,r=10*Math.sqrt(j+1)
        virus(team,x+r*Math.cos(a),y+r*Math.sin(a),22)
      }
    }
    function caption(text,x,y,col='#ffe198'){
      c.fillStyle=col;c.textAlign='center';c.font='bold 17px system-ui'
      c.fillText(text,x,y)
    }
    if(topic==='mode-hunt'){
      for(const [x,team] of [[78,1],[402,0]]){
        swarm(team,x,62,15)
        paintQueen(c,scene,{team,x,y:62})
      }
      arrow(158,64);arrow(322,64)
      virus(1,229,64,42);virus(0,251,64,38)
      glow(c,240,64,26,'#ffb05699')
      disk(c,240,64,11,null,'#fff2c7',2)
    }else if(topic==='mode-domination'){
      for(const [x,contested] of [[121,true],[359,false]]){
        scene.objective={points:[{name:'A',x:x-48,y:53,team:1},
          {name:'B',x:x+48,y:53,team:contested?null:1,contested}]}
        paintObjective(c,scene,.1)
        caption(contested?'+1':'+2',x,118)
      }
      arrow(240,55)
    }else if(topic==='mode-ctf'){
      for(const [x,team] of [[64,null],[218,1],[378,2]]){
        if(team)swarm(team-1,x,83,8)
        scene.objective={flag:{x,y:85,team,player:team?team-1:null}}
        paintObjective(c,scene,1)
      }
      arrow(156,66);arrow(310,66)
    }else if(topic==='mode-last'){
      swarm(0,66,66,12);swarm(1,146,66,6);arrow(236,66);swarm(0,366,66,6)
    }else if(topic==='mode-time'){
      growthMarker(c,{x:85,y:65},1);virus(0,60,46);virus(0,108,76)
      caption('+1',85,116);caption('+',169,70)
      virus(0,232,64,34);virus(1,253,64,34);disk(c,242,64,9,null,'white',2)
      caption('+1',242,116);arrow(322,66);caption('★ 2',406,71)
    }else if(topic==='mode-growth'){
      swarm(0,125,65,21);swarm(1,355,65,6);caption('21 > 6',240,70)
    }else if(topic==='mode-survival'){
      swarm(0,80,66,12);arrow(160,66);caption('1–20',240,71);arrow(320,66)
      disk(c,405,66,28,null,colors[0],3)
      c.strokeStyle='white';c.beginPath();c.moveTo(405,46);c.lineTo(405,66);c.lineTo(422,73);c.stroke()
    }
  }else if(topic==='growth'){
    for(let i=0;i<3;i++){
      const x=78+162*i,n=[2,5,10][i]
      glow(c,x,66,74,'#ffc45029')
      growthMarker(c,{x,y:66},.5)
      for(let j=0;j<n;j++){
        const a=j*2*Math.PI/n+.4,r=39+rand()*9
        virus(0,x+r*Math.cos(a),66+r*Math.sin(a),24)
      }
      if(i<2)arrow(x+81,66)
    }
  }else if(topic==='hunger'){
    for(let i=0;i<3;i++){
      const x=78+162*i,n=[12,6,3][i]
      for(let j=0;j<n;j++){
        const a=j*2.4,r=12*Math.sqrt(j+1)
        virus(0,x+r*Math.cos(a),65+r*Math.sin(a),24)
      }
      if(i<2)arrow(x+81,66)
    }
  }else if(topic==='self'){
    for(const x of [70,356]){
      glow(c,x,85,54,'#36f8db42')
      marker(c,{x,y:85,side:1},0,.5)
    }
    c.beginPath();c.moveTo(92,88);c.bezierCurveTo(158,88,215,32,331,67)
    c.strokeStyle=colors[0];c.setLineDash([6,7]);c.lineWidth=2;c.stroke()
    c.setLineDash([]);arrow(326,67)
    disk(c,73,82,12,'#dcfff762','white',2)
    disk(c,73,82,21,null,'#dcfff769',2)
  }else if(topic==='pull'){
    for(const x of [83,385]){
      glow(c,x,70,95,'#1ccdc832')
      marker(c,{x,y:64,side:1},0,.5)
    }
    for(let i=0;i<15;i++){
      const a=i*2.4,r=13*Math.sqrt(i+1)
      virus(0,83+r*Math.cos(a),69+r*Math.sin(a),22)
    }
    for(let i=0;i<8;i++)virus(0,154+33*i,82+10*Math.sin(i),21)
    arrow(248,49)
  }else if(topic==='combat'){
    for(const id of [0,1]){
      const sign=id?1:-1
      glow(c,240+sign*125,66,140,colors[id]+'28')
      for(let i=0;i<5;i++)for(let j=0;j<3;j++)
        virus(id,240+sign*(46+i*31+rand()*14),31+j*31+rand()*9)
      // Show actual contact, with no suggestion of automatic pursuit.
      for(const y of [34,66,98])virus(id,240+sign*13,y,26)
    }
    for(const y of [34,66,98]){
      glow(c,240,y,26,'#ffb05699')
      disk(c,240,y,10,null,'#fff2c7',2)
      disk(c,240,y,3,'white')
    }
  }else if(topic==='team'){
    for(const [id,x,side] of [[0,70,1],[2,184,1],[1,300,2],[3,414,2]]){
      for(let j=0;j<9;j++){
        const a=j*2.4,r=14*Math.sqrt(j+1)
        virus(id,x+r*Math.cos(a),65+r*Math.sin(a),24)
      }
      disk(c,x,66,15,colors[id],'#041424',3)
      c.fillStyle='#061526';c.textAlign='center';c.font='bold 18px system-ui';c.fillText(String(side),x,72)
    }
  }else{
    controller(c)
    disk(c,52,62,16,null,colors[0],2);disk(c,52,62,3,colors[0])
    arrow(102,62,-1);arrow(378,62)
    marker(c,{x:414,y:83,side:1},0,1)
  }
  c.restore()
}

// Original glass controller. Only the short grip outline follows the
// Nano reference. Highlight the stick, A and menu used in the lesson.
function controller(c){
  c.save()
  c.translate(240,66)
  glow(c,-60,-5,115,'#07d9c63a')
  glow(c,68,0,96,'#862aaf4a')
  const body=new Path2D('M-65 -50H65Q99 -50 105 -19L111 17C117 52 96 62 77 54Q68 50 53 50H-53Q-68 50 -77 54C-96 62 -117 52 -111 17L-105 -19Q-99 -50 -65 -50Z')
  const edge=c.createLinearGradient(-94,-50,94,50)
  edge.addColorStop(0,'#83ffed');edge.addColorStop(.6,'#37abc7');edge.addColorStop(1,'#e397ff')
  const glass=c.createLinearGradient(-25,-50,0,54)
  glass.addColorStop(0,'#21516a');glass.addColorStop(.38,'#0c2940');glass.addColorStop(1,'#061024')
  c.lineCap=c.lineJoin='round'
  for(const s of [-1,1]){
    c.save();c.scale(s,1);c.fillStyle='#38728b'
    c.fill(new Path2D('M42 -50V-55H67Q84 -55 96 -46V-36Z'))
    c.restore()
  }
  c.fillStyle=glass;c.strokeStyle=edge;c.lineWidth=2
  c.shadowColor='#36dbc680';c.shadowBlur=15;c.fill(body);c.stroke(body)
  c.shadowBlur=0
  c.save();c.clip(body)
  c.fillStyle='#94ffef0b'
  c.fill(new Path2D('M-110 8L66 -52H-110ZM-112 14L74 -52H90L-100 24Z'))
  for(const s of [-1,1]){
    c.save();c.scale(s,1)
    c.strokeStyle=s===1?'#e495ff8c':'#59fff1a3';c.lineWidth=1.5
    c.stroke(new Path2D('M67 52L84 32Q97 17 95 -9M55 46L74 24H85'))
    for(let i=0;i<3;i++)disk(c,89+i*4,32-i*6,1.8,colors[s===1?4:0])
    c.restore()
  }
  c.restore()
  for(const [x,y,tint] of [[-65,-15,colors[0]],[32,17,'#68abc8']]){
    disk(c,x,y,20,'#041323',tint,1.7)
    disk(c,x,y,16,'#18445a','#3e788b')
    disk(c,x,y-2,12,'#0a1c30',tint,1.2)
    disk(c,x,y-2,4,tint)
  }
  disk(c,-32,17,20,'#051527','#225677')
  c.fillStyle='#2c5472';c.strokeStyle='#7db7d2';c.lineWidth=1.4
  const cross=new Path2D('M-37 1H-27V12H-16V22H-27V33H-37V22H-48V12H-37Z')
  c.fill(cross);c.stroke(cross)
  c.textAlign='center';c.textBaseline='middle';c.font='bold 14px Segoe UI'
  for(const [x,y,key,color] of [[67,-33,'Y','#ffd979'],[48,-14,'X','#78cfff'],[86,-14,'B','#ff789a'],[67,5,'A',colors[0]]]){
    if(key==='A')glow(c,x,y,21,'#37fff881')
    disk(c,x,y,10,key==='A'?color:'#0a1c33',color,1.4)
    c.fillStyle=key==='A'?'#062439':color;c.fillText(key,x,y)
  }
  glow(c,0,-30,27,'#30efd56b')
  c.drawImage(sprite(0),-16,-46,32,32)
  disk(c,-21,-12,8,'#0b263e','#6096b0')
  disk(c,21,-12,8,'#0b263e',colors[0],1.6)
  c.strokeStyle='#91bace';c.strokeRect(-25,-16,5,5);c.strokeRect(-22,-13,5,5)
  c.strokeStyle=colors[0];c.lineWidth=1.5
  for(const y of [-15,-12,-9]){c.beginPath();c.moveTo(17,y);c.lineTo(25,y);c.stroke()}
  c.restore()
}

// A Queen is a normal moving virus. Enlarge only the artwork so the
// marker stays visible over a dense swarm without changing combat.
function paintQueen(c,m,queen){
  c.save()
  c.translate(queen.x,queen.y)
  // Soft rays share the Queen's centre. Only the light shimmers.
  const time=quietObjectives.matches?0:m.ticks*STEP
  glow(c,0,0,34,'#ffb31799')
  for(let i=0;i<5;i++){
    c.save()
    c.rotate(.23+i*Math.PI/5)
    c.scale(1,.095)
    c.globalAlpha=.31+.09*Math.sin(time*2.1+i*2.4)
    glow(c,0,0,38+5*Math.sin(i*4),'#ffdf89cf')
    c.restore()
  }
  c.drawImage(sprite(m.players[queen.team].color-1),-16,-16,32,32)
  const powers=m.boosts?.effects[queen.team]
  if(powers?.immunity)c.drawImage(sphereSprite(),-15,-15,30,30)
  if(powers?.berserk&&queen.spentAt!==powers.berserk.start){
    c.beginPath();c.moveTo(-7,-16);c.lineTo(0,-11);c.lineTo(7,-16)
    c.lineWidth=3;c.strokeStyle='#ffae68';c.stroke()
  }
  c.restore()
}

export function paint(c, m, bg, cursors, previews) {
  const time=m.ticks/60
  c.drawImage(bg,0,0,m.w,m.h)
  for(const u of m.units) {
    const size=18+2*Math.sin(time*3+u.phase)
    c.drawImage(sprite(m.players[u.team].color-1),u.x-size/2,u.y-size/2,size,size)
  }
  const effects=m.boosts?.effects
  if(effects?.some(e=>e.immunity)){
    const sphere=sphereSprite()
    for(const u of m.units)if(effects[u.team].immunity){
      c.drawImage(sphere,u.x-8,u.y-8,16,16)
    }
  }
  if(effects?.some(e=>e.berserk)){
    // A small amber crest disappears as soon as the extra hit is spent.
    c.beginPath()
    for(const u of m.units)if(effects[u.team].berserk && u.spentAt!==effects[u.team].berserk.start){
      c.moveTo(u.x-5,u.y-9);c.lineTo(u.x,u.y-5);c.lineTo(u.x+5,u.y-9)
    }
    c.lineWidth=2.5;c.strokeStyle='#ffae68';c.stroke()
  }
  for(const e of m.effects) {
    const phase=e.age/DEATH_SECONDS
    c.globalAlpha=.5*Math.max(0,1-phase)
    disk(c,e.x,e.y,3+6*phase,null,e.collision?'white':colors[m.players[e.team].color-1],1.25)
  }
  c.globalAlpha=1
  if(m.hunt?.queen)paintQueen(c,m,m.hunt.queen)
  // Keep the site and any flag planted on it above the swarm and its effects.
  for(const p of m.sites)growthMarker(c,p,time)
  if(m.boosts)paintBoost(c,m,time)
  if(m.objective?.points)paintObjective(c,m,time)
  for(const p of m.players) for(const q of p.flags){
    if(previews?.some(view=>view.source===q))continue
    marker(c,flagGeometry(q,m,c.canvas.clientWidth,c.canvas.clientHeight),p.color-1,time)
  }
  if(m.objective?.flag)paintObjective(c,m,time)
  if(previews)for(const preview of previews) {
    c.save()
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
