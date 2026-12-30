// The BioBomb and the Push. The finished frame of the field passes once more
// through one shader. Shock fronts bend the picture like a lens, the bomb adds
// a burning cloud, spores and light. Match time drives everything, so a pause
// freezes the blast. Reduced motion and browsers without WebGL 2 keep the
// plain rings of paintBoost().
// [TESTED: 2026-12-29 · tests/blast-browser.mjs, testcases/reports/2026-12-29_blast.md]
import {STEP,palette} from './match.js'
import {BOMB_RADIUS,BLASTS,frontAt} from './boostrules.js'

const calmBlasts=matchMedia('(prefers-reduced-motion: reduce)')
const MOST_BLASTS=4
const blastRGB=palette.map(colour=>[1,3,5].map(i=>parseInt(colour.slice(i,i+2),16)/255))
// Units of the field at the first instant, seconds until a third is left. The
// Push moves the camera in the shader instead of shaking it. The owner asked
// for a stronger jolt of the bomb on 29 December 2026, 20:46.
const SHAKE={biobomb:[15,.28]}

const lensCode=`#version 300 es
  precision highp float;
  // The noise sample needs all 32 bits even on a 16-bit mediump driver.
  precision highp int;
  uniform sampler2D frame;
  uniform vec2 size;
  uniform float unit;
  uniform int count;
  uniform vec4 blast[${MOST_BLASTS}];
  uniform vec4 tint[${MOST_BLASTS}];
  uniform vec4 shape[${MOST_BLASTS}];
  uniform vec4 impulse[${MOST_BLASTS}];
  out vec4 pixel;
  const float TAU=6.2831853;
  float hash(vec2 p){
    uvec2 q=uvec2(ivec2(floor(p)))*uvec2(1597334677u,3812015801u);
    uint n=(q.x^q.y)*1597334677u;
    n=(n^(n>>16))*2246822519u;
    return float(n>>8)/16777215.;
  }
  float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
  }
  float fbm(vec2 p){
    float a=0.,g=.5;
    for(int i=0;i<4;i++){a+=noise(p)*g;p=mat2(1.6,-1.2,1.2,1.6)*p+7.;g*=.5;}
    return a;
  }
  float bell(float x){return exp(-x*x);}
  // The camera may look a little past the rim, the texture mirrors there.
  vec3 scene(vec2 p){return texture(frame,p/size).rgb;}
  // The Push jerks the whole space. The camera lunges at the source, leans and
  // swings back past its rest, while gravity draws everything towards the
  // source and lets go. All of it rings out within a second.
  vec2 gravity(vec2 p,vec2 centre,float sway,float seed,float pull){
    vec2 q=(p-centre)/unit;
    float r=length(q);
    float side=mod(seed,2.)<1.?1.:-1.;
    // A lens of the size of the field, strongest at 170 units from the source.
    float well=r/170.*exp(1.-r/170.);
    q*=1.-pull*(.115+.17*well);
    float a=side*(.03*sway+.13*pull*exp(-r/210.));
    q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    // The far edge tilts away like a table.
    q*=1.+.00016*sway*dot(q,normalize(vec2(side,.55)));
    return centre+q*unit;
  }
  void main(){
    vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
    for(int i=0;i<count;i++)if(blast[i].w<.5)px=gravity(px,blast[i].xy,impulse[i].y,tint[i].w,impulse[i].x);
    vec2 bend=vec2(0.),rim=vec2(0.);
    vec3 light=vec3(0.),smoke=vec3(0.);
    float dark=0.,veil=0.;
    for(int i=0;i<count;i++){
      vec2 d=(px-blast[i].xy)/unit;
      float r=length(d),t=blast[i].z,seed=tint[i].w;
      float front=shape[i].x,wide=shape[i].y,power=shape[i].z;
      vec2 n=d/max(r,1.);
      if(blast[i].w<.5){
        // The Push. Three waves of glass shoot outwards, each one weaker. Their
        // face is steep and their back is long. They bend the picture, and a
        // lamp from the upper left shows their shape.
        float height=0.,slope=0.;
        for(int j=0;j<3;j++){
          float s=(r-front*(1.-.2*float(j)))/(wide*(1.-.16*float(j)));
          s*=s>0.?1.9:.9;
          float h=bell(s)*pow(.56,float(j));
          height+=h;slope-=2.*s*h;
        }
        bend+=n*wide*power*(.62*height+.42*slope);
        rim+=n*wide*power*height*.085;
        float lamp=dot(n,vec2(-.55,-.835))*slope;
        vec3 glass=mix(vec3(.6,.93,1.),tint[i].rgb,.28);
        light+=glass*power*(.4*max(0.,lamp)+.16*height+.2*pow(max(0.,lamp),4.));
        dark+=power*(.5*max(0.,-lamp)+.1*height);
        // Air shimmers on the first crest. Its edge melts away outside.
        float s=(r-front)/wide;
        light+=glass*power*.3*(.5+noise(n*6.+seed))*smoothstep(-1.1,.3,s)*(1.-smoothstep(.3,.72,s));
        light+=vec3(.8,.98,1.)*impulse[i].z*bell(r/64.);
      }else{
        float k=t/${BLASTS.biobomb.seconds.toFixed(2)};
        // The front races over the field and gets wider and fainter. Warm haze
        // trails behind it instead of a drawn line.
        float s=(r-front)/wide,hump=bell(s),slope=-2.*s*hump;
        bend+=n*wide*power*(.4*hump+.34*slope);
        rim+=n*wide*power*hump*.05;
        float lamp=dot(n,vec2(-.55,-.835))*slope;
        vec3 warm=mix(vec3(1.,.8,.42),tint[i].rgb,.22);
        light+=warm*power*(.24*(.45+1.1*noise(n*5.+seed))*smoothstep(-3.4,.3,s)*(1.-smoothstep(.2,1.2,s))+.22*max(0.,lamp));
        dark+=.3*power*max(0.,-lamp);
        // The burning cloud fills the deadly radius, cools down and thins out.
        float ball=shape[i].w;
        if(r<1.6*ball){
          // The pattern grows with the cloud and boils in two directions. Holes
          // open as it cools, until only shreds are left.
          vec2 q=d/ball;
          float swirl=fbm(q*1.9+vec2(.8*t,-.6*t)+seed);
          float f=fbm(q*3.3+vec2(-1.1*t,.9*t)+2.6*swirl+seed+9.);
          float fine=noise(q*13.+5.*swirl+seed);
          float torn=.62*smoothstep(.12,.95,t);
          float dens=smoothstep(.02+torn,.7+torn,1.12*(1.-length(q))+2.5*(f-.45)+.22*(fine-.5));
          float heat=dens*(.25+1.7*f)*(1.25*exp(-2.5*t)+.6*exp(-10.*t));
          vec3 fire=mix(vec3(.42,.12,.04),vec3(.96,.4,.07),smoothstep(.1,.36,heat));
          fire=mix(fire,vec3(1.,.79,.28),smoothstep(.34,.66,heat));
          fire=mix(fire,vec3(1.,.99,.84),smoothstep(.66,1.1,heat));
          float burning=smoothstep(.03,.56,heat);
          // What is left is a sickly green mist.
          vec3 mist=mix(vec3(.14,.3,.12),vec3(.66,.9,.32),smoothstep(.28,.72,f));
          // Let the mist peak as the flame dies down, then clear it before the front ends.
          float fog=.62*smoothstep(-.15,.85,1.15*(1.-length(q))+1.9*(f-.47))
                    *smoothstep(.1,.55,t)*(1.-smoothstep(.55,1.45,t));
          float cover=max(fog,.95*burning);
          // Accumulate premultiplied colour and opacity together.
          // [TESTED: 2026-12-30 · field colours, testcases/reports/2026-12-30_biobomb.md]
          smoke=mix(smoke,mix(mist,fire,burning),cover);
          veil+=cover*(1.-veil);
        }
        // Glowing spores fly out of the cloud, each at a speed of its own.
        float flying=smoothstep(.55*ball,1.05*ball,r)*pow(1.-k,1.4);
        float polar=atan(d.y,d.x)/TAU+.5;
        for(int j=0;j<2;j++){
          float many=j<1?30.:46.,cell=polar*many,id=floor(cell)+100.*float(j);
          float one=hash(vec2(id,seed+3.)),two=hash(vec2(id,seed+11.));
          float a=((mod(id,100.)+.2+.6*one)/many-.5)*TAU,far=mix(120.,400.,two*two);
          vec2 way=vec2(cos(a),sin(a)),v=d-way*far*impulse[i].x;
          float along=dot(v,way),across=dot(v,vec2(-way.y,way.x)),thick=mix(2.6,1.3,k)*(.55+.75*one);
          float tail=along>0.?thick:thick+impulse[i].y;
          float dot_=exp(-across*across/(thick*thick)-along*along/(tail*tail))+.22*exp(-dot(v,v)/(30.*thick*thick));
          light+=mix(vec3(1.,.72,.24),vec3(.66,.96,.34),two)*flying*dot_*(.55+.6*one);
        }
        light+=vec3(1.,.55,.16)*impulse[i].z*bell(r/(1.5*ball+30.));
        light+=vec3(1.,.95,.8)*impulse[i].w*bell(r/100.);
      }
    }
    vec3 c=vec3(scene(px-(bend+rim)*unit).r,scene(px-bend*unit).g,scene(px-(bend-rim)*unit).b);
    c*=1.-min(dark,.5);
    c=c*(1.-veil)+smoke+light;
    pixel=vec4(c,1.);
  }`

