// Everything that repeats per virus goes to the graphics card in one list. The
// batch takes the same drawImage() calls as a canvas, remembers them and draws
// thousands with a single instanced command. The finished layer then lands on
// the field as one picture. Many small calls choke mobile GPUs, see
// researches/19_gpu_swarm.md. Without WebGL 2 the callers draw on the canvas
// itself, with the same code and the same look.
// [TESTED: 2026-12-29 · tests/swarm-browser.mjs, testcases/reports/2026-12-29_swarm.md]
const PAGE=2048,GUTTER=2,BYTES=32,RING=3,PAGES=4,LIGHT=8
const FLOATS=BYTES/4,SHORTS=BYTES/2

const vertexCode=`#version 300 es
  // One corner of one picture. Place, size and strength, then its part of the page.
  layout(location=0) in vec4 place;
  layout(location=1) in float strength;
  layout(location=2) in vec4 part;
  layout(location=3) in float page;
  uniform vec4 view;
  uniform vec2 size;
  out vec2 uv;
  out float shine;
  flat out int from;
  flat out float cover;
  void main(){
    vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
    vec2 px=(place.xy+corner*place.zw)*view.xy+view.zw;
    gl_Position=vec4(px.x/size.x*2.-1.,1.-px.y/size.y*2.,0.,1.);
    uv=(part.xy+corner*part.zw)/${PAGE}.;
    shine=strength;
    // The fourth bit marks light. It adds its colour and covers nothing.
    from=int(page)&7;
    cover=page<7.5?1.:0.;
  }`
const fragmentCode=`#version 300 es
  precision mediump float;
  uniform sampler2D pages[${PAGES}];
  in highp vec2 uv;
  in float shine;
  flat in int from;
  flat in float cover;
  out vec4 pixel;
  // Several pages at hand keep mixed pictures in one command.
  void main(){
    vec4 c;
    if(from==0)c=texture(pages[0],uv);
    else if(from==1)c=texture(pages[1],uv);
    else if(from==2)c=texture(pages[2],uv);
    else c=texture(pages[3],uv);
    pixel=vec4(c.rgb,c.a*cover)*shine;
  }`

