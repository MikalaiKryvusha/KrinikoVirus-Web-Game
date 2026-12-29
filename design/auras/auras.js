// Open proposals for carried boosts, plan 21. What the owner has chosen lives
// in web/auras.js and is drawn here by the same code.
const wave=(t,p)=>.5+.5*Math.sin(t+p),part=v=>v-Math.floor(v)
const lilac=softSpot('#b57bff',32),pale=softSpot('#e9d6ff',32)
const dot=(c,image,x,y,r,a)=>{c.globalAlpha=a;c.drawImage(image,x-r,y-r,2*r,2*r)}
// A short bright streak along the flight of a spark.
function streak(c,x,y,dx,dy,length,width,a,colour='#dcbcff'){
  c.globalAlpha=a;c.strokeStyle=colour;c.lineWidth=width;c.lineCap='round'
  c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*length,y+dy*length);c.stroke()
}
// Pseudo-random numbers that stay with one virus and one spark.
const luck=(u,i,n)=>part(Math.sin(u.phase*91.7+i*37.3+n*17.9)*4375.85)
export const caffeine={
  B1:{name:'Летящие искорки',says:'две крошечные искры с хвостиком',under(c,u,t){
    const h=heading(u,t)
    for(let i=0;i<2;i++){
      const turn=t*1.15+u.phase+i/2,f=part(turn),n=Math.floor(turn),aside=(luck(u,i,n)-.5)*(5+13*f)
      const x=u.x-h.x*(8+21*f)-h.y*aside,y=u.y-h.y*(8+21*f)+h.x*aside,a=.8*Math.sin(Math.PI*Math.min(1,f*1.15))**.8*h.speed
      dot(c,lilac,x,y,3.4,.55*a)
      streak(c,x,y,h.x,h.y,4.5*(1-f),1.15,a)
    }
  }},
  B2:{name:'Мерцающие звёздочки',says:'вспыхивают и гаснут в следе',under(c,u,t){
    const h=heading(u,t)
    for(let i=0;i<2;i++){
      const turn=t*.95+u.phase+i/2,f=part(turn),n=Math.floor(turn),far=9+17*luck(u,i,n+3),aside=(luck(u,i,n)-.5)*14
      const x=u.x-h.x*(far+5*f)-h.y*aside,y=u.y-h.y*(far+5*f)+h.x*aside,a=Math.sin(Math.PI*f)**2*(.65+.35*Math.sin(t*19+n))*h.speed,r=2.7*Math.sin(Math.PI*f)
      dot(c,lilac,x,y,3.6,.4*a)
      streak(c,x-r,y,1,0,2*r,.8,.9*a,'#efe0ff');streak(c,x,y-r,0,1,2*r,.8,.9*a,'#efe0ff')
    }
  }},
  B3:{name:'Искры дугой',says:'разлетаются веером, как от точильного камня',under(c,u,t){
    const h=heading(u,t)
    for(let i=0;i<3;i++){
      const turn=t*1.3+u.phase+i/3,f=part(turn),n=Math.floor(turn),spread=(luck(u,i,n)-.5)*1.7,far=9+(13+10*luck(u,i,n+5))*(1-(1-f)**2)
      const ca=Math.cos(spread*f**.5),sa=Math.sin(spread*f**.5),x=-h.x*ca+h.y*sa,y=-h.y*ca-h.x*sa
      streak(c,u.x+x*far,u.y+y*far,-x,-y,5*(1-f),1.05,.75*(1-f)*Math.min(1,f*8)*h.speed)
    }
  }},
  B4:{name:'Звёздная пыль',says:'самый тихий вариант',under(c,u,t){
    const h=heading(u,t)
    for(let i=0;i<4;i++){
      const turn=t*.8+u.phase+i/4,f=part(turn),n=Math.floor(turn),aside=(luck(u,i,n)-.5)*(4+15*f)
      dot(c,pale,u.x-h.x*(7+24*f)-h.y*aside,u.y-h.y*(7+24*f)+h.x*aside,1.5+.7*luck(u,i,n+2),.75*(1-f)*Math.min(1,f*6)*h.speed)
    }
  }}
}
export const budding={
  A:{name:'Почка',says:'малыш вырастает, отрывается и улетает',under(c,u,t,image){
    const turn=t*.42+u.phase/TAU,f=part(turn),a=u.phase*3+Math.floor(turn)*2.4
    const s=3+8.5*Math.sin(Math.min(1,f/.75)*Math.PI/2),d=5+8*f
    c.globalAlpha=Math.min(1,f*5)*Math.min(1,(1-f)*5)
    c.drawImage(image,u.x+d*Math.cos(a)-s/2,u.y+d*Math.sin(a)-s/2,s,s)
  }},
  F:{name:'Деление с малышом',says:'A и B вместе: клетка делится, половинка уплывает',under(c,u,t,image){
    // Two seconds of stretching, then the smaller half lets go and melts.
    const turn=t*.3+u.phase/TAU,f=part(turn),a=u.phase*3+Math.floor(turn)*2.4
    const apart=f<.6?6.5*wave(f/.6*Math.PI-Math.PI/2,0)**1.4:6.5+13*((f-.6)/.4)**.8,s=18*(1-.45*Math.min(1,f/.6)**1.5)
    c.globalAlpha=f<.6?1:(1-(f-.6)/.4)**1.2
    c.drawImage(image,u.x+apart*Math.cos(a)-s/2,u.y+apart*Math.sin(a)-s/2,s,s)
  }},
  C:{name:'Двойное ядро',says:'внутри клетки расходятся два ядра',over(c,u,t){
    const f=wave(t*1.5,u.phase)**1.5,a=u.phase*2+t*.35,d=1.2+3.5*f
    c.globalAlpha=1
    c.fillStyle='#04202e';c.beginPath();c.ellipse(u.x,u.y,3.2+3.4*f,3.4,a,0,TAU);c.fill()
    for(const s of [-1,1]){
      const x=u.x+s*d*Math.cos(a),y=u.y+s*d*Math.sin(a)
      dot(c,pale,x,y,4.2,.45);c.globalAlpha=1
      c.fillStyle='#eafffb';c.beginPath();c.arc(x,y,1.9,0,TAU);c.fill()
    }
  }},
  D:{name:'Близнец',says:'прозрачная копия выплывает и тает',under(c,u,t,image){
    const turn=t*.38+u.phase/TAU,f=part(turn),a=u.phase*3+Math.floor(turn)*2.4,s=18*(.7+.35*f),d=15*(1-(1-f)**2)
    c.globalAlpha=.62*Math.sin(Math.PI*f)
    c.drawImage(image,u.x+d*Math.cos(a)-s/2,u.y+d*Math.sin(a)-s/2,s,s)
  }},
  E:{name:'Гроздь',says:'малыши сидят на мембране и подрастают, как у дрожжей',over(c,u,t,image){
    for(let i=0;i<3;i++){
      const a=u.phase+i*2.1+.15*Math.sin(t*1.1+i),s=4+5.5*wave(t*.9+i*2.1,u.phase)
      c.globalAlpha=.95
      c.drawImage(image,u.x+10*Math.cos(a)-s/2,u.y+10*Math.sin(a)-s/2,s,s)
    }
  }}
}
