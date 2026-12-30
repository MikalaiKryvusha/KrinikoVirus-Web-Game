import { randomSource, RADIUS, palette, STEP, DEATH_SECONDS, SMALL_LIMIT, dnaView } from './match.js'
import { blastRadius, isInstant } from './boostrules.js'
import { prepareBlasts } from './blast.js'
import { softSpot, paintBlush, paintSparks, paintAuras, paintFlights, wheel } from './auras.js'
import { swarmBatch, shelf } from './swarm.js'
import { applyExpiryWarning, boostArt, drawBoost, sphereGlyph } from './boostart.js'
import { ZONE_RADIUS, CLAIM_TICKS } from './objectives.js'

const colors = palette
function paintBoost(c,m,time,width){
  const {item,effects}=m.boosts
  for(const active of effects.flatMap(Object.values)){
    const age=(m.ticks-active.from)*STEP,instant=isInstant(active.kind)
    // web/blast.js bends the whole picture. These rings stand in for it.
    if(instant && prepareBlasts())continue
    if(age<.65){
      c.save()
      c.globalAlpha=1-age/.65
      const bomb=active.kind==='biobomb'
      const radius=instant?blastRadius(active.kind):55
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
  const size=Math.max(46,24*m.w/width)
  drawBoost(c,item.kind,item.x,item.y,size,time,true,(item.until-m.ticks)*STEP)
}
const shades = ['#006b82','#922049','#2448ab','#af4f14','#8031b3','#3d843a','#736344','#8e266b']
function disk(c,x,y,r,fill,line,width=1) {
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  if (fill) { c.fillStyle=fill; c.fill() }
  if (line) { c.strokeStyle=line; c.lineWidth=width; c.stroke() }
}
function glow(c,x,y,r,color,end=color.slice(0,7)+'00') {
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,end)
  disk(c,x,y,r,g)
}
function layer(w,h=w) {
  const el=document.createElement('canvas')
  el.width=w; el.height=h
  return el
}

// Run one fragment shader over a whole canvas and keep the picture.
function runShader(width,height,body,alpha=false){
  const el=layer(width,height)
  const gl=el.getContext('webgl2',{alpha, antialias:false})
  if (!gl) return null
  const p=gl.createProgram()
  for (const [type,src] of [[gl.VERTEX_SHADER,`#version 300 es
    void main() {
      vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`],[gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    // Keep the 32-bit noise used by the liquid and the rays.
    // [TESTED: 2026-12-30 · menu and rays, testcases/reports/2026-12-30_biobomb.md]
    precision highp int;
    out vec4 pixel;
    ${body}`]]) {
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
  // Browsers allow few live contexts. The picture no longer needs this one.
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return copy
}
// Exact integer arithmetic. A sine hash rounds differently on some mobile
// GPUs and tears the clouds along straight lines. See bug 49.
const hashCode=`float hash(vec2 p) {
      uvec2 q=uvec2(ivec2(floor(p)))*uvec2(1597334677u,3812015801u);
      uint n=(q.x^q.y)*1597334677u;
      n=(n^(n>>16))*2246822519u;
      return float(n>>8)/16777215.;
    }`
// Synthesize the liquid texture once per size. The match does no shader readback.
const liquid=()=>runShader(800,600,`
    ${hashCode}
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
    }`)
// Render one loop of the golden aura in a single pass, one cell per frame.
// The match then blends two neighbouring cells and runs no shader itself.
// Whole numbers of waves around the circle and per loop leave no seam.
const AURA={cell:160,columns:8,rows:6,seconds:16}
function auraSheet(){
  const {cell,columns,rows}=AURA
  return runShader(cell*columns,cell*rows,`
    const float TAU=6.2831853;
    ${hashCode}
    void main(){
      vec2 at=gl_FragCoord.xy/float(${cell}), id=floor(at), p=(at-id)*2.-1.;
      // WebGL counts rows from the bottom, the 2D canvas from the top.
      float t=(id.x+float(${columns})*(float(${rows})-1.-id.y))/float(${columns*rows})*TAU;
      float r=length(p), a=atan(p.y,p.x);
      // A gentle light. Eleven soft rays melt into a wide haze, with no
      // hard edge, spark or bright core. Each ray grows, shrinks, kindles and
      // fades at a pace of its own, between five and sixteen seconds.
      float rays=0.;
      for(int i=0;i<11;i++){
        float n=float(i), seed=fract(n*.618034), other=fract(n*.754878+.31);
        float tide=.5+.5*sin(t*(1.+mod(n,3.))+TAU*seed);
        float glow=.5+.5*sin(t*(1.+mod(n+1.,3.))+TAU*other);
        float turn=a-TAU*(n+.55*(seed-.5))/11.-.05*sin(t+TAU*other);
        turn-=TAU*floor(turn/TAU+.5);
        float width=mix(.14,.21,other)+.08*exp(-9.*r*r);
        float len=mix(.36,.84,tide);
        rays+=mix(.28,1.,glow)*exp(-turn*turn/(width*width))*exp(-1.7*r*r/(len*len));
      }
      // A quintic window reaches zero without a bend, so no rim shows.
      float w=clamp(r/.99,0.,1.);
      float fade=1.-w*w*w*(w*(w*6.-15.)+10.);
      float light=(.68*rays+.36*exp(-4.2*r*r))*fade;
      vec3 tint=mix(vec3(1.,.84,.48),vec3(1.,.68,.22),smoothstep(0.,.8,r));
      float alpha=.86*light;
      // On a dark field the last steps of eight bits would draw a contour.
      // Triangular noise under two steps breaks it up. Clear pixels stay clear.
      float grain=hash(gl_FragCoord.xy)+hash(gl_FragCoord.yx+71.)-1.;
      alpha=max(0.,alpha+1.8*grain*smoothstep(0.,.8,alpha*255.)/255.);
      pixel=vec4(tint*alpha,alpha);
    }`,true)
}
const plates=shelf()
export function prepareTexture(){
  plates.texture=liquid()
  plates.aura=auraSheet()
  return Boolean(plates.texture)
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
export const art={get 0(){return plates.first??=cell(0)},get 1(){return plates.second??=cell(1)}}
const tiny=shelf()
// Rasterize once for all protected cells. Keep the centre transparent.
function sphereSprite(){
  if(plates.bubble)return plates.bubble
  const bubble=plates.bubble=layer(72)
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

export function backdrop(w,h,menu,image) {
  const el=layer(w,h), c=el.getContext('2d'), rand=randomSource(284)
  // Use the approved renders including their dust and bubbles. The old
  // 1.6.1 sine shader must never run on the tablet GPU (bug 49).
  // Scale once, keeping circles round. Dim only the background.
  // [TESTED: 2026-12-29 · tests/battle-art-browser.mjs, testcases/reports/2026-12-29_210.md]
  if(!menu && image?.complete && image.naturalWidth){
    const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)
    const dw=image.naturalWidth*scale,dh=image.naturalHeight*scale
    c.drawImage(image,(w-dw)/2,(h-dh)/2,dw,dh)
    if(image.dataset.brightness){
      c.fillStyle='rgba(0,0,0,'+(1-Number(image.dataset.brightness))+')'
      c.fillRect(0,0,w,h)
    }
    return el
  }
  c.fillStyle='#061727'; c.fillRect(0,0,w,h)
  if (plates.texture) c.drawImage(plates.texture,0,0,w,h)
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

// A match keeps the shape it started with, while a rotation, the browser
// bars or fullscreen can reshape the screen. Fit the whole field at one
// scale and centre it. Drawing and hit testing share this layout.
// [TESTED: 2026-12-29 · tests/viewport-browser.mjs, testcases/reports/2026-12-29_200.md]
export function fitField(m,width,height){
  const scale=Math.min(width/m.w,height/m.h)
  const x=(width-m.w*scale)/2,y=(height-m.h*scale)/2
  // Rounding the size of a field can leave a sliver under two pixels.
  return {scale,x,y,width:m.w*scale,height:m.h*scale,margins:Math.max(x,y)>2}
}

// The dashed ring of a control point. The white flag wears the same one while
// it lies on the ground.
const RING_RADIUS=34
const objectiveScale=(m,width)=>Math.max(1,m.w/Math.max(1,width)*.64)
const quietObjectives=matchMedia('(prefers-reduced-motion: reduce)')

export function flagGeometry(p,m,width,height) {
  const underControls=p.x>m.w-110*m.w/width
  const minY=43+(underControls?56*m.h/height:0)
  // The foot stays at the rally point, also inside A and B. Only the
  // screen edge and the game controls need clearance for the cloth.
  const y=Math.max(p.y,minY)
  // Beside the left or right rim the cloth can only look inward.
  const edge=p.x>m.w-36?-1:p.x<36?1:0
  return {x:p.x,y,side:edge||1,edge}
}

// Cosmetic state of every visible flag. Each cloth has its own cadence, so
// stacked flags peek out from behind one another. All flags stay opaque.
// Room replays recreate the flag objects, so match by owner and place too.
// [TESTED: 2026-12-29 · tests/overlap-browser.mjs and tests/looks-browser.mjs, testcases/reports/2026-12-29_210.md]
const TURN_MS=260
// A pole this far from its last place counts as planted anew.
const REPLANT=30
let banners=[],bannersAt=0
// A flag planted right beside others looks to the less crowded side. Flags
// that already stand keep their direction, the newcomer adapts to them.
// A flag planted beside the white cloth also takes its direction into account.
// With nobody beside it a flag always looks to the right. The owner asked for
// this on 29 December 2026, 23:34.
const neighbour=(o,f,wide)=>o!==f && Math.abs(o.x-f.x)<20+wide && Math.abs(o.y-f.y)<26+wide
function chooseSide(f,standing){
  if(f.edge)return f.edge
  const near=standing.filter(o=>neighbour(o,f,0))
  const crowd=side=>near.filter(o=>o.banner.side===side).length
  return crowd(1)>crowd(-1)?-1:1
}
// Hit testing asks for the direction in which the cloth was drawn.
export const flagSide=source=>banners.find(b=>b.source===source)?.drawnSide
// Turn the white fabric around its centre, keeping a readable panel
// across the pole even at the exact instant the wind reverses.
const whiteWidth=side=>.62+.38*Math.abs(side)
function trackBanners(shown,width){
  const now=performance.now()
  const turn=2*Math.min(100,now-bannersAt)/TURN_MS
  bannersAt=now
  const spare=new Set(banners)
  const claim=b=>{if(b)spare.delete(b);return b}
  for(const f of shown)f.banner=claim(banners.find(b=>b.source===f.source && spare.has(b)))
  // A replay leaves equal flags in new objects. Pair the closest ones first,
  // so that neighbours never trade their directions.
  const pairs=[]
  for(const f of shown)if(!f.banner)for(const b of spare)if(b.owner===f.owner){
    const gap=Math.hypot(b.x-f.x,b.y-f.y)
    if(f.white||gap<REPLANT)pairs.push({f,b,gap})
  }
  for(const {f,b} of pairs.sort((p,q)=>p.gap-q.gap))if(!f.banner && spare.has(b))f.banner=claim(b)
  const planted=f=>f.banner && !f.held && !f.banner.held && Math.hypot(f.banner.x-f.x,f.banner.y-f.y)<REPLANT
  const standing=shown.filter(planted)
  for(const f of standing)if(!f.white){
    // Its neighbours are gone for good, not only by a step. Swing back.
    if(f.edge)f.banner.side=f.edge
    else if(!shown.some(o=>!o.held && neighbour(o,f,10)))f.banner.side=1
  }
  for(const f of shown){
    const vary=spread=>1-spread+2*spread*Math.random()
    const b=f.banner??={rate:2.15*vary(.16),ripple:5*vary(.16),sway:3.5*vary(.14),phase:Math.random()*2*Math.PI,side:0,facing:null}
    if(f.white){
      // The carrier moves a little each frame. Wait for eight units of
      // extra clearance on the way back so jitter cannot reverse a turn.
      b.side=f.edge===-1 || (b.side===-1 && width-f.x<44) ? -1 : 1
      if(!standing.includes(f))standing.push(f)
    }else if(!standing.includes(f)){
      // A lifted flag keeps its direction until it is set down.
      b.side=f.held?f.edge||b.side||1:chooseSide(f,standing)
      if(!f.held)standing.push(f)
    }
    // Swing the cloth round its pole instead of flipping it.
    b.facing=quietObjectives.matches||b.facing===null?b.side:
      b.facing+Math.sign(b.side-b.facing)*Math.min(Math.abs(b.side-b.facing),turn)
    Object.assign(b,{source:f.source,owner:f.owner,x:f.x,y:f.y,held:f.held,white:f.white})
    // Keep a sliver of fabric at mid-turn. A sudden carrier jump may
    // require a brief pole offset until the cloth clears the wall.
    f.side=!f.white&&Math.abs(b.facing)<.06?.06*b.side:b.facing
    b.drawnSide=f.side
    if(f.white){
      const half=15.5*whiteWidth(f.side),centre=16.5*f.side
      f.x=Math.min(width-4-Math.max(0,centre+half),Math.max(4+Math.max(0,half-centre),f.x))
    }
  }
  banners=shown.map(f=>f.banner)
}
function banner(c,f,clock){
  const {x,y,side,color,scale,banner:b}=f
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  marker(c,{x:0,y:0,side},color,clock,b,f.white?f.source.team:null)
  c.restore()
}

const evenWave={rate:2.15,ripple:5,sway:4,phase:0}
// Fixed ink shapes keep the team digits centred in a 16-unit circle
// independently of the fallback font and its baseline.
export const teamDigits=[
  'M5.8 5.1 8.3 3.1V11.5 M5.9 11.5H10.7',
  'M5.05 5.7C5.55 2.5 10.65 2.6 10.65 5.6C10.65 7.5 7.05 9.6 5.05 12H10.75',
  'M4.9 4.75C6.6 3.05 10.1 3.35 10.1 5.65Q10.1 7.75 7.1 7.75C11.6 7.75 11.2 12.25 7.6 12.25Q5.9 12.25 4.7 11.05',
  'M9.35 12.3V3.9H8.15L4.35 9.6H11.15'
]
const clothDigits=teamDigits.map(path=>new Path2D(path))
function marker(c,q,t,clock,style=evenWave,number=null) {
  // The light runs along the cloth as one continuous wave.
  const {col,shade}=style.white?{col:'#ffffff',shade:'#c9d6e4'}:{col:colors[t],shade:shades[t]}
  c.save()
  c.translate(q.x,q.y)
  if(!style.white)c.scale(q.side,1)
  c.lineCap='round'
  c.beginPath()
  c.moveTo(0,0)
  c.lineTo(0,-38)
  c.lineWidth=6;c.strokeStyle='#041922';c.stroke()
  c.lineWidth=3;c.strokeStyle='#e2f9f9';c.stroke()
  // Propagate the wave along the cloth. Its hoist stays anchored.
  const {rate,ripple,sway}=style
  const phase=clock*rate+style.phase
  if(style.white){
    const width=whiteWidth(q.side)
    c.translate(16.5*(q.side-width),0)
    c.scale(width,1)
  }
  const along=f=>style.white?.5+(f-.5)*q.side:f
  function clothY(position,side){
    const f=along(position)
    return -36+sway*f*Math.sin(phase-f*ripple)+side*(19-3*f)
  }
  const edge=(i,side)=>c.lineTo(1+i/16*31,clothY(i/16,side))
  c.beginPath();c.moveTo(1,clothY(0,0))
  for(let i=1;i<=16;i++) edge(i,0)
  for(let i=16;i>=0;i--) edge(i,1)
  c.closePath()
  const fabric=c.createLinearGradient(0,0,32,0)
  for(let i=0;i<=8;i++) {
    const light=.5+.5*Math.sin(phase-along(i/8)*ripple)
    fabric.addColorStop(i/8,col+Math.round(184+71*light*light*(3-2*light)).toString(16))
  }
  c.fillStyle=shade;c.fill()
  c.fillStyle=fabric;c.fill()
  c.strokeStyle='#03111f';c.lineWidth=1.6;c.stroke()
  // The number rides the centreline. Use its local slope across the glyph,
  // keep it readable through a turn, and avoid font snapping to whole pixels.
  // [TESTED: 2026-12-29 · testcases/reports/2026-12-29_rules220.md]
  if(number){
    const slope=(clothY(.625,.5)-clothY(.375,.5))/(.25*31)
    c.transform(1,slope,0,1,16.5,clothY(.5,.5))
    c.translate(-8,-8)
    c.strokeStyle='#102236';c.lineJoin='round';c.lineWidth=2.15
    c.stroke(clothDigits[number-1])
  }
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

// The soft golden rays shared by the Queen and the neutral flag. They lie
// behind the subject, turn with nothing and shimmer a little.
const TINT=.4
function goldenRays(c,time,size,tint=null){
  if(plates.aura){
    const {cell,columns,rows,seconds}=AURA,frames=columns*rows
    const at=(time/seconds%1+1)%1*frames,first=Math.floor(at)
    const reach=size*1.6
    // Light adds up, so the two halves of a blend keep a steady brightness.
    const blend=(target,x,y,size)=>{
      target.globalCompositeOperation='lighter'
      for(const [frame,weight] of [[first,1-at+first],[(first+1)%frames,at-first]]){
        target.globalAlpha=weight
        target.drawImage(plates.aura,frame%columns*cell,Math.floor(frame/columns)*cell,cell,cell,x,y,size,size)
      }
    }
    c.save()
    if(!tint || tint.strength<.01)blend(c,-reach,-reach,2*reach)
    else{
      // The gold takes on a hint of the team colour.
      const tinted=plates.tinted??=layer(cell)
      const t=tinted.getContext('2d')
      t.globalCompositeOperation='copy'
      t.fillStyle='#0000';t.fillRect(0,0,cell,cell)
      blend(t,0,0,cell)
      t.globalCompositeOperation='source-atop'
      t.globalAlpha=tint.strength
      t.fillStyle=tint.colour;t.fillRect(0,0,cell,cell)
      c.globalCompositeOperation='lighter'
      c.drawImage(tinted,-reach,-reach,2*reach,2*reach)
    }
    c.restore()
    return
  }
  // Without WebGL 2, or before the first idle moment, five plain rays do.
  // The same quintic curve fades them out, a straight one would show a rim.
  const fade=(rgb,alpha,reach)=>{
    const mix=tint?rgb.map((v,i)=>v+(tint.rgb[i]-v)*tint.strength):rgb
    const g=c.createRadialGradient(0,0,0,0,0,reach)
    for(let i=0;i<=8;i++){
      const w=i/8
      g.addColorStop(w,rgba(mix,alpha*(1-w*w*w*(w*(w*6-15)+10))))
    }
    disk(c,0,0,reach,g)
  }
  fade([255,179,23],.3,size*1.15)
  for(let i=0;i<5;i++){
    c.save()
    c.rotate(.23+i*Math.PI/5)
    c.scale(1,.13)
    c.globalAlpha=.3+.13*Math.sin(time*(.7+.12*i)+i*2.4)
    fade([255,223,137],.7,size*(1.1+.24*Math.sin(time*(.5+.09*i)+i*4)))
    c.restore()
  }
}

// The body of a control point lies under the swarm and hides no virus. Its
// dashed ring is drawn above, so the place stays readable in a crowd.
// [TESTED: 2026-12-29 · tests/objectives-browser.mjs, tests/looks-browser.mjs, testcases/reports/2026-12-29_200.md]
// Colour and battle light ease towards the state of the simulation.
const LOOK_FADE_MS=450
const matchLooks=new WeakMap()
const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
// Move the remembered numbers of one marker towards their goal in real time.
function ease(m,name,goal){
  let looks=matchLooks.get(m)
  if(!looks)matchLooks.set(m,looks={})
  const now=performance.now(),look=looks[name]??={at:now,value:goal}
  const k=quietObjectives.matches?1:1-Math.exp(-3*Math.min(200,now-look.at)/LOOK_FADE_MS)
  look.at=now
  look.value=look.value.map((v,i)=>v+(goal[i]-v)*k)
  return look.value
}
// Centre a short label by the weight of its ink, whatever the system font.
const inkCentres=new Map()
function centredText(c,text,x,y){
  const key=c.font+' '+text
  let at=inkCentres.get(key)
  if(!at){
    const size=96,g=layer(size).getContext('2d',{willReadFrequently:true})
    g.font=c.font;g.textAlign='center';g.textBaseline='middle'
    g.fillText(text,size/2,size/2)
    const {data}=g.getImageData(0,0,size,size)
    let mass=0,sx=0,sy=0
    for(let i=3;i<data.length;i+=4)if(data[i]){
      const k=(i-3)/4
      mass+=data[i];sx+=data[i]*(k%size+.5);sy+=data[i]*(Math.floor(k/size)+.5)
    }
    at=mass?{x:sx/mass-size/2,y:sy/mass-size/2}:{x:0,y:0}
    inkCentres.set(key,at)
  }
  c.fillText(text,x-at.x,y-at.y)
}
const rgba=([r,g,b],a=1)=>'rgba('+[r,g,b].map(Math.round)+','+a+')'
const teamColour=(m,team)=>channels(colors[m.players.find(q=>q.team===team).color-1])
function lookOf(m,p){
  // A zone under dispute looks white, whoever owned it before the fight.
  const owner=!p.contested && m.players.find(q=>q.team===p.team)
  const look=ease(m,p.name,[...channels(owner?colors[owner.color-1]:'#ffffff'),owner?1:0,p.contested?1:0])
  return {ink:a=>rgba(look,a),bright:rgba(look.slice(0,3).map(v=>v+(255-v)*.5)),owned:look[3],battle:look[4]}
}
// The colony that owns the Queen or carries the white flag tints its light.
// Without an owner the tint fades and leaves pure gold.
function lightTint(m,name,player){
  const last=matchLooks.get(m)?.[name]?.value
  const look=ease(m,name,player===null?[...(last??[255,190,80]).slice(0,3),0]:[...channels(colors[m.players[player].color-1]),1])
  return {colour:rgba(look),rgb:look.slice(0,3),strength:TINT*look[3]}
}
// A capture fills a ring outside the dashes, clockwise from the top, in the
// colour of the team that takes the zone. An arc that is complete or gives
// way to another team fades out where it stands.
// [TESTED: 2026-12-29 · tests/objectives-browser.mjs, testcases/reports/2026-12-29_200.md]
const TAKE_RADIUS=44
const takeLooks=new WeakMap()
function paintTaking(c,m,p){
  let looks=takeLooks.get(m)
  if(!looks)takeLooks.set(m,looks={})
  const now=performance.now(),share=(p.claim??0)/CLAIM_TICKS
  const look=looks[p.name]??={at:now,team:null,share:0,alpha:0,echo:null}
  const k=quietObjectives.matches?1:1-Math.exp(-3*Math.min(200,now-look.at)/LOOK_FADE_MS)
  look.at=now
  if(look.share && (p.claimant!==look.team || share<look.share-.5)){
    look.echo={team:look.team,share:look.share>.9?1:look.share,alpha:look.alpha}
    look.alpha=0
  }
  look.team=p.claimant
  look.share=share
  look.alpha+=((share?1:0)-look.alpha)*k
  if(look.echo && (look.echo.alpha*=1-k)<.02)look.echo=null
  c.save()
  c.lineCap='round'
  for(const arc of [look.echo,share?look:null])if(arc){
    const ink=teamColour(m,arc.team)
    disk(c,0,0,TAKE_RADIUS,null,'rgba(2,19,36,'+.42*arc.alpha+')',5)
    c.beginPath()
    c.arc(0,0,TAKE_RADIUS,-Math.PI/2,-Math.PI/2+2*Math.PI*arc.share)
    c.lineWidth=8;c.strokeStyle=rgba(ink,.24*arc.alpha);c.stroke()
    c.lineWidth=3;c.strokeStyle=rgba(ink,.95*arc.alpha);c.stroke()
  }
  c.restore()
}
const TURN_SECONDS=30
const ringAngle=time=>quietObjectives.matches?0:time*2*Math.PI/TURN_SECONDS
// Equal dashes close the circle without a seam. A dark edge under a lighter
// line lifts them off a swarm of one colour.
function dashedRing(c,ink,{radius,dashes,dash,line,edge,shadow}){
  c.setLineDash([dash,radius*2*Math.PI/dashes-dash])
  disk(c,0,0,radius,null,'rgba(2,19,36,'+shadow+')',edge)
  disk(c,0,0,radius,null,ink,line)
}
const PLACE_RING={radius:RING_RADIUS,dashes:13,dash:9,line:2.2,edge:5,shadow:.85}
const CARRIER_RING={radius:13,dashes:9,dash:5,line:1.9,edge:3.4,shadow:.69}
function paintRings(c,m,time,width){
  const scale=objectiveScale(m,width)
  for(const [i,p] of m.objective.points.entries()){
    c.save()
    c.translate(p.x,p.y)
    c.scale(scale,scale)
    paintTaking(c,m,p)
    // Leave a gap for the team label, whatever the angle of the dashes.
    if(p.team && !p.contested){
      c.beginPath()
      c.rect(-40,-40,80,80)
      c.roundRect(-25,17,50,26,12)
      c.clip('evenodd')
    }
    // The left ring turns clockwise, the right one the other way.
    c.rotate(i?-ringAngle(time):ringAngle(time))
    c.lineCap='round'
    dashedRing(c,lookOf(m,p).bright,PLACE_RING)
    c.restore()
  }
}

function paintObjective(c,m,time,width){
  const o=m.objective
  const scale=objectiveScale(m,width)
  c.save()
  c.textAlign='center'
  c.textBaseline='middle'
  c.lineCap=c.lineJoin='round'
  if(o.points){
    for(const p of o.points){
      c.save()
      c.translate(p.x,p.y)
      c.scale(scale,scale)
      const {ink,owned,battle}=lookOf(m,p),col=ink(1)
      if(battle>.02){
        // Keep the face and its white edge steady. Only the light outside
        // the point shifts between pearl white and pale gold.
        const warmth=quietObjectives.matches?.6:.5+.5*Math.cos(time*Math.PI/1.5)
        const halo=c.createRadialGradient(0,0,28,0,0,63+4*warmth)
        const light='255,'+Math.round(255-41*warmth)+','+Math.round(255-130*warmth)
        halo.addColorStop(0,'rgba('+light+','+.62*battle+')')
        halo.addColorStop(.24,'rgba('+light+','+.37*battle+')')
        halo.addColorStop(.60,'rgba('+light+','+.11*battle+')')
        halo.addColorStop(1,'rgba('+light+',0)')
        disk(c,0,0,68,halo)
      }
      if(owned>.02){
        const light=c.createRadialGradient(0,0,0,0,0,59)
        light.addColorStop(0,ink(.33*owned));light.addColorStop(1,ink(0))
        disk(c,0,0,59,light)
      }
      disk(c,0,0,ZONE_RADIUS+1,'rgba(2,19,36,'+(.86+.14*battle)+')','#021324',4)
      disk(c,0,0,ZONE_RADIUS,ink(.1+.21*owned),col,2)
      c.fillStyle=col
      c.font='bold 25px system-ui'
      // The centre is the first choice. If poles occupy both halves,
      // leave the letter below their feet in a contested ring.
      let left=false,right=false,covered=false
      for(const player of m.players)for(const f of player.flags){
        const x=(f.x-p.x)/scale,y=(f.y-p.y)/scale
        if(y< -13||y>38/scale+11||Math.abs(x)>ZONE_RADIUS)continue
        if(Math.abs(x)<13)covered=true
        if(x< -1.5)left=true
        if(x>1.5)right=true
      }
      if(!covered)centredText(c,p.name,0,0)
      else if(left&&right)centredText(c,p.name,0,p.team&&!p.contested?8:13)
      else centredText(c,p.name,left?13:-13,0)
      if(p.team && !p.contested){
        c.fillStyle='#061425'
        c.beginPath()
        c.roundRect(-23,19,46,22,10)
        c.fill();c.strokeStyle=col;c.lineWidth=1.5;c.stroke()
        c.fillStyle=col;c.font='bold 15px system-ui'
        centredText(c,'◆ '+p.team,0,30)
      }
      c.restore()
    }
  }
  c.restore()
}

// Smooth only the artwork. The team, carrier ring and pickup tests always
// use the physical position. The tick clock freezes on pause and the weak
// key starts fresh on a replay, a new owner or a dropped flag.
// [TESTED: 2026-12-29 · tests/looks-browser.mjs, testcases/reports/2026-12-29_210.md]
const whitePoses=new WeakMap()
const FLAG_FOLLOW_SECONDS=.045,MAX_FLAG_LAG=3
function carriedPose(m){
  const {flag,carrier}=m.objective
  if(!carrier){whitePoses.delete(flag);return flag}
  const previous=whitePoses.get(flag)
  let {x,y}=flag
  if(previous?.carrier===carrier && m.ticks>=previous.tick){
    const dx=previous.x-x,dy=previous.y-y
    const decay=Math.exp(-(m.ticks-previous.tick)*STEP/FLAG_FOLLOW_SECONDS)
    const keep=Math.min(decay,MAX_FLAG_LAG/Math.max(1,Math.hypot(dx,dy)))
    x+=dx*keep
    y+=dy*keep
  }
  const pose={x,y,carrier,tick:m.ticks}
  whitePoses.set(flag,pose)
  return pose
}

// The white flag has the size and the cloth of a player's flag. Its rays and
// its ring lie beneath every flag. On the ground the ring is as large as the
// one of a control point and holds the whole flag, so that a free flag calls
// for attention. A carrier wears the small one. The ring grows and shrinks
// between the two in real time.
// [TESTED: 2026-12-30 · tests/looks-browser.mjs, tests/objectives-browser.mjs, testcases/reports/2026-12-30_free_flag.md]
const FLAG_MIDDLE={x:16.5,y:-19}
const whiteCloth={...evenWave,white:true}
function paintCarrier(c,m,time,q,width,centre=m.objective.flag){
  const f=m.objective.flag
  c.save()
  c.translate(q.x+q.side*17,q.y-27)
  goldenRays(c,quietObjectives.matches?0:time,42,lightTint(m,'flag',f.player))
  c.restore()
  const lying=f.player===null
  const [r,g,b,free]=ease(m,'ring',[...channels(lying?'#ffffff':colors[m.players[f.player].color-1]),lying?1:0])
  const mix=(small,large)=>small+(large-small)*free
  const ring={}
  for(const key in PLACE_RING)ring[key]=mix(CARRIER_RING[key],PLACE_RING[key])
  // The large ring keeps the size of a control point on every screen.
  const scale=mix(1,objectiveScale(m,width))
  // Below the buttons in the corner the cloth stands lower than the flag lies.
  // The ring then goes where the flag can be taken.
  const middle={x:q.x+q.side*FLAG_MIDDLE.x,y:q.y+FLAG_MIDDLE.y}
  const astray=Math.max(0,Math.min(1,4*Math.hypot(middle.x-centre.x,middle.y-centre.y)/(RING_RADIUS*scale)-3))
  c.save()
  c.translate(mix(centre.x,middle.x+(centre.x-middle.x)*astray),mix(centre.y,middle.y+(centre.y-middle.y)*astray))
  c.scale(scale,scale)
  c.rotate(ringAngle(time))
  c.lineCap=free>.5?'round':'butt'
  dashedRing(c,rgba([r,g,b]),ring)
  c.restore()
}
function paintWhiteFlag(c,m,time,q){
  marker(c,q,0,quietObjectives.matches?0:time,whiteCloth,m.objective.flag.team)
}

// A double helix and three electrons. Draw the back arcs below the strands
// and the front arcs above them. Animation uses match time only.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_rules220.md]
function paintDNA(c,point,time,scale){
  c.save()
  c.translate(point.x,point.y)
  c.scale(scale,scale)
  c.lineCap=c.lineJoin='round'
  const clock=quietObjectives.matches?0:time
  glow(c,0,0,47,'#27dccd60')
  glow(c,0,0,31,'#03162efa')
  const orbit=(index,front)=>{
    const angle=clock*2.7+.35
    c.save()
    c.rotate(index*2*Math.PI/3-.4)
    c.beginPath()
    c.ellipse(0,0,27,17,0,front?0:Math.PI,front?Math.PI:2*Math.PI)
    c.strokeStyle=front?'#9cf8ff93':'#9cf8ff50'
    c.lineWidth=.85
    c.stroke()
    if((Math.sin(angle)>=0)===front){
      const x=27*Math.cos(angle),y=17*Math.sin(angle)
      glow(c,x,y,8,'#ffc956df')
      disk(c,x,y,2.7,'#fff5b4','#ffc056',.9)
      disk(c,x-.6,y-.6,1.3,'#fff')
    }
    c.restore()
  }
  for(let i=0;i<3;i++)orbit(i,false)
  c.save()
  c.rotate(.45)
  const strand=(y,sign)=>sign*7.6*Math.sin(y*Math.PI/16+.6)
  c.lineWidth=1.5
  c.strokeStyle='#c9f8ffb0'
  for(let y=-15;y<=15;y+=3){
    c.beginPath()
    c.moveTo(strand(y,-1),y)
    c.lineTo(strand(y,1),y)
    c.stroke()
  }
  for(const sign of [-1,1]){
    c.beginPath()
    for(let i=-34;i<=34;i++)c.lineTo(strand(i/2,sign),i/2)
    c.lineWidth=4.5;c.strokeStyle='#062942';c.stroke()
    c.lineWidth=2.8;c.strokeStyle=sign<0?'#64ffe3':'#fff9d6';c.stroke()
  }
  c.restore()
  for(let i=0;i<3;i++)orbit(i,true)
  c.restore()
}

// Explanatory scenes use the field artwork without running a match or
// consuming its random stream. The three panels read left to right.
export function illustrate(canvas,topic){
  const c=canvas.getContext('2d')
  c.save()
  c.scale(2,2)
  // Pictures and their numbers read left to right in every language.
  c.direction='ltr'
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
      paintDNA(c,{x:50,y:62},0,1.35)
      for(const [x,team] of [[174,1],[415,0]]){
        swarm(team,x,62,15)
        // Separate scenes, so that each light takes its own colour at once.
        paintQueen(c,{...scene},{team,x,y:62})
      }
      arrow(104,64);arrow(241,64);arrow(348,64)
      virus(1,285,64,42);virus(0,307,64,38)
      glow(c,296,64,26,'#ffb05699')
      disk(c,296,64,11,null,'#fff2c7',2)
    }else if(topic==='mode-domination'){
      for(const [x,contested] of [[121,true],[359,false]]){
        // Separate scenes, so that neither fades from the colours of the other.
        const view={...scene,objective:{points:[{name:'A',x:x-48,y:53,team:1},
          {name:'B',x:x+48,y:53,team:contested?null:1,contested}]}}
        paintObjective(c,view,.1,480)
        paintRings(c,view,0,480)
        caption(contested?'+1':'+2',x,118)
      }
      arrow(240,55)
    }else if(topic==='mode-ctf'){
      for(const [x,team] of [[64,null],[218,1],[378,2]]){
        if(team)swarm(team-1,x,83,8)
        const view={...scene,objective:{flag:{x,y:85,team,player:team?team-1:null}}},pose={x,y:85,side:1}
        paintCarrier(c,view,1,pose,480)
        paintWhiteFlag(c,view,1,pose)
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
    // Finish the dashed path with a single head along its final tangent.
    c.save()
    c.beginPath();c.moveTo(98,88);c.bezierCurveTo(158,88,215,32,326,63)
    c.strokeStyle=colors[0];c.setLineDash([6,7]);c.lineWidth=2;c.lineCap='round';c.stroke()
    c.translate(326,63);c.rotate(Math.atan2(63-32,326-215))
    c.fillStyle=colors[0]
    c.fill(new Path2D('M1 -6L16 0 1 6 4 0Z'))
    c.restore()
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
function paintQueen(c,m,queen,clock=m.ticks*STEP){
  c.save()
  c.translate(queen.x,queen.y)
  // Soft rays share the Queen's centre. Only the light shimmers.
  const time=quietObjectives.matches?0:clock
  goldenRays(c,time,38,lightTint(m,'queen',queen.team))
  c.drawImage(sprite(m.players[queen.team].color-1),-16,-16,32,32)
  const powers=m.boosts?.effects[queen.team]
  if(powers?.immunity)c.drawImage(sphereSprite(),-15,-15,30,30)
  if(powers?.berserk&&queen.spentAt!==powers.berserk.start){
    c.beginPath();c.moveTo(-7,-16);c.lineTo(0,-11);c.lineTo(7,-16)
    c.lineWidth=3;c.strokeStyle='#ffae68';c.stroke()
  }
  c.restore()
}

// In Survival a colony past the limit scores nothing. A slow halo in its own
// colour lies beneath each of its viruses until it shrinks.
// Halos of neighbours must not add up, or a dense colony drowns in one bright
// blot. Collect them on a small black layer that keeps the brightest value of
// each pixel, then lay it over the field as light. A coarse layer is enough
// for something this soft and costs little.
const HALO_CELL=3
const halos=shelf()
function haloSprite(t){
  if(!halos[t]){
    halos[t]=layer(24)
    const c=halos[t].getContext('2d')
    c.fillStyle='#000'
    c.fillRect(0,0,24,24)
    glow(c,12,12,12,colors[t]+'ff','#000000')
  }
  return halos[t]
}
function paintOvergrowth(c,m,time,units){
  const shown=m.players.map(p=>ease(m,'overgrown'+p.id,[p.count>SMALL_LIMIT?1:0])[0])
  if(shown.every(v=>v<.01))return
  const pulse=quietObjectives.matches?.5:.5-.5*Math.cos(time*2*Math.PI/2.4)
  const w=Math.ceil(m.w/HALO_CELL),h=Math.ceil(m.h/HALO_CELL),size=(34+8*pulse)/HALO_CELL
  const batch=swarmBatch()
  if(!batch&&(plates.haloField?.width!==w||plates.haloField.height!==h))plates.haloField=layer(w,h)
  const f=batch??plates.haloField.getContext('2d')
  c.save()
  c.globalCompositeOperation='screen'
  for(const p of m.players)if(shown[p.id]>=.01){
    const halo=haloSprite(p.color-1),alpha=shown[p.id]*(.16+.34*pulse)
    if(batch){
      // All colonies share one light map, each with a strength of its own.
      batch.globalCompositeOperation='lighten'
      batch.globalAlpha=alpha
      for(const u of units)if(u.team===p.id)batch.drawImage(halo,u.x-size*HALO_CELL/2,u.y-size*HALO_CELL/2,size*HALO_CELL,size*HALO_CELL)
      continue
    }
    f.globalCompositeOperation='source-over'
    f.fillStyle='#000'
    f.fillRect(0,0,w,h)
    f.globalCompositeOperation='lighten'
    for(const u of units)if(u.team===p.id)f.drawImage(halo,u.x/HALO_CELL-size/2,u.y/HALO_CELL-size/2,size,size)
    c.globalAlpha=alpha
    c.drawImage(plates.haloField,0,0,w*HALO_CELL,h*HALO_CELL)
  }
  batch?.flush(c,{region:[w,h,HALO_CELL],op:'screen'})
  c.restore()
}

// Dim the margins and mark the rim, so nobody aims outside the match.
function paintMargins(c,m,left,top){
  c.fillStyle='#020812a6'
  if(top){c.fillRect(-left,-top,m.w+2*left,top);c.fillRect(-left,m.h,m.w+2*left,top)}
  if(left){c.fillRect(-left,0,left,m.h);c.fillRect(m.w,0,left,m.h)}
  c.strokeStyle='#8adfe64d'
  c.lineWidth=1.5
  c.strokeRect(0,0,m.w,m.h)
}

// Those who died in the core of a bomb fly out of the fire, glow and burn up.
const BURN_SECONDS=.95
function paintVictims(c,m,blast,age){
  const k=age/BURN_SECONDS
  if(k>=1||!blast.victims.length)return
  const ember=plates.ember??=softSpot('#ff8a2b')
  const out=1-(1-k)**3
  c.save()
  for(const v of blast.victims){
    const dx=v.x-blast.x,dy=v.y-blast.y,d=Math.hypot(dx,dy)||1,far=(95+110*(v.phase*3.7%1))*out
    const x=v.x+dx/d*far,y=v.y+dy/d*far,size=18*(1-.45*k)
    c.globalAlpha=(1-k)**.8
    c.drawImage(ember,x-13,y-13,26,26)
    c.drawImage(sprite(m.players[v.team].color-1),x-size/2,y-size/2,size,size)
  }
  c.restore()
}

// A lost virus leaves a thin ring that opens. Sixteen stages are enough.
const rings=shelf()
const deathRing=tint=>wheel(1,48,2*Math.PI,(g,turn,age)=>disk(g,0,0,3+6*age,null,tint,1.25),16,20)

// Blend two positions of the same survivor. The clock of a browser and the
// steps of the match never fall together, so without it a frame now and then
// repeats the last picture and the next one jumps, even at 60 frames a second.
// A frame that brings two or three steps starts from an even share of the way.
// Births, longer gaps and replayed objects start at their actual position.
// Keep the renderer's coordinates out of collisions and the room digest.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_fps.md]
const MOST_STEPS=3
let unitPoses=new WeakMap(),poseWidth,poseHeight
function betweenTicks(unit,tick,phase){
  let pose=unitPoses.get(unit)
  if(!pose){
    pose={team:unit.team,phase:unit.phase}
    unitPoses.set(unit,pose)
  }
  if(tick!==pose.tick){
    const steps=tick-pose.tick,known=steps>0&&steps<=MOST_STEPS,done=known?(steps-1)/steps:1
    pose.fromX=known?pose.toX+(unit.x-pose.toX)*done:unit.x
    pose.fromY=known?pose.toY+(unit.y-pose.toY)*done:unit.y
    pose.toX=unit.x
    pose.toY=unit.y
    pose.tick=tick
  }
  pose.spentAt=unit.spentAt
  pose.vx=unit.vx;pose.vy=unit.vy;pose.flight=unit.flight
  pose.x=pose.fromX+(pose.toX-pose.fromX)*phase
  pose.y=pose.fromY+(pose.toY-pose.fromY)*phase
  return pose
}

// Moments that hold everything a match can show, one after the other: the icon
// of every boost beside a growth site, a colony that carries all boosts, both
// blasts. web/main.js paints them behind the briefing with the real field on
// top. Pictures, shaders and the graphics card are then ready, and nothing that
// appears for the first time in a fight makes it stop.
// [TESTED: 2026-12-30 · tests/blast-browser.mjs]
const kinds=Object.keys(boostArt)
export const LOUD_MOMENTS=kinds.length
export function loudMoment(m,n){
  const ticks=1000,at=(team,i)=>({team,x:m.w*(.3+.1*i),y:m.h*.5,vx:20,vy:9,phase:i,flight:{x:6,y:2},alive:true})
  const units=m.players.flatMap(p=>[0,1,2].map(i=>at(p.id,i))),place={x:m.w*.5,y:m.h*.7}
  const effects=m.players.map(p=>p.id!==n?{}:Object.fromEntries(kinds.filter(kind=>!isInstant(kind))
    .map(kind=>[kind,{kind,owner:p.id,x:0,y:0,start:0,from:0,until:1e9}])))
  const blasts=n!==m.players.length?[]:['biobomb','wave'].map((kind,i)=>({kind,owner:i,x:m.w/2,y:m.h/2,from:ticks-8,victims:units.slice(0,2)}))
  return {...m,ticks,units,sites:[{...place,life:n%2?60:3}],players:m.players.map(p=>({...p,count:2*SMALL_LIMIT})),
    boosts:m.boosts&&{...m.boosts,item:{...place,x:m.w*.4,kind:kinds[n],until:ticks+600},effects,blasts},
    effects:[true,false].map(collision=>({x:9,y:9,age:0,team:n<m.players.length?n:0,collision}))}
}

export function paint(c, m, bg, cursors, previews, view, phase=1) {
  // A reshape moves the same objects into a different coordinate system,
  // possibly without advancing the simulation clock.
  // [TESTED: 2026-12-30 · first resized frame, testcases/reports/2026-12-30_301.md]
  if(m.w!==poseWidth||m.h!==poseHeight){
    unitPoses=new WeakMap()
    poseWidth=m.w;poseHeight=m.h
  }
  const time=Math.max(0,m.ticks-1+phase)*STEP
  const pose=unit=>phase===1?unit:betweenTicks(unit,m.ticks,phase)
  const units=phase===1?m.units:m.units.map(pose)
  const {width,height}=fitField(m,c.canvas.clientWidth,c.canvas.clientHeight)
  // The backdrop covers the canvas, including any margin around the field.
  const left=view?view.x/view.scale:0,top=view?view.y/view.scale:0
  c.drawImage(bg,-left,-top,m.w+2*left,m.h+2*top)
  if(view?.margins)paintMargins(c,m,left,top)
  if(m.objective?.points)paintObjective(c,m,time,width)
  if(m.mode==='survival')paintOvergrowth(c,m,time,units)
  const effects=m.boosts?.effects,still=quietObjectives.matches?0:time
  // From here to the flush everything repeats per virus. The batch takes it in
  // one list, without WebGL 2 the canvas draws it piece by piece.
  const batch=swarmBatch(),s=batch??c
  if(effects){
    paintBlush(s,units,effects,still,m.ticks,m.w)
    paintSparks(s,units,effects,still,m.ticks)
    if(m.boosts.blasts.length)paintFlights(s,units)
  }
  for(const u of units) {
    const size=18+2*Math.sin(time*3+u.phase),image=sprite(m.players[u.team].color-1)
    const x=u.x-size/2,y=u.y-size/2
    s.drawImage(image,x,y,size,size)
  }
  if(effects)paintAuras(s,units,effects,still,m.ticks,m.players)
  for(const b of m.boosts?.blasts??[])paintVictims(s,m,b,Math.max(0,m.ticks-1+phase-b.from)*STEP)
  if(effects?.some(e=>e.immunity)){
    const sphere=sphereSprite()
    for(const u of units)if(effects[u.team].immunity){
      s.drawImage(sphere,u.x-8,u.y-8,16,16)
    }
  }
  if(effects?.some(e=>e.berserk)){
    // A small amber crest disappears as soon as the extra hit is spent.
    const crest=plates.crest??=wheel(1,64,2*Math.PI,g=>{
      g.beginPath();g.moveTo(-5,-9);g.lineTo(0,-5);g.lineTo(5,-9)
      g.lineWidth=2.5;g.strokeStyle='#ffae68';g.stroke()
    },1,24)
    for(const u of units)if(effects[u.team].berserk && u.spentAt!==effects[u.team].berserk.start)crest(s,0,u.x,u.y,12)
  }
  for(const e of m.effects) {
    const age=e.age/DEATH_SECONDS,tint=e.collision?'white':colors[m.players[e.team].color-1]
    s.globalAlpha=.5*Math.max(0,1-age)
    ;(rings[tint]??=deathRing(tint))(s,0,e.x,e.y,10,Math.min(1,age))
  }
  s.globalAlpha=1
  batch?.flush(c)
  if(m.hunt?.queen)paintQueen(c,m,pose(m.hunt.queen),time)
  // Keep the site and any flag planted on it above the swarm and its effects.
  for(const p of m.sites)growthMarker(c,p,time)
  if(m.boosts)paintBoost(c,m,time,width)
  const dna=dnaView(m)
  if(dna)paintDNA(c,dna,time,Math.max(1,Math.min(1.65,.74*m.w/width)))
  if(m.objective?.points)paintRings(c,m,time,width)
  // The white flag stands above the planted ones. A lifted flag is drawn last.
  const flags=[]
  for(const p of m.players)for(const source of p.flags){
    const held=previews?.find(view=>view.source===source)
    flags.push({...flagGeometry(held??source,m,width,height),source,owner:p.id,color:p.color-1,scale:held?1.55:1,held:!!held})
  }
  const source=m.objective?.flag
  if(source)flags.push({...flagGeometry(carriedPose(m),m,width,height),source,owner:'white',color:0,scale:1,held:false,white:true})
  const depth=f=>f.held?2:f.white?1:0
  flags.sort((a,b)=>depth(a)-depth(b))
  trackBanners(flags,m.w)
  const white=flags.find(f=>f.white)
  if(white)paintCarrier(c,m,time,white,width,m.objective.carrier?pose(m.objective.carrier):source)
  for(const f of flags){
    banner(c,f,f.white&&quietObjectives.matches?0:time)
  }
  for(const cursor of cursors||[]) {
    disk(c,cursor.x,cursor.y,18,null,colors[cursor.color-1],3)
    disk(c,cursor.x,cursor.y,3,'white')
  }
}