// One small context lives as long as the page. Browsers may take it away in
// the background, then the next blast opens a new one.
let lens
function openLens(){
  if(lens?.gl.isContextLost())lens=undefined
  if(lens!==undefined)return lens
  lens=null
  const el=document.createElement('canvas')
  const gl=el.getContext('webgl2',{alpha:false,antialias:false,depth:false})
  if(!gl)return lens
  const program=gl.createProgram()
  for(const [type,code] of [[gl.VERTEX_SHADER,`#version 300 es
    void main(){
      vec2 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`],[gl.FRAGMENT_SHADER,lensCode]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    // It died while it was being opened, the next blast tries again.
    if(gl.isContextLost())lens=undefined
    return null
  }
  gl.useProgram(program)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
    [gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT],[gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT]])gl.texParameteri(gl.TEXTURE_2D,name,value)
  const at=name=>gl.getUniformLocation(program,name)
  const mine={el,gl,size:at('size'),unit:at('unit'),count:at('count'),blast:at('blast'),tint:at('tint'),shape:at('shape'),impulse:at('impulse'),
    positions:new Float32Array(4*MOST_BLASTS),colours:new Float32Array(4*MOST_BLASTS),
    shapes:new Float32Array(4*MOST_BLASTS),impulses:new Float32Array(4*MOST_BLASTS)}
  el.addEventListener('webglcontextlost',()=>{if(lens===mine)lens=undefined})
  return lens=mine
}
// Compile before the first pickup. The first draw costs time as well, so
// loudMoment() in web/paint.js shows both blasts once behind the briefing.
export const prepareBlasts=()=>Boolean(!calmBlasts.matches && openLens())
// A benchmark must not report a full WebGL pass if the driver resets mid-run.
export const blastContext=()=>lens?.gl

