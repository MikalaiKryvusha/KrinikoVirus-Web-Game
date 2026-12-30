// The look of moving marks: rings turn slowly, light runs along a cloth
// without steps, halos breathe, the white flag turns like any other flag.
// Paints controlled matches with the real module and reads the pixels.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch()
const url='http://127.0.0.1:'+server.address().port+'/?lang=en'
const errors=[]
async function open(options={},script){
  const p=await browser.newPage({viewport:{width:1000,height:600},...options})
  p.on('pageerror',e=>errors.push(e.message))
  if(script)await p.addInitScript(script)
  await p.goto(url)
  await p.waitForSelector('#play')
  await p.evaluate(async()=>{
    const {createMatch,flag}=await import('./match.js'),P=await import('./paint.js')
    P.prepareTexture()
    const canvas=document.createElement('canvas')
    canvas.width=1000;canvas.height=600
    canvas.style.cssText='position:fixed;inset:0;width:1000px;height:600px;z-index:99'
    document.body.append(canvas)
    const c=canvas.getContext('2d',{willReadFrequently:true}),bg=document.createElement('canvas')
    bg.width=1000;bg.height=600
    const g=bg.getContext('2d');g.fillStyle='#061727';g.fillRect(0,0,1000,600)
    const roster=[1,2].map(i=>({role:'manual',team:i,color:i,level:3,temper:3}))
    window.stand={createMatch,flag,P,c,bg,
      make(mode,n=0){
        const m=createMatch(1000,600,3,mode,false,3,3,roster),own=m.units.filter(u=>u.team===0)
        m.units=Array.from({length:n},(_,i)=>({...own[i%own.length],x:100+i*30,y:300,phase:0}))
        m.players[0].count=n;m.players[1].count=0
        return m
      },
      pixel:(x,y)=>Array.from(c.getImageData(x,y,1,1).data).slice(0,3),
      settle:async(m,ms=1200)=>{for(const end=performance.now()+ms;performance.now()<end;await new Promise(requestAnimationFrame))P.paint(c,m,bg)}}
  })
  return p
}
try{
  const p=await open()
  const seen=await p.evaluate(async()=>{
    const {make,P,c,bg,flag,settle,pixel}=stand,out={}
    // Read the brightness around a ring at two moments and find the shift.
    const ring=(m,x,y,r)=>{P.paint(c,m,bg);const d=c.getImageData(0,0,1000,600).data
      return Array.from({length:720},(_,i)=>{const a=i*Math.PI/360,k=(Math.round(y+r*Math.sin(a))*1000+Math.round(x+r*Math.cos(a)))*4;return d[k]+d[k+1]+d[k+2]})}
    const shift=(m,x,y,r)=>{
      m.ticks=0;const a=ring(m,x,y,r);m.ticks=30;const z=ring(m,x,y,r)
      let best=0,score=-1
      for(let k=-15;k<=15;k++){let v=0;for(let i=0;i<720;i++)v+=a[i]*z[(i+k+720)%720];if(v>score){score=v;best=k}}
      return best/2
    }
    const D=make('domination'),[A,B]=D.objective.points
    out.left=shift(D,A.x,A.y,34);out.right=shift(D,B.x,B.y,34)
    // The large ring of the free flag stands round the middle of the cloth and
    // the pole, the small one round the virus that carries the flag.
    const F=make('ctf'),free=F.objective.flag
    out.free=shift(F,free.x+16.5,free.y-19,34)
    const H=make('ctf',1),taken=H.objective
    Object.assign(H.units[0],{x:taken.flag.x,y:taken.flag.y})
    Object.assign(taken.flag,{team:1,player:0});taken.carrier=H.units[0]
    out.carrier=shift(H,taken.flag.x,taken.flag.y,13)
    // The largest brightness jump between neighbouring pixels of a cloth.
    const L=make('last',1);L.units[0].x=900;flag(L,0,{x:400,y:300},0)
    let jump=0,low=999,high=0,blink=0,before=null
    for(let t=0;t<120;t++){
      L.ticks+=2;P.paint(c,L,bg)
      const row=c.getImageData(406,273,22,1).data
      // The same place may not change abruptly from one frame to the next.
      if(before)for(let i=2;i<20;i++)blink=Math.max(blink,Math.abs(row[i*4+1]-before[i*4+1]))
      before=row
      for(let i=0;i<22;i++){const v=row[i*4+1];low=Math.min(low,v);high=Math.max(high,v);if(i)jump=Math.max(jump,Math.abs(v-row[i*4-3]))}
    }
    out.cloth={low,high,jump,blink}
    const halo=async n=>{const m=make('survival',n),seen=[]
      await settle(m)
      for(let i=0;i<150;i++){m.ticks++;P.paint(c,m,bg);seen.push(stand.pixel(100,288)[1])}
      return Math.max(...seen)-Math.min(...seen)}
    // The dashes of an owned zone are lighter than the colour of its team, so
    // they stay visible inside a swarm of that colour.
    const O=make('domination');O.objective.points[0].team=1
    await settle(O)
    const q=O.objective.points[0];out.dash=[0,0,0]
    for(let i=0;i<360;i++){const a=i*Math.PI/180,v=pixel(Math.round(q.x+34*Math.cos(a)),Math.round(q.y+34*Math.sin(a)));if(v[1]>out.dash[1]||v[1]===out.dash[1]&&v[0]>out.dash[0])out.dash=v}
    // At the brightest moment the light between the viruses of a dense crowd
    // stays far from solid paint and fades towards the outside without a step.
    const T=make('survival',120)
    T.units.forEach((u,i)=>Object.assign(u,{x:500+6*Math.sqrt(i)*Math.cos(i*2.4),y:300+6*Math.sqrt(i)*Math.sin(i*2.4)}))
    await settle(T);T.ticks=72;P.paint(c,T,bg)
    const inside=[];for(let x=460;x<=540;x++)for(let y=260;y<=340;y+=2)inside.push(pixel(x,y)[1])
    out.crowdLight=inside.sort((a,b)=>a-b)[Math.floor(inside.length/2)]
    out.rim=0;for(let y=250;y<=350;y+=10)for(let x=576;x<606;x++)out.rim=Math.max(out.rim,Math.abs(pixel(x,y)[1]-pixel(x+1,y)[1]))
    out.twenty=await halo(20);out.crowd=await halo(25)
    return out
  })
  console.log('Rings, cloth and halos',JSON.stringify(seen))
  assert.ok(seen.left>0 && seen.right<0 && seen.free>0 && seen.carrier>0,'left and white flag clockwise, right the other way')
  assert.ok(seen.cloth.jump<=8 && seen.cloth.high-seen.cloth.low>20,'light moves without steps')
  assert.ok(seen.cloth.blink<=6,'light jumps between two frames, '+seen.cloth.blink)
  assert.ok(seen.dash[0]>130 && seen.dash[1]>240,'light dashes of an owner '+seen.dash)
  assert.ok(seen.crowdLight<165,'a crowd turns into a blot, '+seen.crowdLight)
  assert.ok(seen.rim<=16,'the halo ends in a step of '+seen.rim)
  assert.equal(seen.twenty,0)
  assert.ok(seen.crowd>=6)

  // The white flag faces right except when pressed against the right rim.
  // A flag planted at the same place looks the other way.
  const white=await p.evaluate(async()=>{
    const {make,P,c,bg,flag,settle,pixel}=stand,m=make('ctf',1),f=m.objective.flag
    m.units[0].x=900
    // The white dashes round a free flag would count as cloth.
    const solid=c.stroke.bind(c)
    c.stroke=(...a)=>{if(!c.getLineDash().length)solid(...a)}
    Object.assign(f,{x:400,y:300})
    await settle(m,300)
    flag(m,0,{x:400,y:300},0)
    await settle(m,900)
    const teal=([r,g,b])=>g>r+60&&b>r+40,pearl=([r,g,b])=>Math.min(r,g,b)>150
    const right=pixel(418,273),left=pixel(382,273)
    m.players[0].flags.length=0
    await settle(m,500)
    // Carry it over a planted flag, then to both rims.
    m.players[0].flags.length=0
    flag(m,0,{x:600,y:300},0)
    await settle(m,300)
    f.x=600;await settle(m,700)
    const over=[pixel(612,268),pixel(620,272)]
    m.players[0].flags.length=0
    const width=()=>{const from=Math.max(0,f.x-40),d=c.getImageData(from,273,f.x-from+41,1).data,pole=f.x-from;let l=pole,r=pole
      for(let i=0;i<d.length/4;i++)if(Math.min(d[i*4],d[i*4+1],d[i*4+2])>165){l=Math.min(l,i);r=Math.max(r,i)}
      return r-pole-(pole-l)}
    const reach=[]
    for(const x of [500,60,20,900,955]){f.x=x;await settle(m,400);reach.push(width())}
    // Run the clock in small steps and read the actual cloth transform.
    let now=performance.now(),matrix,number,pole
    const gradient=c.createLinearGradient.bind(c),stroke=c.stroke.bind(c),translate=c.translate.bind(c)
    const line=c.lineTo.bind(c),edges=[]
    c.lineTo=(x,y)=>{if(x===16.5)edges.push(y);return line(x,y)}
    c.createLinearGradient=(...a)=>{if(a[2]===32)matrix=c.getTransform();return gradient(...a)}
    c.translate=(x,y)=>{if(x>900&&y===300)pole=x;return translate(x,y)}
    c.stroke=(...a)=>{if(a[0] instanceof Path2D)number=c.getTransform();return stroke(...a)}
    Object.defineProperty(performance,'now',{configurable:true,value:()=>now})
    f.team=2;f.player=1
    const sample=x=>{
      f.x=x;now+=20;edges.length=0;number=null;P.paint(c,m,bg)
      const centre=matrix.e+16.5*matrix.a
      if(f.team){
        const digit=number.transformPoint({x:8,y:8})
        const [upper,lower]=edges.slice(-2)
        if(!Number.isFinite(upper)||Math.abs(digit.y-(matrix.f+(upper+lower)/2))>.001)throw Error('number detached from wave')
        if(Math.abs(digit.x-centre)>.001||number.a<.61||matrix.e+32*matrix.a>=1000)throw Error('number slipped or collapsed')
      }
      return [+((centre-pole)/16.5).toFixed(6),pole,number?.a]
    }
    const toward=Array.from({length:28},(_,i)=>sample(Math.min(992,956+2*i)))
    const side=width()
    f.team=f.player=null
    sample(992)
    const row=c.getImageData(955,273,45,1).data
    let wall=0;for(let i=0;i<45;i++)if(Math.min(row[i*4],row[i*4+1],row[i*4+2])>165)wall++
    const edge=[965,963,966,962].map(x=>sample(x)[0])
    const away=Array.from({length:18},()=>sample(935)[0])
    delete performance.now
    return {wall,side,edge,toward,away,beside:pearl(right)&&teal(left),right,left,over,opaque:over.every(([r,g,b])=>Math.min(r,g,b)>225),reach}
  })
  console.log('White flag',JSON.stringify(white))
  assert.ok(white.beside,'a flag planted at the white one looks left')
  assert.ok(white.opaque,'nothing shines through the white cloth')
  assert.ok(white.reach.every(v=>v>=24),'right in open space and near the left rim')
  assert.ok(white.side<=-24,'left against the right rim')
  assert.deepEqual(white.toward.at(-1),[-1,992,1],'pole on the carrier and digit unmirrored')
  assert.ok(white.toward.every(([scale,x,digit])=>x+32*Math.max(scale,0)<1000 && digit>=.61 && digit<=1))
  assert.deepEqual(white.edge,[-1,-1,-1,-1],'a few pixels of jitter cannot turn the cloth again')
  assert.equal(white.away.at(-1),1)
  for(const path of [white.toward.map(v=>v[0]),white.away]){
    assert.ok(path.some(v=>Math.abs(v)<.25)&&path.every((v,i)=>!i||Math.abs(v-path[i-1])<.25),'smooth turn')
  }
  assert.ok(white.wall>=24,'whole at the right wall, '+white.wall)
  // Measure the white cloth and the actual carrier separately while the
  // virus jitters, sprints, hands off the flag, then dies.
  const motion=await p.evaluate(()=>{
    const {make,P,c,bg}=stand,m=make('ctf',2),o=m.objective,f=o.flag
    o.carrier=m.units[0]
    f.team=1;f.player=0
    const gradient=c.createLinearGradient.bind(c),arc=c.arc.bind(c)
    let pole,ring
    c.createLinearGradient=(...a)=>{if(a[2]===32)pole=c.getTransform().e;return gradient(...a)}
    c.arc=(...a)=>{if(a[2]===13)ring=c.getTransform().e;return arc(...a)}
    function at(x){
      m.ticks++
      f.x=x
      if(o.carrier)o.carrier.x=x
      P.paint(c,m,bg)
      if(f.x!==x||ring!==x)throw Error('ring or real position moved')
      return pole
    }
    at(500)
    const wobble=Array.from({length:36},(_,i)=>at(i%2?502:498)).slice(-20)
    const lag=Array.from({length:20},(_,i)=>506+4*i-at(506+4*i))
    o.carrier=m.units[1]
    const next=at(589)
    at(591);o.carrier=null;f.team=f.player=null
    return {span:Math.max(...wobble)-Math.min(...wobble),lag:Math.max(...lag),next,drop:at(591)}
  })
  console.log('White flag motion',motion)
  assert.ok(motion.span>0&&motion.span<2,'damp a four-unit shake')
  assert.ok(motion.lag>0&&motion.lag<=3.01,'pole stays inside the carrier ring')
  assert.equal(motion.next,589)
  assert.equal(motion.drop,591)
  // Under the buttons in the corner the cloth stands lower than the flag lies.
  // Whoever steers into the ring has to find the flag there.
  const corner=await p.evaluate(()=>{
    const {make,P,c,bg}=stand,stroke=c.stroke.bind(c),out=[]
    c.stroke=(...a)=>{if(c.getLineDash().length){const t=c.getTransform();window.at=[t.e,t.f]}return stroke(...a)}
    for(const [x,y] of [[980,16],[500,300],[500,20]]){const m=make('ctf');Object.assign(m.objective.flag,{x,y});m.ticks++;P.paint(c,m,bg);out.push(Math.hypot(at[0]-x,at[1]-y))}
    delete c.stroke
    return out
  })
  console.log('From the ring to the flag',corner.map(v=>v.toFixed(1)).join(' '))
  assert.ok(corner[0]<.5&&corner.slice(1).every(v=>v>5&&v<30),'the ring stands where the flag can be taken '+corner)
  // A free flag calls for attention with the ring of a control point round the
  // whole flag. On a carrier the ring is small. It grows and shrinks smoothly.
  const ring=await p.evaluate(()=>{
    const {make,P,c,bg}=stand,arc=c.arc.bind(c),stroke=c.stroke.bind(c),dash=c.setLineDash.bind(c)
    let now=performance.now(),size,seen
    Object.defineProperty(performance,'now',{configurable:true,value:()=>now})
    c.arc=(...a)=>{size=a[2];return arc(...a)}
    c.setLineDash=v=>{if(v.length)seen=[];return dash(v)}
    c.stroke=(...a)=>{
      const pattern=c.getLineDash()
      if(pattern.length){
        const t=c.getTransform()
        seen.push({x:t.e,y:t.f,radius:size*Math.hypot(t.a,t.b),dashes:2*Math.PI*size/(pattern[0]+pattern[1]),width:c.lineWidth,dash:pattern[0],cap:c.lineCap,ink:c.strokeStyle})
      }
      return stroke(...a)
    }
    const draw=m=>{now+=16;m.ticks++;P.paint(c,m,bg);return seen}
    // The rings of a neutral control point, the last one painted.
    const place=draw(make('domination')).map(({x,y,...look})=>look)
    const m=make('ctf',1),o=m.objective,f=o.flag,virus=m.units[0]
    const [edge,line]=draw(m),lying=[edge,line].map(({x,y,...look})=>look)
    // The bounds of the flag, read from a field without the ring and the rays.
    const at=[line.x-f.x,line.y-f.y]
    Object.assign(virus,{x:f.x,y:f.y});o.carrier=virus;f.team=1;f.player=0
    const shrink=Array.from({length:120},()=>draw(m)[1])
    o.carrier=null;f.team=f.player=null
    const grow=Array.from({length:120},()=>draw(m)[1])
    delete performance.now
    for(const key of ['arc','stroke','setLineDash'])delete c[key]
    const steps=list=>Math.max(...list.map((v,i)=>i?Math.abs(v.radius-list[i-1].radius):0))
    return {place,lying,at,start:shrink[0].radius,small:shrink.at(-1),home:[f.x,f.y],back:grow.at(-1).radius,
      step:Math.max(steps(shrink),steps(grow)),falls:shrink.every((v,i)=>!i||v.radius<=shrink[i-1].radius),rises:grow.every((v,i)=>!i||v.radius>=grow[i-1].radius)}
  })
  console.log('Ring of the white flag',JSON.stringify(ring))
  assert.deepEqual(ring.lying,ring.place,'a free flag has the ring of a control point')
  // Pole from -41 to 3 and a cloth up to 34 units wide with its waves.
  for(const [x,y] of [[-3,3],[-3,-41],[34,-41],[34,-12]])assert.ok(Math.hypot(x-ring.at[0],y-ring.at[1])<ring.lying[1].radius-1,'the ring holds the whole flag')
  assert.ok(Math.abs(ring.small.radius-13)<.05 && Math.abs(ring.small.dashes-9)<.01,'small ring on the carrier '+JSON.stringify(ring.small))
  assert.ok(Math.hypot(ring.small.x-ring.home[0],ring.small.y-ring.home[1])<.05,'round the carrier itself')
  assert.ok(ring.start>30 && ring.step<3 && ring.falls && ring.rises && Math.abs(ring.back-34)<.05,'the ring changes its size smoothly')
  await p.close()

  const reduced=await open({reducedMotion:'reduce'})
  const direct=await reduced.evaluate(()=>{
    const {make,P,c,bg}=stand,m=make('ctf'),f=m.objective.flag
    return [500,992,970,940].map(x=>{
      f.x=x
      P.paint(c,m,bg)
      return P.flagSide(f)
    })
  })
  assert.deepEqual(direct,[1,-1,-1,1])
  console.log('Reduced motion, both directions',direct)
  await reduced.close()

  // The golden light of the flag. The prerendered sheet must really be in use,
  // a shader that fails to compile falls back to plain rays without a word.
  const aura=await open()
  const golden=await aura.evaluate(()=>{
    const {make,P,c,bg}=stand,m=make('ctf',1),out={cells:0,flicker:0},widths=[]
    m.units[0].x=60;m.units[0].y=60
    Object.assign(m.objective.flag,{x:483,y:327})
    // The dashes of the free flag cross the light. Measure the light alone.
    const stroke=c.stroke.bind(c)
    c.stroke=(...a)=>{if(!c.getLineDash().length)stroke(...a)}
    const draw=c.drawImage.bind(c)
    c.drawImage=(...a)=>{if(a.length===9&&a[0].width===1280&&a[0].height===960)out.cells++;return draw(...a)}
    const frame=second=>{m.ticks=1+Math.round(60*second);P.paint(c,m,bg);return c.getImageData(400,200,200,200).data}
    // Red carries most of the gold. Average a small patch, as the eye does.
    const patch=(d,x,y)=>{let s=0;for(let i=-3;i<4;i++)for(let j=-3;j<4;j++)s+=d[(Math.round(y)+j)*800+(Math.round(x)+i)*4];return s/49-6}
    const rays=Array.from({length:14},()=>[])
    let last
    for(let t=0;t<16;t+=.25){
      const d=frame(t)
      for(let i=0;i<14;i++){
        const a=-Math.PI*(.04+.92*i/13),at=r=>patch(d,100+r*Math.cos(a),100+r*Math.sin(a))
        rays[i].push((at(26)+at(34)+at(42))/3)
        // How wide is the last step to darkness? Count lit points on short
        // arcs. A contour ends all of them together, grain one after another.
        const lit=r=>{let n=0;for(let j=-6;j<=6;j++){const w=a+j*.012;if(d[(Math.round(100+r*Math.sin(w)))*800+Math.round(100+r*Math.cos(w))*4]>6)n++}return n/13}
        let full=30,empty=30
        for(let r=30;r<72;r++){if(lit(r)>.9)full=r;if(lit(r)>.1)empty=r}
        widths.push(empty-full)
      }
      if(last)out.flicker=Math.max(out.flicker,...rays.map((v,i)=>Math.abs(v.at(-1)-last[i])))
      last=rays.map(v=>v.at(-1))
    }
    const middle=v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)]
    out.swing=middle(rays.map(v=>(Math.max(...v)-Math.min(...v))/2/(v.reduce((a,b)=>a+b)/v.length)))
    out.rim=widths.reduce((a,b)=>a+b)/widths.length
    // The loop closes: sixteen seconds later the light is the same.
    const a=frame(0).slice(),b=frame(16)
    out.seam=Math.max(...rays.map((_,i)=>{const w=-Math.PI*(.04+.92*i/13),x=100+34*Math.cos(w),y=100+34*Math.sin(w);return Math.abs(patch(a,x,y)-patch(b,x,y))}))
    return out
  })
  console.log('Golden light',JSON.stringify(golden))
  assert.ok(golden.cells>=128,'the aura sheet is drawn')
  assert.ok(golden.rim>=2.4,'the light dissolves without a contour over '+golden.rim)
  assert.ok(golden.swing>.2,'the rays kindle and fade, '+golden.swing)
  assert.ok(golden.flicker<9,'slowly, largest change in a quarter of a second '+golden.flicker)
  assert.ok(golden.seam<1.5,'no jump at the end of the loop '+golden.seam)
  await aura.close()

  // Without WebGL 2 the light of the flag still takes the colour of a team.
  const plain=await open({},()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...rest){return /webgl/.test(kind)?null:get.call(this,kind,...rest)}
  })
  const light=await plain.evaluate(async()=>{
    const {make,settle,pixel}=stand,out=[]
    for(const player of [null,0]){
      const m=make('ctf',1)
      m.units[0].x=900
      Object.assign(m.objective.flag,{x:400,y:300,player,team:player===null?null:1})
      await settle(m,1500)
      out.push(pixel(417,250))
    }
    return out
  })
  console.log('Plain light',JSON.stringify(light))
  assert.ok(light[1][2]>light[0][2]+8,'the teal of the carrier shows in the light')
  await plain.close()

  // The Hunt lesson lights each Queen in the colour of her own colony.
  const lesson=await open()
  const tints=await lesson.evaluate(async()=>{
    const own=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'fillStyle'),seen=[]
    Object.defineProperty(CanvasRenderingContext2D.prototype,'fillStyle',{get:own.get,set(v){if(this.canvas.width===160&&String(v).startsWith('rgba'))seen.push(v);own.set.call(this,v)}})
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=264
    stand.P.illustrate(canvas,'mode-hunt')
    Object.defineProperty(CanvasRenderingContext2D.prototype,'fillStyle',own)
    return seen
  })
  assert.deepEqual(tints,['rgba(255,80,126,1)','rgba(79,255,225,1)'])
  await lesson.close()
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