function open(){
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false})
  if(!gl)return null
  const program=gl.createProgram()
  for(const [type,code] of [[gl.VERTEX_SHADER,vertexCode],[gl.FRAGMENT_SHADER,fragmentCode]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,code);gl.compileShader(shader);gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  // A context can die while it is being opened. Then try again next time.
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return gl.isContextLost()?undefined:null
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  const at=name=>gl.getUniformLocation(program,name),view=at('view'),size=at('size')
  gl.uniform1iv(at('pages'),Array.from({length:PAGES},(_,i)=>i))

  // Pictures move onto shared pages when they are drawn for the first time.
  const pages=[],known=new Map()
  function newPage(){
    const texture=gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,PAGE,PAGE)
    for(const [name,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],
      [gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,name,value)
    const page={texture,x:0,y:0,row:0}
    pages.push(page)
    return page
  }
  function settle(image){
    const w=image.width+GUTTER,h=image.height+GUTTER
    if(w>PAGE+GUTTER||h>PAGE+GUTTER)throw Error('A picture for the swarm is larger than a page')
    let page=pages.at(-1)??newPage()
    if(page.x+image.width>PAGE){page.x=0;page.y+=page.row;page.row=0}
    if(page.y+image.height>PAGE)page=newPage()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,page.texture)
    gl.texSubImage2D(gl.TEXTURE_2D,0,page.x,page.y,gl.RGBA,gl.UNSIGNED_BYTE,image)
    const index=pages.indexOf(page),spot={shelf:Math.floor(index/PAGES),slot:index%PAGES,x:page.x,y:page.y,w:image.width,h:image.height}
    page.x+=w;page.row=Math.max(page.row,h)
    known.set(image,spot)
    return spot
  }

  // Three buffers take turns, so the card never waits for the last frame.
  let capacity=0,turn=0,ring=[],data,floats,shorts
  function grow(count){
    capacity=Math.max(1024,2*capacity,count)
    for(const {array,buffer} of ring){gl.deleteVertexArray(array);gl.deleteBuffer(buffer)}
    ring=Array.from({length:RING},()=>{
      const array=gl.createVertexArray(),buffer=gl.createBuffer()
      gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      gl.bufferData(gl.ARRAY_BUFFER,capacity*BYTES,gl.DYNAMIC_DRAW)
      for(const place of [0,1,2,3]){gl.enableVertexAttribArray(place);gl.vertexAttribDivisor(place,1)}
      return {array,buffer}
    })
    const old=floats
    data=new ArrayBuffer(capacity*BYTES);floats=new Float32Array(data);shorts=new Uint16Array(data)
    if(old)floats.set(old)
  }
  function aim(first){
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,BYTES,first*BYTES)
    gl.vertexAttribPointer(1,1,gl.FLOAT,false,BYTES,first*BYTES+16)
    gl.vertexAttribPointer(2,4,gl.UNSIGNED_SHORT,false,BYTES,first*BYTES+20)
    gl.vertexAttribPointer(3,1,gl.UNSIGNED_SHORT,false,BYTES,first*BYTES+28)
  }

  let count=0,runs=[],saved=[],lastImage=null,lastSpot=null,shape=[]
  const batch={
    canvas,globalAlpha:1,globalCompositeOperation:'source-over',calls:0,
    lost:()=>gl.isContextLost(),
    save(){saved.push([batch.globalAlpha,batch.globalCompositeOperation])},
    restore(){[batch.globalAlpha,batch.globalCompositeOperation]=saved.pop()},
    // The two forms of the canvas call that the game uses. This runs up to
    // twelve thousand times a frame, so it creates no objects and asks the
    // page for nothing.
    drawImage(image,a,b,c,d,e,f0,g,h0){
      if(image!==lastImage){lastSpot=known.get(image)??settle(image);lastImage=image}
      // Colours are multiplied by their alpha, so light with an alpha of zero adds
      // up among the ordinary pictures and needs no layer of its own.
      const spot=lastSpot,light=batch.globalCompositeOperation==='lighter',op=light?'source-over':batch.globalCompositeOperation,part=h0!==undefined
      const run=runs[runs.length-1],shelf=spot.shelf
      if(run?.op===op&&run.shelf===shelf)run.count++
      else runs.push({op,shelf,first:count,count:1})
      if(count===capacity)grow(count+1)
      const f=count*FLOATS,s=count*SHORTS+10
      if(part){
        floats[f]=e;floats[f+1]=f0;floats[f+2]=g;floats[f+3]=h0
        shorts[s]=spot.x+a;shorts[s+1]=spot.y+b;shorts[s+2]=c;shorts[s+3]=d
      }else{
        floats[f]=a;floats[f+1]=b;floats[f+2]=c;floats[f+3]=d
        shorts[s]=spot.x;shorts[s+1]=spot.y;shorts[s+2]=spot.w;shorts[s+3]=spot.h
      }
      floats[f+4]=batch.globalAlpha
      shorts[s+4]=light?spot.slot+LIGHT:spot.slot
      count++
    },
    // Draw everything collected and lay it over `c`. `region` serves a small
    // light map, [width, height] in pixels and the field units of one pixel.
    flush(c,{region=null,op:over=null,alpha=1}={}){
      const list=runs,total=count
      runs=[];count=0;saved=[];batch.globalAlpha=1;batch.globalCompositeOperation='source-over'
      if(!total)return
      const target=c.canvas,m=c.getTransform()
      const [w,h]=region??[target.width,target.height]
      // As large as the field, or as a light map that needs more than that. A
      // new size clears the canvas and costs time, so change it rarely.
      if(shape[0]!==target.width||shape[1]!==target.height){shape=[target.width,target.height];[canvas.width,canvas.height]=shape}
      if(canvas.width<w)canvas.width=w
      if(canvas.height<h)canvas.height=h
      const slot=ring[turn=(turn+1)%RING]
      gl.bindVertexArray(slot.array);gl.bindBuffer(gl.ARRAY_BUFFER,slot.buffer)
      gl.bufferSubData(gl.ARRAY_BUFFER,0,floats,0,total*FLOATS)
      gl.viewport(0,canvas.height-h,w,h)
      gl.uniform2f(size,w,h)
      if(region)gl.uniform4f(view,1/region[2],1/region[2],0,0)
      else gl.uniform4f(view,m.a,m.d,m.e,m.f)
      // Pictures that cover each other and light that adds up share one layer.
      // Light that screens or keeps the brightest value gathers on a layer of
      // its own, which then meets the field in the same way.
      for(let i=0;i<list.length;){
        const layer=list[i].op,dark=layer==='screen'||layer==='lighten'
        gl.clearColor(0,0,0,dark?1:0);gl.clear(gl.COLOR_BUFFER_BIT)
        gl.blendEquation(layer==='lighten'?gl.MAX:gl.FUNC_ADD)
        if(layer==='screen')gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_COLOR,gl.ZERO,gl.ONE)
        else gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
        for(;i<list.length&&list[i].op===layer;i++){
          const {shelf,first,count:many}=list[i]
          for(let j=0;j<PAGES;j++){gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,(pages[shelf*PAGES+j]??pages[shelf*PAGES]).texture)}
          aim(first)
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,many)
          batch.calls++
        }
        c.save()
        c.globalAlpha=alpha
        c.globalCompositeOperation=over??layer
        if(region)c.drawImage(canvas,0,0,w,h,0,0,w*region[2],h*region[2])
        else{c.setTransform(1,0,0,1,0,0);c.drawImage(canvas,0,0,w,h,0,0,w,h)}
        c.restore()
      }
    }
  }
  grow(1024)
  // The event comes late. By then the next frame may have opened a new one.
  canvas.addEventListener('webglcontextlost',()=>{if(shared===batch)shared=undefined})
  return batch
}

// One batch lives as long as the page. A browser may take the context away in
// the background, the next frame opens a new one, even before the event has
// arrived. Null stays, this browser has no WebGL 2.
let shared
export function swarmBatch(){
  if(shared?.lost())shared=undefined
  return shared===undefined?shared=open():shared
}

// Pictures are drawn once and copied ever after. When the graphics process of
// the browser dies, their canvases go blank together with the card. Every module
// keeps its pictures on a shelf, and one call clears all shelves, so that the
// next frame draws them anew.
const shelves=[]
export function shelf(){
  const pictures={}
  shelves.push(pictures)
  return pictures
}
export function forgetPictures(){
  for(const pictures of shelves)for(const name in pictures)delete pictures[name]
  shared=undefined
}