// The first lunge is sharper. Fade the extra pull to zero before the
// original return, and send the same displacement to the GPU and pointer.
const ATTACK_SECONDS=.16,EXTRA_PULL=.28
function pushPull(t){
  const u=Math.min(1,t/ATTACK_SECONDS)
  return Math.exp(-5.2*t)*Math.sin(11.5*t)*(1+EXTRA_PULL*(1-u*u*(3-2*u)))
}

// The simulation keeps a blast while its front runs.
const noBlasts=[]
export const blastsOf=(m,phase=1)=>!m.boosts?.blasts.length||!prepareBlasts()?noBlasts:
  m.boosts.blasts.slice(-MOST_BLASTS).map(b=>{
    const age=Math.max(0,(m.ticks-1+phase-b.from)*STEP)
    // Shared by all pixels and by pointer input for this displayed frame.
    const wave=b.kind==='wave',k=Math.min(1,age/BLASTS[b.kind].seconds),rise=Math.min(1,age/.025)
    return {...b,age,front:frontAt(b.kind,age),wide:wave?20+42*Math.sqrt(k):9+31*k,
      power:wave?(1-k)**1.55*rise*rise*(3-2*rise):(1-k)**1.45,
      pull:wave?pushPull(age):0,sway:wave?Math.exp(-4.2*age)*Math.sin(7.5*age):0}
  })

// A little jolt of the camera after a bomb. The slight zoom hides the edge of the picture.
export function blastShake(m,list=blastsOf(m)){
  let x=0,y=0,strength=0
  for(const b of list){
    if(!SHAKE[b.kind])continue
    const [units,seconds]=SHAKE[b.kind],power=units*Math.exp(-b.age/seconds)
    if(power<.05)continue
    x+=power*Math.sin(b.age*74+b.from)
    y+=power*Math.sin(b.age*91+2*b.from)
    strength+=power
  }
  return strength?{x,y,zoom:1+2.2*strength/Math.min(m.w,m.h)}:null
}

