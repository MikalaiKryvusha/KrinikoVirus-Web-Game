// The camera of the 3.0.1 trailers, plan 27. It runs in a page of the game's own
// server, so every battle is a real match drawn by the game itself, one tick a
// frame. render.mjs asks for one frame after the other and gets it in Russian
// and in English.
import {createMatch,step,randomSource,palette,score} from './match.js'
import {prepareTexture,art,backdrop} from './paint.js'
import {paintBlasts,blastShake} from './blast.js'
import {drawBoost,boostArt} from './boostart.js'
import {strings} from './text.js'
import {FPS,SIZE,FIELD,SONG,HITS,BOOSTS,litAt,roster,shots,shot} from './cut.mjs'

const [W,H]=SIZE,X=W/2,Y=933,TAU=2*Math.PI
const white='#f4fbff',mint='#65ffe1',gold='#ffd276',red='#ff547e',blue='#78bfff'
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
// Titles come from the game. These lines the owner approved for the last cut.
const copy={
  ru:{version:'ВЕРСИЯ',genre:'СТРАТЕГИЯ В РЕАЛЬНОМ ВРЕМЕНИ',slogan:'Возглавь войну вирусов',
    // The owner wrote these on 30 December 2026, 02:18 to 02:24.
    bomb:['Захватывающие','визуальные эффекты'],push:['Используй бусты,','чтобы переломить','ход битвы'],mind:['Испытай свои силы','против продвинутого ИИ'],
    legends:['Легендарные режимы','«Захват флага»','и «Доминирование»'],hunt:['Беспощадные битвы','в режиме «Охота»'],modes:['Классические режимы','на любой вкус'],boosts:['9 бустов, меняющих','правила игры'],
    tracks:['11 БОМБИЧЕСКИХ','ТРЕКОВ'],playing:'СЕЙЧАС ИГРАЕТ',online:['Бой в интернете','2–4 игрока'],devices:['Телефон, планшет','или компьютер'],
    fields:'6 фонов',repo:'РЕПОЗИТОРИЙ НА GITHUB',play:'Играй в браузере'},
  en:{version:'VERSION',genre:'REAL-TIME STRATEGY',slogan:'Lead the Virus War',
    bomb:['Spectacular','visual effects'],push:['Use boosts to turn','the tide of battle'],mind:['Test your skills','against advanced AI'],
    legends:['Legendary modes','Capture the Flag','and Domination'],hunt:['Merciless battles','in Hunt mode'],modes:['Classic modes','for every playstyle'],boosts:['9 game-changing','boosts'],
    tracks:['11 KILLER','TRACKS'],playing:'NOW PLAYING',online:['Online battles','2–4 players'],devices:['Phone, tablet','or computer'],
    fields:'6 starfields',repo:'GITHUB REPOSITORY',play:'Play in your browser'}
}

