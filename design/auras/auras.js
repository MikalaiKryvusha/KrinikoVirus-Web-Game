// Proposals for the look of carried boosts, plan 21. Drawn per virus with a
// few cheap strokes and prerendered glows. Not part of the game yet.
const spot=(colour,size=48)=>{
  const el=document.createElement('canvas');el.width=el.height=size
  const g=el.getContext('2d'),r=g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2)
  // The quintic fade of the golden light, no rim.
  for(let i=0;i<=8;i++){const w=i/8,a=1-w*w*w*(w*(w*6-15)+10);r.addColorStop(w,colour+Math.round(255*a).toString(16).padStart(2,'0'))}
  g.fillStyle=r;g.fillRect(0,0,size,size)
  return el
}
const glows={violet:spot('#b06cff'),green:spot('#7dff8a'),pink:spot('#ff9ec4'),gold:spot('#ffd37a'),red:spot('#ff4f6d')}
const light=(c,name,x,y,r,a)=>{c.globalAlpha=a;c.drawImage(glows[name],x-r,y-r,2*r,2*r);c.globalAlpha=1}
// One soft tail, drawn once and turned for every virus.
const trail=document.createElement('canvas');trail.width=68;trail.height=26
{
  const g=trail.getContext('2d')
  for(let x=0;x<68;x++){
    const k=1-x/68,half=1.2+10.5*k*k
    const r=g.createLinearGradient(0,13-half,0,13+half)
    for(const [at,a] of [[0,0],[.5,.62*k*k],[1,0]])r.addColorStop(at,'rgba(184,120,255,'+a+')')
    g.fillStyle=r;g.fillRect(x,13-half,1,2*half)
  }
}
const tau=2*Math.PI,wave=(t,p)=>.5+.5*Math.sin(t+p)
// Velocity trembles from tick to tick. The eye follows a calm heading.
const headings=new WeakMap()
function heading(u){
  const h=headings.get(u)??{x:u.vx,y:u.vy}
  h.x+=(u.vx-h.x)*.08;h.y+=(u.vy-h.y)*.08
  headings.set(u,h)
  const n=Math.hypot(h.x,h.y)||1
  return {x:h.x/n,y:h.y/n,speed:Math.min(1,n/40)}
}
export const auras={
  rush:{name:'Кофеин',says:'на 25% быстрее',A:{name:'Шлейф',under(c,u){
    const h=heading(u)
    c.save();c.translate(u.x,u.y);c.transform(-h.x,-h.y,h.y,-h.x,0,0)
    c.globalAlpha=.3+.7*h.speed;c.drawImage(trail,2,-6.5,34,13)
    c.restore()
  }},B:{name:'Искры за спиной',under(c,u,t){
    const h=heading(u)
    for(let i=0;i<3;i++){
      const f=(t*1.7+u.phase+i/3)%1,side=Math.sin(u.phase*7+i*2.4)*4
      light(c,'violet',u.x-h.x*(7+20*f)-h.y*side,u.y-h.y*(7+20*f)+h.x*side,4.2*(1-f)+1.2,.95*(1-f))
    }
  }}},
  reserve:{name:'Аутофагия',says:'не голодает',A:{name:'Сытое ядро',over(c,u,t){
    c.save();c.globalCompositeOperation='lighter'
    light(c,'green',u.x,u.y,6.5+1.5*wave(t*1.6,u.phase),.45+.4*wave(t*1.6,u.phase))
    c.restore()
  }},B:{name:'Капля на орбите',over(c,u,t){
    const a=t*1.3+u.phase
    c.strokeStyle='#8dff9a55';c.lineWidth=1;c.beginPath();c.arc(u.x,u.y,11.5,0,tau);c.stroke()
    light(c,'green',u.x+11.5*Math.cos(a),u.y+11.5*Math.sin(a),5,.9)
    c.fillStyle='#d9ffd6';c.beginPath();c.arc(u.x+11.5*Math.cos(a),u.y+11.5*Math.sin(a),1.6,0,tau);c.fill()
  }}},
  fertility:{name:'Стимулятор',says:'чаще делится у точек роста',A:{name:'Пыльца',over(c,u,t){
    for(let i=0;i<2;i++){
      const f=(t*.55+u.phase/tau+i/2)%1,x=u.x+3.4*Math.sin(f*5+u.phase+i*3),y=u.y-3-17*f,a=Math.sin(Math.PI*f)
      light(c,i?'gold':'pink',x,y,3.8,a)
      c.globalAlpha=a;c.fillStyle='#fff4de';c.beginPath();c.arc(x,y,1.1,0,tau);c.fill();c.globalAlpha=1
    }
  }},B:{name:'Тёплый пульс',under(c,u,t){
    const f=(t*.9+u.phase/tau*.35)%1,beat=Math.exp(-((f-.12)**2)/.004)+.7*Math.exp(-((f-.34)**2)/.006)
    light(c,'pink',u.x,u.y,14+5*beat,.22+.6*beat)
  }}},
  budding:{name:'Почкование',says:'делится где угодно',A:{name:'Почка',under(c,u,t,image){
    // A tiny copy grows out of the membrane, lets go and fades.
    const turn=t*.42+u.phase/tau,f=turn%1,a=u.phase*3+Math.floor(turn)*2.4
    const size=3+8.5*Math.sin(Math.min(1,f/.75)*Math.PI/2),out=5+8*f
    c.globalAlpha=Math.min(1,f*5)*Math.min(1,(1-f)*5)
    c.drawImage(image,u.x+out*Math.cos(a)-size/2,u.y+out*Math.sin(a)-size/2,size,size)
    c.globalAlpha=1
  }},B:{name:'Деление',copies(u,t){
    // The virus stretches into two halves and closes again.
    const f=wave(t*1.9,u.phase)**2*4.6,a=u.phase*2
    return [[f*Math.cos(a),f*Math.sin(a)],[-f*Math.cos(a),-f*Math.sin(a)]]
  }}},
  phobia:{name:'Биофобия',says:'враги отскакивают',A:{name:'Круги тревоги',under(c,u,t){
    for(let i=0;i<2;i++){
      const f=(t*.8+u.phase/tau+i/2)%1
      c.globalAlpha=.6*(1-f)*Math.min(1,f*6);c.strokeStyle='#ff6480';c.lineWidth=2.2-1.4*f
      c.beginPath();c.arc(u.x,u.y,8+10*f,0,tau);c.stroke()
    }
    c.globalAlpha=1
  }},B:{name:'Стрелки наружу',over(c,u,t){
    const d=11.5+1.8*Math.sin(t*4+u.phase)
    c.strokeStyle='#ff7188';c.lineWidth=1.6;c.lineCap='round';c.lineJoin='round'
    for(let i=0;i<3;i++){
      const a=u.phase+t*.4+i*tau/3
      c.save();c.translate(u.x,u.y);c.rotate(a);c.beginPath();c.moveTo(d-2.2,-3);c.lineTo(d,0);c.lineTo(d-2.2,3);c.stroke();c.restore()
    }
  }}}
}