// Bend the finished frame. `c` still carries the transform of the field.
export function paintBlasts(c,m,list=blastsOf(m)){
  if(!list.length)return
  // The field may already have fallen back to rings while drawing the pickup.
  const {canvas}=c,view=c.getTransform()
  if(!lens||lens.gl.isContextLost())return {view,list:noBlasts}
  const at=lens,{el,gl,positions,colours,shapes,impulses}=at
  if(el.width!==canvas.width||el.height!==canvas.height){
    el.width=canvas.width;el.height=canvas.height
    gl.viewport(0,0,el.width,el.height)
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas)
  gl.uniform2f(at.size,el.width,el.height)
  gl.uniform1f(at.unit,view.a)
  gl.uniform1i(at.count,list.length)
  // Keep the staging arrays for the lifetime of the context. Upload only
  // the active prefix, without allocating temporary arrays per pixel pass.
  for(let i=0;i<list.length;i++){
    const b=list[i],offset=i*4
    const t=b.age,wave=b.kind==='wave'
    shapes[offset]=b.front
    shapes[offset+1]=b.wide
    shapes[offset+2]=b.power
    shapes[offset+3]=wave?0:BOMB_RADIUS*(.12+.88*(1-Math.exp(-6*t)))*(1+.16*t/BLASTS.biobomb.seconds)
    impulses[offset]=wave?b.pull:1-Math.exp(-2.7*t)
    impulses[offset+1]=wave?b.sway:15*Math.exp(-3.6*t)
    impulses[offset+2]=wave?Math.exp(-16*t):.42*Math.exp(-3.8*t)
    impulses[offset+3]=wave?0:.7*Math.exp(-15*t)
    positions[offset]=b.x*view.a+view.e
    positions[offset+1]=b.y*view.d+view.f
    positions[offset+2]=b.age
    positions[offset+3]=Number(b.kind==='biobomb')
    colours.set(blastRGB[m.players[b.owner].color-1],offset)
    colours[offset+3]=b.from%97
  }
  gl.uniform4fv(at.shape,shapes,0,4*list.length)
  gl.uniform4fv(at.impulse,impulses,0,4*list.length)
  gl.uniform4fv(at.blast,positions,0,4*list.length)
  gl.uniform4fv(at.tint,colours,0,4*list.length)
  gl.drawArrays(gl.TRIANGLES,0,3)
  // Without its context the lens is blank. Keep the plain frame then.
  if(gl.isContextLost())return {view,list:noBlasts}
  c.save()
  c.setTransform(1,0,0,1,0,0)
  c.globalCompositeOperation='copy'
  c.drawImage(el,0,0)
  c.restore()
  return {view,list,width:canvas.width,height:canvas.height}
}

// Sample the last displayed lens at the pointer only. Follow gravity() and
// the green channel of the front, without a synchronous GPU readback.
// [TESTED: 2026-12-30 · mouse and touch, testcases/reports/2026-12-30_301.md]
export function blastPoint({view,list,width,height},px,py){
  let x=(px-view.e)/view.a,y=(py-view.f)/view.d
  for(const b of list)if(b.kind==='wave'){
    const dx=x-b.x,dy=y-b.y,r=Math.hypot(dx,dy),side=b.from%97%2?-1:1
    const {pull,sway}=b
    const zoom=1-pull*(.115+.17*r/170*Math.exp(1-r/170))
    const a=side*(.03*sway+.13*pull*Math.exp(-r/210)),cs=Math.cos(a),sn=Math.sin(a)
    const u=zoom*(dx*cs-dy*sn),v=zoom*(dx*sn+dy*cs)
    const tilt=1+.00016*sway*(u*side+.55*v)/Math.hypot(1,.55)
    x=b.x+u*tilt;y=b.y+v*tilt
  }
  // All fronts sample the same point after the camera movement.
  let sx=x,sy=y
  for(const b of list){
    const dx=x-b.x,dy=y-b.y,r=Math.hypot(dx,dy)
    const {front,wide,power}=b
    let bend=0
    if(b.kind==='wave'){
      for(let j=0;j<3;j++){
        let s=(r-front*(1-.2*j))/(wide*(1-.16*j))
        s*=s>0?1.9:.9
        bend+=(.62-.84*s)*Math.exp(-s*s)*.56**j
      }
      bend*=wide*power
    }else{
      const s=(r-front)/wide
      bend=wide*power*(.4-.68*s)*Math.exp(-s*s)
    }
    sx-=dx/Math.max(1,r)*bend
    sy-=dy/Math.max(1,r)*bend
  }
  // Match MIRRORED_REPEAT in texture pixels, before undoing the field
  // transform. A reflected flag is selectable even during camera recoil.
  return {x:mirrorSample(sx,view.a,view.e,width),y:mirrorSample(sy,view.d,view.f,height)}
}

function mirrorSample(value,scale,offset,size){
  const pixel=value*scale+offset
  if(!size||pixel>=0&&pixel<=size)return value
  const folded=Math.abs(pixel%(2*size))
  return (Math.min(folded,2*size-folded)-offset)/scale
}