export async function studio({moments,modules,version,repo}){
  // Menu art and stars, never the matches, which own their random streams.
  const rnd=randomSource(33)
  Math.random=randomSource(867)
  function canvas(w,h,options={}){
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    el.style.cssText='position:fixed;left:-6000px;top:0;width:'+w+'px;height:'+h+'px'
    document.body.append(el)
    return el.getContext('2d',{alpha:false,...options})
  }
  const c=canvas(W,H),g=canvas(W,H,{willReadFrequently:true}),small=canvas(...FIELD)
  const clear=document.createElement('canvas')
  clear.width=clear.height=2
  prepareTexture()
  const page=new DOMParser().parseFromString(await (await fetch('/')).text(),'text/html')
  const fields=await Promise.all([...page.querySelectorAll('#battleArt img')].map(async el=>{
    const img=new Image()
    img.src=el.getAttribute('src')
    if(el.dataset.brightness)img.dataset.brightness=el.dataset.brightness
    await img.decode()
    return img
  }))
  // Each battle keeps a painter of its own. Flags remember their side and wave.
  let painters=0
  const painter=async()=>{
    const own=await import('./paint.js?film='+painters++)
    own.prepareTexture()
    return own.paint
  }

  /* Drawing kit */
  const rgba=(hex,a)=>hex+Math.round(255*clamp(a)).toString(16).padStart(2,'0')
  function fog(x,y,r,color,alpha){
    const f=c.createRadialGradient(x,y,0,x,y,r)
    f.addColorStop(0,rgba(color,alpha));f.addColorStop(.5,rgba(color,alpha*.32));f.addColorStop(1,rgba(color,0))
    c.fillStyle=f;c.fillRect(x-r,y-r,2*r,2*r)
  }
  const disk=(k,x,y,r,color)=>{k.fillStyle=color;k.beginPath();k.arc(x,y,r,0,TAU);k.fill()}
  function line(k,x1,y1,x2,y2,color,w=1){k.strokeStyle=color;k.lineWidth=w;k.beginPath();k.moveTo(x1,y1);k.lineTo(x2,y2);k.stroke()}
  function ring(k,x,y,r,color,w=2,a=0,b=TAU){k.strokeStyle=color;k.lineWidth=w;k.beginPath();k.arc(x,y,r,a,b);k.stroke()}
  function round(k,x,y,w,h,r,fill,edge,width=1){
    k.beginPath();k.roundRect(x,y,w,h,r)
    if(fill){k.fillStyle=fill;k.fill()}
    if(edge){k.strokeStyle=edge;k.lineWidth=width;k.stroke()}
  }
  // Long Russian words shrink to the safe width instead of being squeezed.
  function text(s,y,size,{color=white,width=918,spacing=-.02,weight=900,x=X,align='center',family='Segoe UI',alpha=1}={}){
    g.save()
    const font=n=>weight+' '+n+'px "'+family+'",Arial,sans-serif'
    g.font=font(size);g.letterSpacing=spacing*size+'px'
    const fit=size*Math.min(1,width/g.measureText(s).width)
    g.font=font(fit);g.letterSpacing=spacing*fit+'px'
    g.textBaseline='middle';g.textAlign=align;g.globalAlpha=alpha
    g.fillStyle=color;g.shadowColor='#010519d8';g.shadowBlur=18;g.shadowOffsetY=3
    g.fillText(s,x,y)
    g.restore()
  }
  function logo(y,size){
    g.save()
    g.font='900 '+size+'px "Segoe UI",sans-serif';g.letterSpacing=-.035*size+'px'
    const first=g.measureText('Krinik-').width,left=X-(first+g.measureText('O-Virus').width)/2
    g.textAlign='left';g.textBaseline='middle';g.shadowBlur=23;g.shadowColor='#061024'
    g.fillStyle=white;g.fillText('Krinik-',left,y)
    g.fillStyle=mint;g.fillText('O-Virus',left+first,y)
    g.restore()
  }
  const stars=Array.from({length:420},()=>[rnd()*W,rnd()*H,.15+rnd()**3*1.95,rnd(),rnd()])
  function space(i,t,zoom=1){
    const h=H*zoom,w=h*1.6
    c.fillStyle='#020912';c.fillRect(0,0,W,H)
    c.save();c.globalAlpha=.73;c.drawImage(fields[i],(W-w)/2+Math.sin(t*.23)*w*.14,(H-h)/2,w,h);c.restore()
    for(const [x,y,r,p,u] of stars){
      c.globalAlpha=.15+.235*(1+Math.sin(t*(.4+p)+u*6))
      disk(c,(x+t*(r+1)*1.5)%W,H-(y+t*(r+1)*3)%H,r,u<.6?'#88cfff':'#c3fbff')
    }
    c.globalAlpha=1
  }
  // Darken the title and the caption, leave the battle alone. A blast gets a
  // lighter veil, for its light belongs to the whole picture.
  const veils={}
  function veil(kind='battle'){
    veils[kind]??=(()=>{
      const v=c.createLinearGradient(0,0,0,H),stops=kind==='blast'
        ?[[0,.9],[.13,.74],[.25,.2],[.33,0],[.8,0],[.92,.5],[1,.8]]
        :[[0,.96],[.14,.86],[.25,.5],[.36,0],[.64,0],[.73,.62],[.84,.9],[1,1]]
      for(const [at,a] of stops)v.addColorStop(at,rgba('#020817',a))
      return v
    })()
    c.fillStyle=veils[kind];c.fillRect(0,0,W,H)
  }
  function organism(i,x,y,d,a=1,turn=0){
    c.save();c.translate(x,y);c.rotate(turn);c.globalAlpha=a
    c.drawImage(art[i],-d/2,-d/2,d,d)
    c.restore()
  }

  /* Battles */
  // A match stands exactly at `tick` on frame `at`. Before the shot it is played
  // up to its first frame, within the shot one step belongs to one frame.
  async function battle({mode,players,seed,tick,at,from}){
    const m=createMatch(...FIELD,seed,mode,true,3,3,roster(players),true),first=tick-(at-from)
    while(m.ticks<first&&m.winner===null)step(m)
    if(m.ticks!==first)throw Error(mode+' '+seed+' ends before the shot')
    const image=fields[Math.floor(randomSource(Math.imul(seed,0x45d9f3b))()*fields.length)]
    return {m,paint:await painter(),bg:backdrop(W,H,false,image),frame:from,at,tick}
  }
  function advance(b,frame){
    while(b.frame<frame){step(b.m);b.frame++}
    if(b.m.ticks!==b.tick+frame-b.at||b.m.winner!==null)throw Error('The clock of the match drifts at frame '+frame)
  }
  // The game's own picture through a tall window, with the jolt of the bomb.
  function film(b,cx,cy,scale,{x=X,y=Y,bg=true,blast=false}={}){
    const {m}=b,jolt=blast&&blastShake(m)
    c.save()
    if(jolt){
      // A narrow window needs a stronger zoom to hide the edge of the picture.
      const zoom=1+2.3*(jolt.zoom-1)/2.2*Math.min(m.w,m.h)*scale/W
      c.translate(W/2+jolt.x*scale,H/2+jolt.y*scale);c.scale(zoom,zoom);c.translate(-W/2,-H/2)
    }
    if(bg){
      // The distant star field tracks only a fraction of the foreground move.
      const z=1.08+scale*.018
      c.drawImage(b.bg,X*(1-z)+(FIELD[0]/2-cx)*.095,H*(1-z)/2+(FIELD[1]/2-cy)*.09,W*z,H*z)
    }
    c.translate(x,y);c.scale(scale,scale);c.translate(-cx,-cy)
    b.paint(c,m,clear)
    if(blast)paintBlasts(c,m)
    c.restore()
  }

  /* Scenes. `t` runs in seconds of the film, `p` from 0 to 1 within the shot. */
  function scope(x,y,r,t,color){
    ring(c,x,y,r,color+'45',1.8)
    for(let i=0;i<4;i++){
      const a=i*TAU/4+t*.16
      ring(c,x,y,r,color+'bc',4,a,a+.26);ring(c,x,y,r+36,color+'55',2,-a,-a+.64)
    }
    for(let i=0;i<120;i++){
      const a=i*TAU/120-t*.06,d=r+13,e=d+(i%5?5:13)
      line(c,x+d*Math.cos(a),y+d*Math.sin(a),x+e*Math.cos(a),y+e*Math.sin(a),color+'68',i%5?1.6:3)
    }
  }
  function sky(t,p,opening){
    const rush=opening?smooth((p-.78)/.22):0
    space(0,t,1.03+p*.16)
    fog(56,1100,700,'#00cca8',.23);fog(W,525,670,'#fa306d',.22)
    for(let j=0;j<20;j++){
      const k=stars[j],right=j%2
      organism(right,right?W-k[4]*282:k[4]*282,k[1]+35*Math.sin(j+t*.7),95+322*k[3],.19+k[3]*.28,t*.11+j)
    }
    if(opening){
      scope(X,826,338+p*60+rush*168,t,mint)
      organism(0,X,826,890+p*200+rush*1300,1,-.3+p*.42+rush*.3)
      organism(1,948-70*p,480-163*p,680,.96,-.3*t);organism(0,66-77*p,1150-50*p,467,.78,.17*t)
      fog(564,1400,700,'#020818',.97)
    }else{
      organism(0,28,1014+26*Math.sin(t),757,1,t*.11);organism(1,1056,961+24*Math.sin(t),780,1,-t*.14)
      organism(1,213,1670,520,.61,-.18*t);organism(0,963,1714,464,.52,t*.12)
      veil()
    }
  }
  // Lines to the flags that the Grandmaster really planted.
  function orders(b,cx,cy,scale,t){
    const own=b.m.units.filter(u=>u.team===0)
    if(!own.length)return
    const x=own.reduce((v,u)=>v+u.x,0)/own.length,y=own.reduce((v,u)=>v+u.y,0)/own.length
    c.save();c.translate(X,Y);c.scale(scale,scale);c.translate(-cx,-cy)
    for(const f of b.m.players[0].flags){
      if(Math.hypot(f.x-x,f.y-y)>40){c.setLineDash([6,6]);c.lineDashOffset=-t*30;line(c,x,y,f.x,f.y,mint+'b0',1.8);c.setLineDash([])}
      ring(c,f.x,f.y,30+2.5*Math.sin(t*4),mint+'a0',1.3)
    }
    c.restore()
  }
  const tile={w:468,h:292,gap:20,left:62,top:352}
  const cell=i=>({x:tile.left+i%2*(tile.w+tile.gap),y:tile.top+Math.floor(i/2)*(tile.h+tile.gap)})
  // The camera follows the middle of a colony without haste.
  function follow(b,owner,ease=.06){
    const own=b.m.units.filter(u=>u.team===owner)
    if(!own.length)throw Error('The colony has died in its window')
    const at=['x','y'].map(k=>own.map(u=>u[k]).sort((a,b)=>a-b)[own.length>>1])
    b.eye??=at.slice()
    b.eye=b.eye.map((v,i)=>v+(at[i]-v)*ease)
    return b.eye
  }
  function device(kind,cx,cy,w,turn){
    const h=w*FIELD[1]/FIELD[0],x=-w/2,y=-h/2,rim=[12,30,18][kind]
    c.save();c.translate(cx,cy);c.rotate(turn)
    round(c,x-rim,y-rim,w+2*rim,h+2*rim,rim*1.85,'#020915','#91b3c9',3)
    round(c,x-4,y-4,w+8,h+8,rim,'#091c30','#364758',2)
    c.save();c.beginPath();c.roundRect(x,y,w,h,rim-.5);c.clip();c.drawImage(small.canvas,x,y,w,h);c.restore()
    if(kind===0){round(c,x-55,-y+18,w+110,22,12,'#91a7bb','#d8faee');round(c,-57,-y+18,114,10,4,'#596878')}
    else if(kind===1)round(c,x-20,-41,8,82,6,'#223749')
    c.restore()
  }
  function record(t,levels){
    space(3,t)
    c.save();c.translate(X,Y+21);c.scale(.875,.875);c.translate(-X,-Y)
    const r=338
    fog(X,Y,590,'#4085cb',.33)
    disk(c,X,Y,r,'#020810');ring(c,X,Y,r,'#739ab4',3)
    for(let i=128;i<r;i+=5)ring(c,X,Y,i,'#7ec1ef29',1.25)
    for(let i=0;i<100;i++){
      const a=TAU*i/100-TAU/4,l=12+(levels[i%32]||0)*(46+37*(1+Math.sin(a*6+t*3)))
      line(c,X+355*Math.cos(a),Y+355*Math.sin(a),X+(355+l)*Math.cos(a),Y+(355+l)*Math.sin(a),i<50?mint:red,9)
    }
    for(let j=0;j<2;j++)for(let i=0;i<110;i++){
      const a=t*1.27+j*Math.PI+i*.005
      line(c,X+131*Math.cos(a),Y+131*Math.sin(a),X+r*Math.cos(a),Y+r*Math.sin(a),'rgba(150,207,255,'+.075*Math.sin(i/110*Math.PI)+')',3)
    }
    disk(c,X,Y,127,'#103049');ring(c,X,Y,124,mint,2)
    organism(0,X,Y,321,1,t*.61);disk(c,X,Y,13,'#0b1425')
    c.restore()
  }
  function qr(y){
    const size=8,side=modules.length*size,left=X-side/2,top=y-side/2
    round(g,left-36,top-36,side+72,side+72,23,'#ffffff')
    g.fillStyle='#021322'
    modules.forEach((row,j)=>row.forEach((on,i)=>{if(on)g.fillRect(left+i*size,top+j*size,size,size)}))
  }
  const title=(s,alpha=1,y=330)=>text(s,y,104,{alpha,spacing:-.03})
  // A sentence on several lines of one size, centred where a title stands.
  function pitch(lines,{y=322,lit}={}){
    g.save();g.font='900 100px "Segoe UI",Arial,sans-serif';g.letterSpacing='-2px'
    const size=Math.min(92,9.4e4/Math.max(...lines.map(l=>g.measureText(l).width)))
    g.restore()
    lines.forEach((l,i)=>text(l,y+(i-(lines.length-1)/2)*1.14*size,size,{width:2000,color:i===lit?gold:white}))
  }

  // Each scene prepares its battles once and returns how to draw a frame. The
  // second function writes the words over a copy of the picture.
  const pick=kind=>moments[kind]
  const scenes={
    async intro(){
      return [(t,p)=>sky(t,p,true),({w})=>{
        text(w.version+'  '+version,262,46,{color:mint,spacing:.1,weight:800})
        logo(1296,134)
        text(w.genre,1420,33,{color:mint,width:865,spacing:.16,weight:750})
        text(w.slogan,1530,68,{width:900,weight:850})
      }]
    },
    async blast(kind,s){
      const q=pick(kind),b=await battle({mode:'last',players:4,seed:q.seed,tick:q.tick,at:HITS[kind],from:s.from})
      // The Push needs room, for its victims fly across the field.
      const bomb=kind==='bomb'
      return [(t,p,frame)=>{
        advance(b,frame)
        const now=b.m.boosts.blasts.at(-1)
        if(frame===HITS[kind]&&(now?.from!==q.tick||now.kind!==(kind==='bomb'?'biobomb':'wave')))throw Error('No '+kind+' on its frame')
        // Move into the pickup. Pull back with the front, then settle on the
        // survivors. The camera moves independently of the simulation clock.
        const dt=(frame-HITS[kind])/FPS
        const approach=1-smooth(1+dt/1.26),recoil=smooth(dt/.56),drift=smooth((dt-.56)/2.25)
        const scale=bomb?3.14-.99*approach-1.10*recoil+.34*drift:2.55-.73*approach-1.05*recoil+.24*drift
        const cx=q.x+(bomb?-97:104)*approach+(bomb?60:-74)*drift
        const cy=q.y-46*approach+(FIELD[1]/2-q.y)*recoil
        film(b,cx,cy,scale,{blast:true});veil('blast')
      },({w})=>pitch(w[kind])]
    },
    bomb:s=>scenes.blast('bomb',s),
    push:s=>scenes.blast('push',s),
    async ctf(s){
      const q=pick('ctf'),b=await battle({mode:'ctf',players:2,seed:q.seed,tick:q.tick,at:HITS.ctf,from:s.from}),scale=q.scale??3.1
      const eye=['x','y'].map(k=>b.m.objective.flag[k])
      return [(t,p,frame)=>{
        advance(b,frame)
        const flag=b.m.objective.flag
        if(frame===HITS.ctf&&flag.team!==q.team)throw Error('Nobody takes the flag')
        const dt=(frame-HITS.ctf)/FPS
        eye[0]+=(flag.x-eye[0])*.055;eye[1]+=(flag.y-eye[1])*.055
        const close=smooth(1+dt/1.65),wide=smooth((dt-.24)/2.8)
        film(b,eye[0]-72*(1-close)+34*wide,eye[1]+40*(1-close),scale*(.78+.48*close-.41*wide));veil()
      },({names,w})=>{
        pitch(w.legends,{lit:1})
        text(names.points,1392,46,{color:palette[q.team-1],weight:800})
        text(String(b.m.objective.scores[q.team]),1500,116,{color:white})
      }]
    },
    async hunt(s){
      const q=pick('hunt'),b=await battle({mode:'hunt',players:2,seed:q.seed,tick:q.tick,at:HITS.hunt,from:s.from}),scale=q.scale??3.2
      let x=q.x,y=q.y
      return [(t,p,frame)=>{
        advance(b,frame)
        const queen=b.m.hunt.queen?.team,want=frame<HITS.hunt?q.from:q.to
        if(queen!==want)throw Error('The Queen belongs to '+queen+' at frame '+frame)
        const dt=(frame-HITS.hunt)/FPS,next=b.m.hunt.queen
        x+=(next.x-x)*.075;y+=(next.y-y)*.075
        const close=smooth(1+dt/2),wide=smooth(dt/.7),follow=smooth((dt-.7)/2.6)
        film(b,x+70*(1-close),y,scale*(.84+.52*close-.55*wide+.37*follow));veil()
      },({names,w})=>{
        pitch(w.hunt)
        const team=b.m.hunt.queen.team
        text(names.hunter,1392,46,{color:gold,weight:800})
        text(names.team+' '+(team+1),1496,80,{color:palette[team]})
      }]
    },
    // Four ordinary modes in one picture, all alive at normal speed.
    async modes(s){
      const views=await Promise.all(pick('modes').map(async v=>({...v,b:await battle({...v,at:s.from,from:s.from})})))
      const box=i=>({x:62+i%2*488,y:436+Math.floor(i/2)*560,w:468,h:536})
      return [(t,p,frame)=>{
        c.fillStyle='#04101c';c.fillRect(0,0,W,H)
        views.forEach(({b,x,y,scale,mode},i)=>{
          advance(b,frame)
          const q=box(i)
          c.save();c.beginPath();c.roundRect(q.x,q.y,q.w,q.h,30);c.clip()
          c.drawImage(b.bg,q.x-306,q.y-420,W,H)
          film(b,x+(i%2?1:-1)*18*(smooth(p)-.5),y,scale*(.96+.12*smooth(p)),{x:q.x+q.w/2,y:q.y+(q.h-104)/2,bg:false})
          c.fillStyle='#030e1bf0';c.fillRect(q.x,q.y+q.h-104,q.w,104)
          c.restore()
          round(c,q.x,q.y,q.w,q.h,30,null,'#9bc6e64d',2)
        })
      },({names,w})=>{
        pitch(w.modes)
        views.forEach(({mode,b},i)=>{
          const q=box(i)
          text(names[mode==='growth'?'growthMode':mode],q.y+q.h-53,46,{x:q.x+q.w/2,width:420,weight:850})
          if(mode==='time'){
            round(g,q.x+q.w/2-104,q.y+16,208,58,16,'#030e1bd9')
            text(b.m.players.map(p=>Math.round(score(p))).slice(0,2).join('   :   '),q.y+45,34,{x:q.x+q.w/2,color:gold,width:190})
          }
        })
      }]
    },
    // One battle for two titles, the cut between them is only a caption.
    async zone(s){
      const q=pick('zone'),b=duel??=await battle({mode:'domination',players:4,seed:q.seed,tick:q.tick,at:HITS.zone,from:shot('zone').from}),scale=q.scale??1.98
      const thinking=s.name==='mind',cx=q.x??FIELD[0]/2,cy=q.y??FIELD[1]/2
      return [(t,p,frame)=>{
        advance(b,frame)
        if(frame===HITS.zone&&b.m.objective.points[q.point].team!==q.team)throw Error('The zone stays as it was')
        // The first point fills the shot as its ring closes. Keep the same
        // camera across the caption change and pull out to reveal both orders.
        const point=b.m.objective.points[q.point],dt=(frame-HITS.zone)/FPS
        const close=smooth(1+dt/3.85)*(1-smooth((dt-.15)/1.9))
        const x=cx+(point.x-cx)*close,y=cy+(point.y-cy)*close
        const k=scale*(1+.72*close+(thinking ? .18*smooth(p) : 0))
        film(b,x,y,k)
        if(thinking)orders(b,x,y,k,t)
        veil()
      },({names,w,p})=>{
        if(!thinking){
          pitch(w.legends,{lit:2})
          text(names.points,1392,46,{color:palette[q.team-1],weight:800})
          text(String(b.m.objective.scores[q.team]),1500,116)
          return
        }
        pitch(w.mind)
        for(let i=0;i<7;i++)round(g,123+i*121,1372,106,11,5,i<=Math.floor(p*9)?mint:'#567187')
        text(names.levels[0],1446,42,{x:123,width:330,align:'left',weight:700})
        text(names.levels[6],1446,42,{x:955,width:430,align:'right',weight:700,color:mint})
      }]
    },
    mind:s=>scenes.zone(s),
    async boosts(s){
      const views=await Promise.all(BOOSTS.map(async(kind,i)=>{const q=pick(kind);return {kind,q,b:await battle({mode:'last',players:4,seed:q.seed,tick:q.tick,at:litAt(i),from:litAt(i)})}}))
      const names7=[...BOOSTS,'pair']
      return [(t,p,frame)=>{
        space(2,t)
        c.fillStyle='#020817b8';c.fillRect(0,0,W,H)
        names7.forEach((kind,i)=>{
          const q=cell(i),lit=kind==='pair'?s.from:litAt(i)
          if(frame<lit){round(c,q.x,q.y,tile.w,tile.h,26,'#061522b0','#9bc6e62e',2);return}
          c.save();c.beginPath();c.roundRect(q.x,q.y,tile.w,tile.h,26);c.clip()
          if(kind==='pair'){
            c.fillStyle='#071a2a';c.fillRect(q.x,q.y,tile.w,tile.h)
            drawBoost(c,'biobomb',q.x+134,q.y+118,150,t,true);drawBoost(c,'wave',q.x+tile.w-134,q.y+118,150,t,true)
          }else{
            const {b,q:at}=views[i]
            advance(b,frame)
            if(frame===lit&&b.m.boosts.effects[at.owner][kind]?.start!==at.tick)throw Error('No '+kind+' in its window')
            c.drawImage(b.bg,q.x-306,q.y-620,W,H)
            film(b,...follow(b,at.owner),at.scale??4.1,{x:q.x+tile.w/2,y:q.y+tile.h/2-14,bg:false})
            const shade=c.createLinearGradient(0,q.y+tile.h-110,0,q.y+tile.h)
            shade.addColorStop(0,'#02081700');shade.addColorStop(1,'#020817e8')
            c.fillStyle=shade;c.fillRect(q.x,q.y+tile.h-110,tile.w,110)
            drawBoost(c,kind,q.x+44,q.y+tile.h-42,62,t,true)
          }
          // The window opens with a soft light.
          const flash=Math.exp(-(frame-lit)/FPS/.16)
          if(flash>.02){c.fillStyle='rgba(220,255,250,'+.5*flash+')';c.fillRect(q.x,q.y,tile.w,tile.h)}
          c.restore()
          round(c,q.x,q.y,tile.w,tile.h,26,null,rgba(kind==='pair'?gold:mint,.32+.6*flash),2.5)
        })
      },({names,w,frame})=>{
        pitch(w.boosts,{y:226})
        names7.forEach((kind,i)=>{
          const q=cell(i)
          if(kind==='pair'){
            text(names.biobomb,q.y+tile.h-42,38,{x:q.x+134,width:206,weight:800});text(names.wave,q.y+tile.h-42,38,{x:q.x+tile.w-134,width:206,weight:800})
          }else if(frame>=litAt(i))text(names[kind],q.y+tile.h-42,42,{x:q.x+88,width:tile.w-110,align:'left',weight:800})
        })
      }]
    },
    async music(){
      return [(t,p,frame,levels)=>{
        c.save();c.translate(X,Y)
        const z=1+.22*(1-smooth(p*3))+.11*smooth((p-.52)/.48)
        c.scale(z,z);c.translate(-X,-Y);record(t,levels);c.restore();veil()
      },({w})=>{
        text(w.tracks[0],330,103,{width:900});text(w.tracks[1],440,111,{color:mint})
        text(w.playing,1454,28,{color:mint,spacing:.13,weight:700})
        text('Pathogen Protocol',1546,74,{width:870})
      }]
    },
    // One battle for both captions about playing together and on any device.
    async online(s){
      const q=pick('online'),b=remote??=await battle({mode:q.mode,players:4,seed:q.seed,tick:q.tick,at:shot('online').from,from:shot('online').from})
      const together=s.name==='online'
      return [(t,p,frame)=>{
        advance(b,frame)
        space(together?1:3,t)
        small.drawImage(b.bg,0,0,W,W*FIELD[1]/FIELD[0]*1.2,0,0,...FIELD)
        b.paint(small,b.m,clear)
        if(together){
          const d=15*(1-smooth(p*4))
          device(1,526,669-d,600,-.044+.022*p);device(1,550,1180+d,600,.044-.022*p)
          for(let j=-1;j<2;j++){const x=X+j*20;line(c,x,892,x,956,mint+'56',3);disk(c,x,892+(t*2.2+j*.24+1)%1*64,6,mint)}
        }else{
          const k=smooth(p*3.4)
          device(0,540,792,850,.012*(p-.5))
          device(2,672+395*(1-k),1164,550,.084-.06*smooth(p));device(1,314-500*(1-smooth((p-.08)*4)),1290,408,-.14+.09*smooth(p))
        }
        veil()
      },({w})=>{
        const [first,second]=together?w.online:w.devices
        title(first,1,together?330:290)
        if(together)text(second,1530,62,{weight:800})
        else title(second,1,404)
      }]
    },
    devices:s=>scenes.online(s),
    async fields(s){
      const q=pick('fields'),b=await battle({mode:q.mode,players:q.players,seed:q.seed,tick:q.tick,at:s.from,from:s.from})
      return [(t,p,frame)=>{
        advance(b,frame)
        c.fillStyle='#020912';c.fillRect(0,0,W,H)
        fields.forEach((img,j)=>{
          c.save();c.translate(X,Y);c.rotate(-.27)
          const x=(j-3)*232
          c.beginPath();c.rect(x,-1180,230,2360);c.clip()
          c.globalAlpha=.95*smooth((p-.03*j)*9)
          c.drawImage(img,x+115-2000,-1250+30*Math.sin(t+j),4000,2500)
          c.restore()
        })
        film(b,q.x+84*(.5-smooth(p)),q.y,(q.scale??2.3)*(.87+.43*smooth(p)),{bg:false});veil()
      },({w})=>title(w.fields)]
    },
    async end(){
      return [(t,p)=>sky(t,p,false),({w})=>{
        text(w.version+'  '+version,262,46,{color:mint,spacing:.1,weight:800})
        logo(470,134)
        text(w.slogan,640,70,{color:mint,width:870})
        qr(980)
        text(w.repo,1256,30,{color:mint,spacing:.13,weight:750})
        const link=repo.replace('https://',''),split=link.lastIndexOf('/')+1
        text(link.slice(0,split),1334,50,{width:810,weight:700,spacing:0,family:'Consolas'});text(link.slice(split),1392,50,{width:810,weight:700,spacing:0,family:'Consolas'})
        text(w.play,1516,60,{weight:800})
      }]
    }
  }
  let duel,remote,open,now=0
  Object.defineProperty(performance,'now',{configurable:true,value:()=>now})
  const accents={bomb:'#ffae4d',push:'#9fe9ff',ctf:gold,hunt:red,modes:mint,zone:blue,boosts:mint,music:blue,online:mint,devices:mint,fields:blue,end:mint}
  // Draw a frame of a shot. Frames of one shot are asked for in order.
  return async(name,frame,levels,wanted=true)=>{
    const s=shots.find(s=>s.name===name),t=frame/FPS,p=(frame-s.from)/(s.to-s.from)
    now=t*1000
    if(open?.name!==name)open={name,scene:await scenes[name](s)}
    const [draw,words]=open.scene
    draw(t,p,frame,levels)
    if(!wanted)return null
    // A soft light carries the eye over the cut, except into a running battle.
    const glow=1-smooth((frame-s.from)/14)
    if(accents[name]&&glow>0)fog(X,Y,980,accents[name],.34*glow)
    return ['ru','en'].map(lang=>{
      g.setTransform(1,0,0,1,0,0);g.globalAlpha=1
      g.drawImage(c.canvas,0,0)
      words({names:strings[lang],w:copy[lang],t,p,frame})
      return g.canvas.toDataURL('image/jpeg',.97).split(',')[1]
    })
  }
}
