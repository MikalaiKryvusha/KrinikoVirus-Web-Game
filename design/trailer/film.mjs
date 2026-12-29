// Vertical camera over the 2.1 match engine. Render each frame once, then
// draw two text passes so the English and Russian cuts share the action.
// [TESTED: 2026-12-29 · both encodes in testcases/reports/2026-12-29_210.md]
export async function studio({modules,version,repo}){
  const {createMatch,step,randomSource,palette}=await import('/match.js')
  const {prepareTexture,art,paint}=await import('/paint.js')
  const {drawBoost,boostArt}=await import('/boostart.js')
  const {strings}=await import('/text.js')
  const W=1080,H=1920,X=540,Y=942,TAU=2*Math.PI
  const white='#f4fbff',mint='#65ffe1',gold='#ffd276',red='#ff547e',blue='#78bfff',lilac='#d2a2ff'
  const rnd=randomSource(33)
  Math.random=randomSource(867)
  function canvas(w=W,h=H){
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    c.style.cssText='position:fixed;left:-6000px;top:0;width:'+w+'px;height:'+h+'px'
    document.body.append(c)
    return c.getContext('2d',{alpha:false,willReadFrequently:true})
  }
  const c=canvas(),g=canvas(),small=canvas(1264,790)
  const clear=document.createElement('canvas')
  clear.width=clear.height=2
  const backgrounds=await Promise.all(['dust','e','f','i','161','200'].map(async name=>{
    const img=new Image()
    img.src='field-'+name+'.webp'
    await img.decode()
    return img
  }))
  prepareTexture()
  const fade=x=>Math.max(0,Math.min(1,x)),smooth=x=>fade(x)**2*(3-2*fade(x))
  const mix=(a,b,k)=>a+(b-a)*k
  const fog=(ctx,x,y,r,color)=>{
    const f=ctx.createRadialGradient(x,y,0,x,y,r)
    f.addColorStop(0,color);f.addColorStop(1,color.slice(0,7)+'00')
    ctx.fillStyle=f;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  const disk=(ctx,x,y,r,color)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
  }
  function line(ctx,x1,y1,x2,y2,stroke,w=1){
    ctx.strokeStyle=stroke;ctx.lineWidth=w
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
  }
  function ring(ctx,x,y,r,color,width=2,start=0,end=TAU){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.stroke()
  }
  function round(ctx,x,y,w,h,r,fill,edge,width=1){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r)
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
  }
  // Rasterising a glyph from the same font on each pass avoids stretching
  // longer Russian titles. All copy remains inside the social safe area.
  function text(s,y,size,color=white,width=918,tracking=-2,weight=900,x=X,align='center',family='Segoe UI'){
    g.save()
    g.font=weight+' '+size+'px "'+family+'",Arial,sans-serif'
    g.letterSpacing=tracking+'px'
    const ratio=Math.min(1,width/g.measureText(s).width)
    g.font=weight+' '+size*ratio+'px "'+family+'",Arial,sans-serif'
    g.letterSpacing=tracking*ratio+'px'
    g.textBaseline='middle';g.textAlign=align;g.fillStyle=color
    g.shadowColor='#010519cc';g.shadowBlur=14;g.shadowOffsetY=4
    g.fillText(s,x,y)
    g.restore()
  }
  function logo(y,size){
    const a='Krinik-',b='O-Virus'
    g.save()
    g.font='900 '+size+'px "Segoe UI",sans-serif';g.letterSpacing=(-.035*size)+'px'
    const wa=g.measureText(a).width,wb=g.measureText(b).width
    const left=X-(wa+wb)/2
    g.textAlign='left';g.textBaseline='middle';g.shadowBlur=23;g.shadowColor='#061024'
    g.fillStyle=white;g.fillText(a,left,y)
    g.fillStyle=mint;g.fillText(b,left+wa,y)
    g.restore()
  }
  function rule(s,y,accent=mint){
    text(s,y,33,accent,740,4,750)
    line(g,75,y,146,y,accent+'99',2);line(g,934,y,1005,y,accent+'99',2)
    disk(g,146,y,3,accent);disk(g,934,y,3,accent)
  }
  const stars=Array.from({length:420},()=>[rnd()*W,rnd()*H,.15+rnd()**3*1.95,rnd(),rnd()])
  function space(id,t,z=1){
    const img=backgrounds[id],h=H*z,w=h*1.6
    c.fillStyle='#020912';c.fillRect(0,0,W,H)
    c.save();c.globalAlpha=.73
    c.drawImage(img,(W-w)*.5+Math.sin(t*.23)*w*.14,(H-h)*.5,w,h)
    c.restore()
    for(const [x,y,r,p,u] of stars){
      c.globalAlpha=.15+.47*(1+Math.sin(t*(.4+p)+u*6))*.5
      disk(c,(x+t*(r+1)*1.5)%W,H-((y+t*(r+1)*3)%H),r,u<.6?'#88cfff':'#c3fbff')
    }
    c.globalAlpha=1
  }
  const mask=c.createLinearGradient(0,0,0,H)
  for(const [p,a] of [[0,'fb'],[.15,'e8'],[.245,'ce'],[.37,'00'],[.60,'00'],[.72,'d6'],[.85,'f1'],[1,'ff']])mask.addColorStop(p,'#020817'+a)
  function shade(){c.fillStyle=mask;c.fillRect(0,0,W,H)}
  function organism(i,x,y,d,a=1,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha=a
    c.drawImage(art[i],-d/2,-d/2,d,d)
    c.restore()
  }
  function scope(x,y,r,t,color=mint){
    ring(c,x,y,r,color+'45',1.8)
    for(let i=0;i<4;i++){
      const a=i*TAU/4+t*.16
      ring(c,x,y,r,color+'bc',4,a,a+.26)
      ring(c,x,y,r+36,color+'55',2,-a,-a+.64)
    }
    for(let i=0;i<120;i++){
      const a=i*TAU/120-t*.06
      const d=r+13,e=d+(i%5===0?13:5)
      line(c,x+d*Math.cos(a),y+d*Math.sin(a),x+e*Math.cos(a),y+e*Math.sin(a),color+'68',i%5===0?3:1.6)
    }
  }
  function studioSky(t,opening,progress){
    const rush=opening?smooth((progress-.74)/.26):0
    space(0,t,1.03+progress*.18)
    fog(c,56,1100,700,'#00cca83b');fog(c,W,525,670,'#fa306d38')
    for(let j=0;j<20;j++){
      const k=stars[j],right=j%2
      const d=95+322*k[3]
      organism(right,right?W-k[4]*282:k[4]*282,k[1]+35*Math.sin(j+t*.7),d,.19+k[3]*.28,t*.11+j)
    }
    if(opening){
      const size=890+progress*275+rush*1230
      scope(X,826,338+progress*75+rush*168,t)
      organism(0,X,826,size,1,-.38+progress*.63+rush*.38)
      organism(1,948-70*progress,480-163*progress,680,.96,-.3*t)
      organism(0,66-77*progress,1150-50*progress,467,.78,.17*t)
      fog(c,564,1380,675,'#020818f9')
    }else{
      organism(0,28,1014+26*Math.sin(t),757,1,t*.11)
      organism(1,1056,961+24*Math.sin(t),780,1,-t*.14)
      organism(1,213,1670,520,.61,-.18*t)
      organism(0,963,1714,464,.52,t*.12)
      shade()
    }
  }
  // Beat positions are relative to the selected minute of Pathogen Protocol.
  // ticks = real fixed steps, speed changes only in the camera edit.
  const shots=[
    [0,'intro'],
    [10,'growth',8,2,7,30,1,mint],
    [18,'domination',7,4,8,20,2,blue],
    [26,'ctf',9,4,10,20,3,gold],
    [34,'hunt',12,4,11,22,0,red],
    [42,'last',5,2,19,37,5,mint],
    [50,'time',11,4,12,25,1,gold],
    [58,'survival',2,4,9,22,4,blue],
    [66,'ai',5,4,13,26,2,mint],
    [78,'boost'],
    [86,'music'],
    [96,'online',7,4,18,32,1,mint],
    [108,'browser',9,4,9,23,3,mint],
    [120,'clash',8,2,15,27,0,red],
    [126,'end'],[140,'finish']
  ]
  const copy={
    ru:{
      intro:['СТРАТЕГИЯ В РЕАЛЬНОМ ВРЕМЕНИ','Возглавь войну вирусов'],
      growth:['Расцвет','Вырасти самую большую колонию.'],
      domination:['Доминирование','Захвати и удержи обе точки.'],
      ctf:['Захват флага','Перехвати белый флаг.'],
      hunt:['Охота','Убей Королеву и стань Охотником.'],
      last:['До победы','Уничтожь вражеские колонии.'],
      time:['Жатва','Очко за рождение, очко за убийство.'],
      survival:['Выживание','Продержись дольше всех малым роем.'],
      ai:['7 уровней ИИ','Гроссмейстер предугадывает твой ход.'],
      boost:['9 бустов','Ускорь рой. Включи иммунитет.'],
      music:['10 БОМБИЧЕСКИХ ТРЕКОВ','Сейчас играет'],
      online:['Бой в интернете','Пригласи друзей по ссылке.'],
      browser:['В браузере','Телефон, планшет или компьютер.'],
      clash:['6 фонов','Случайный выбор на каждую партию.']
    },
    en:{
      intro:['REAL-TIME STRATEGY','Lead the Virus War'],
      growth:['Bloom','Grow the largest colony.'],
      domination:['Domination','Capture and hold both zones.'],
      ctf:['Capture the Flag','Intercept the flag carrier.'],
      hunt:['Hunt','Kill the Queen. Become the Hunter.'],
      last:['Last standing','Wipe out every rival colony.'],
      time:['Harvest','Score for every birth and every kill.'],
      survival:['Survival','Outlast your rivals with a tiny swarm.'],
      ai:['7 AI levels','Grandmaster anticipates your next move.'],
      boost:['9 boosts','Speed up. Shield your swarm.'],
      music:['10 KILLER TRACKS','Now playing'],
      online:['Online battles','Invite friends with a link.'],
      browser:['In your browser','Phone, tablet or computer.'],
      clash:['6 starfields','One picked at random for each battle.']
    }
  }
  const start=(index)=>{
    const [,id,seed,n]=shots[index]
    if(!seed)return null
    const roster=Array.from({length:n},(_,i)=>({role:'ai',team:i+1,color:i+1,level:[7,6,5,4][i],temper:3}))
    const mode=({ai:'domination',online:'domination',browser:'ctf',clash:'growth'})[id]||id
    return createMatch(1264,790,seed,mode,true,3,3,roster,true)
  }
  function action(m,id,p,u,t,shadeId){
    let x=632,y=395,zoom=2.1
    const s=smooth(p)
    if(id==='growth'){x=600;y=414;zoom=2.35+1.6*s+.24*Math.sin(p*4)}
    if(id==='domination'){x=632-190*smooth((p-.26)*1.65);zoom=1.73+2.7*smooth((p-.25)*1.55)}
    if(id==='ctf'){x=631;y=388;zoom=4.3-1.6*s+1.5*smooth((p-.62)*2.65)}
    if(id==='hunt'){x=790-50*Math.sin(p*4.2);y=250+113*smooth(p*1.7);zoom=4.5-1.64*s}
    if(id==='last'){x=691+197*s;y=527+117*s;zoom=2.6+1.45*s}
    if(id==='time'){x=327+71*s;y=429+22*s;zoom=2.49+1.3*s}
    if(id==='survival'){x=386+141*smooth(p*1.45);y=161;zoom=4.21+1.8*s}
    if(id==='ai'){x=632-132*s;y=458;zoom=1.72+1.14*s}
    if(id==='clash'){x=600;y=414;zoom=2.14+.66*s+2.8*smooth((p-.77)/.23)}
    zoom+=.23*Math.exp(-u*2.7)
    space(shadeId,t,1+.12*s)
    if(id==='clash'){
      for(let j=0;j<6;j++){
        c.save();c.translate(X,Y);c.rotate(-.27)
        const x=(j-3)*232
        c.beginPath();c.rect(x,-1180,230,2360);c.clip()
        c.globalAlpha=.95*smooth((p-.04*j)*5)
        c.drawImage(backgrounds[j],x-1012,-820+50*Math.sin(t+j),2320,1450)
        c.restore()
      }
    }
    c.save();c.translate(X,Y+11);c.scale(zoom,zoom);c.translate(-x,-y)
    paint(c,m,clear)
    if(id==='ai'){
      // The strategic overlay traces only destinations actually chosen by
      // the Grandmaster, from the current centroid of the living colony.
      const units=m.units.filter(v=>v.team===0)
      if(units.length){
        const cx=units.reduce((s,v)=>s+v.x,0)/units.length,cy=units.reduce((s,v)=>s+v.y,0)/units.length
        for(const target of m.players[0].flags){
          const {x:tx,y:ty}=target
          const d=Math.hypot(tx-cx,ty-cy)
          if(d>40){
            c.save();c.setLineDash([6,6]);c.lineDashOffset=-t*36
            line(c,cx,cy,tx,ty,mint+'ac',1.8);c.restore()
          }
          ring(c,tx,ty,33+3*Math.sin(t*5),mint+'a8',1.2)
        }
      }
    }
    c.restore()
    shade()
  }
  function devices(m,t,p,id,shadeId){
    space(shadeId,t)
    const img=backgrounds[shadeId]
    small.drawImage(img,0,0,1264,790)
    small.fillStyle='#0007';small.fillRect(0,0,1264,790)
    paint(small,m,clear)
    const device=(cx,cy,w,r,kind)=>{
      const h=w*790/1264
      c.save();c.translate(cx,cy);c.rotate(r)
      const x=-w/2,y=-h/2
      const rim=kind===1?30:kind===2?18:12
      round(c,x-rim,y-rim,w+2*rim,h+2*rim,rim*1.85,'#020915','#91b3c9',3)
      round(c,x-4,y-4,w+8,h+8,rim,'#091c30','#364758',2)
      c.save();c.beginPath();c.roundRect(x,y,w,h,rim-.5);c.clip();c.drawImage(small.canvas,x,y,w,h);c.restore()
      if(kind===0){
        round(c,x-55,-y+18,w+110,22,12,'#91a7bb','#d8faee')
        round(c,-57,-y+18,114,10,4,'#596878')
      }else if(kind===1)round(c,x-20,-41,8,82,6,'#223749')
      c.restore()
    }
    if(id==='online'){
      const d=15*(1-smooth(p*4))
      device(526,669-d,578,-.044+.022*p,1)
      device(550,1154+d,578,.044-.022*p,1)
      for(let j=-1;j<2;j++){
        const x=X+j*20
        line(c,x,880,x,944,'#76ffe456',3)
        disk(c,x,880+(t*2.2+j*.24)%1*64,6,mint)
      }
    }else{
      const k=smooth(p*2.4)
      device(540,792,850,.012*(p-.5),0)
      device(672+395*(1-k),1144,550,.084-.06*smooth(p),2)
      device(314-500*(1-smooth((p-.12)*2.9)),1259,408,-.14+.09*smooth(p),1)
    }
  }
  function boosts(t,p){
    space(2,t)
    const all=Object.keys(boostArt)
    const spin=.56*smooth(p)-.38*(1-smooth(p*3))
    scope(X,Y,352,t,gold)
    for(const [i,key] of all.entries()){
      const a=TAU*i/9+spin-1.57,r=342+72*(1-smooth(p*5-i*.1))
      const x=X+r*Math.cos(a),y=Y+r*Math.sin(a)
      drawBoost(c,key,x,y,140,t,true)
    }
    drawBoost(c,p<.46?'rush':'immunity',X,Y,298+12*Math.sin(t*7),t,true)
  }
  function record(t,p,levels){
    space(3,t)
    c.save()
    c.translate(X,Y+21);c.scale(.875,.875);c.translate(-X,-Y)
    const r=338
    fog(c,X,Y,590,'#4085cb55')
    disk(c,X,Y,r,'#020810');ring(c,X,Y,r,'#739ab4',3)
    for(let i=128;i<r;i+=5)ring(c,X,Y,i,'#7ec1ef29',1.25)
    for(let i=0;i<100;i++){
      const a=TAU*i/100-1.571
      const l=12+(levels[i%32]||0)*(46+37*(1+Math.sin(a*6+t*3)))
      line(c,X+355*Math.cos(a),Y+355*Math.sin(a),X+(355+l)*Math.cos(a),Y+(355+l)*Math.sin(a),i<50?mint:red,9)
    }
    for(let j=0;j<2;j++)for(let i=0;i<110;i++){
      const a=t*1.27+j*Math.PI+i*.005
      const alpha=.075*Math.sin(i/110*Math.PI)
      line(c,X+131*Math.cos(a),Y+131*Math.sin(a),X+r*Math.cos(a),Y+r*Math.sin(a),'rgba(150,207,255,'+alpha+')',3)
    }
    disk(c,X,Y,127,'#103049');ring(c,X,Y,124,mint,2)
    organism(0,X,Y,321,1,t*.61)
    disk(c,X,Y,13,'#0b1425')
    c.restore()
  }
  function qr(y){
    const size=8,side=modules.length*size,left=X-side/2,top=y-side/2
    round(g,left-36,top-36,side+72,side+72,23,'#ffffff')
    g.fillStyle='#021322'
    for(let j=0;j<modules.length;j++)for(let i=0;i<modules.length;i++)
      if(modules[j][i])g.fillRect(left+i*size,top+j*size,size,size)
  }
  function detail(lang,id,index,t,p,u,accent,m){
    const ru=lang==='ru',pair=copy[lang][id]
    if(id==='intro'){
      text((ru?'ВЕРСИЯ  ':'VERSION  ')+version,262,44,mint,760,5,800)
      g.save();g.translate(X,1296);g.scale(.95+.05*smooth(u*1.5),.95+.05*smooth(u*1.5));g.translate(-X,-1296)
      logo(1296,134);g.restore()
      text(pair[0],1422,33,mint,865,6,750)
      g.save();g.globalAlpha=smooth(u-.8)
      text(pair[1],1532,64,white,874,-1.2,850)
      g.restore();return
    }
    if(id==='end'){
      text((ru?'ВЕРСИЯ  ':'VERSION  ')+version,285,44,mint,780,6,800)
      logo(510,134)
      text(copy[lang].intro[1],713,70,mint,870,-1.5)
      qr(1044)
      text(ru?'РЕПОЗИТОРИЙ НА GITHUB':'GITHUB REPOSITORY',1306,28,mint,782,5,750)
      const link=repo.replace('https://',''),split=link.lastIndexOf('/')+1
      text(link.slice(0,split),1386,51,white,810,-.4,700,X,'center','Consolas')
      text(link.slice(split),1440,51,white,810,-.4,700,X,'center','Consolas')
      text(ru?'Играй в браузере':'Play in your browser',1554,55,white,868,-1,800)
      return
    }
    const a=smooth(u*2.6)
    g.save();g.translate(0,-29*(1-a));g.globalAlpha=.35+.65*a
    if(index<=7){
      rule(ru?'РЕЖИМ   '+index+'   ИЗ   7':'GAME MODE   '+index+'   /   7',252,accent)
      for(let j=0;j<7;j++)round(g,X+(j-3)*64-26,472,52,5,2,j<index?accent:'#d7efff38')
    }else rule(({ai:ru?'ИСКУССТВЕННЫЙ ИНТЕЛЛЕКТ':'ARTIFICIAL INTELLIGENCE',boost:ru?'УСИЛЕНИЯ':'POWER-UPS',music:ru?'САУНДТРЕК':'SOUNDTRACK',online:ru?'МУЛЬТИПЛЕЕР':'MULTIPLAYER',browser:'KRINIK-O-VIRUS   /   '+version,clash:ru?'ГРАФИКА':'GRAPHICS'})[id],250,accent)
    if(id==='music'){
      const gap=pair[0].lastIndexOf(' ')
      text(pair[0].slice(0,gap),348,103,white,880,-2.8)
      text(pair[0].slice(gap+1),457,111,mint,840,-2)
    }else text(pair[0].toUpperCase(),362,107,white,915,-3.6)
    g.restore()
    const l=smooth((u-.34)*2.2)
    g.save();g.globalAlpha=l;g.translate(0,27*(1-l))
    if(id==='music'){
      text(pair[1].toUpperCase(),1454,28,mint,840,4,700)
      text('Pathogen Protocol',1546,74,white,870,-2)
    }else if(id==='ai'){
      const k=smooth(p*1.72)
      for(let j=0;j<7;j++){
        const x=184+j*119
        round(g,x-49,1328,98,11,4,j<=Math.round(k*6)?mint:'#728ba3')
        text(String(j+1),1286,37,white,87,0,750,x)
      }
      text(strings[lang].levels[0],1391,40,white,340,-.8,700,134,'left')
      text(strings[lang].levels[6],1391,40,mint,375,-.8,700,946,'right')
      text(pair[1],1514,50,white,898,-1,750)
    }else{
      let note=''
      if(id==='growth')note=(ru?'ВИРУСОВ В КОЛОНИИ  ':'COLONY SIZE  ')+m.players[0].count
      if(id==='domination')note=ru?'ТОЧКИ A И B':'ZONES A AND B'
      if(id==='hunt')note=ru?'ЦЕЛЬ   /   КОРОЛЕВА':'TARGET   /   THE QUEEN'
      if(id==='ctf')note=ru?'1 ОЧКО В СЕКУНДУ':'1 POINT PER SECOND'
      if(id==='last')note=ru?'2 КОЛОНИИ':'2 COLONIES'
      if(id==='time')note=ru?'СЧЁТ НА ВРЕМЯ':'AGAINST THE CLOCK'
      if(id==='survival')note=ru?'ОТ 1 ДО 20 ВИРУСОВ':'1 TO 20 VIRUSES'
      if(id==='online')note=ru?'2–4 ИГРОКА':'2–4 PLAYERS'
      if(note)text(note,id==='online'?1431:1409,33,accent,850,3.8,800)
      text(pair[1],id==='online'?1529:1510,58,white,894,-1.3,800)
    }
    g.restore()
  }
  let match,last=-1,now=0
  Object.defineProperty(performance,'now',{configurable:true,value:()=>now})
  window.render=(frame,levels)=>{
    const t=frame/30,b=t*140/60
    now=t*1000
    const i=shots.findLastIndex(([a])=>a<=b)
    const [beat,id,seed,n,from,to,sky,accent=mint]=shots[i]
    const u=b-beat,p=u/(shots[i+1][0]-beat)
    if(last!==i){match=start(i);last=i}
    if(match){
      const tick=Math.round(mix(from,to,p)*60)
      while(match.ticks<tick&&match.winner===null)step(match)
      if(match.ticks<tick)throw Error('Match ended early '+id)
      if(id==='browser'||id==='online')devices(match,t,p,id,sky)
      else action(match,id,p,u,t,sky)
    }else if(id==='intro'||id==='end')studioSky(t,id==='intro',p)
    else if(id==='boost')boosts(t,p)
    else if(id==='music')record(t,p,levels)
    const transition=1-smooth(u/.48)
    if(i>0&&transition>0){
      c.save();c.globalAlpha=transition*.43
      fog(c,X,Y,950,accent+'ad')
      c.restore()
    }
    return ['ru','en'].map(lang=>{
      g.drawImage(c.canvas,0,0)
      detail(lang,id,i,t,p,u,accent,match)
      return g.canvas.toDataURL('image/jpeg',.955).split(',')[1]
    })
  }
}
