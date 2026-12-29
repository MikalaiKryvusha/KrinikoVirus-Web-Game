// Open proposals for carried boosts, plan 21. What the owner has chosen lives
// in web/auras.js and is drawn here by the same code.
const wave=(t,p)=>.5+.5*Math.sin(t+p),part=v=>v-Math.floor(v)
const violet=softSpot('#b06cff'),blush=softSpot('#f0c9ff'),pale=softSpot('#e9d6ff',32)
const dot=(c,image,x,y,r,a)=>{c.globalAlpha=a;c.drawImage(image,x-r,y-r,2*r,2*r)}
export const caffeine={
  B1:{name:'Искры с горячим ядром',says:'у тела почти белые, в хвосте лиловые',under(c,u,t){
    const h=heading(u,t)
    if(h.speed<.05)return
    for(let i=0;i<3;i++){
      const f=part(t*1.7+u.phase+i/3),side=4*Math.sin(u.phase*7+i*2.4)*(1+.5*f),x=u.x-h.x*(7+22*f)-h.y*side,y=u.y-h.y*(7+22*f)+h.x*side
      dot(c,violet,x,y,4.8*(1-f)+1.3,.9*(1-f)*h.speed)
      dot(c,blush,x,y,2.5*(1-f)+.5,Math.max(0,1-1.7*f)*h.speed)
    }
  }},
  B2:{name:'Искры по спирали',says:'две нити переплетаются, как ДНК',under(c,u,t){
    const h=heading(u,t)
    if(h.speed<.05)return
    for(let i=0;i<4;i++){
      const f=part(t*1.25+u.phase+i/4),side=(i%2?1:-1)*5.2*Math.sin(f*7.5+t*2.2+u.phase),x=u.x-h.x*(7+23*f)-h.y*side,y=u.y-h.y*(7+23*f)+h.x*side
      dot(c,violet,x,y,3.9*(1-f)+1.2,.95*(1-f)*Math.min(1,f*9)*h.speed)
    }
  }}
}
const cores=[]
let plate
export const budding={
  C1:{name:'Два полюса',says:'ядра разошлись, между ними нити веретена'},
  C2:{name:'Перетяжка',says:'клетка вытянулась, в каждой половине своё ядро',
    copies(u,t){const [x,y]=this.shift(u,t);return [[-x,-y,1],[x,y,1]]},
    shift(u,t){const a=2*u.phase+.25*t,d=3.1+1.3*wave(1.3*t,u.phase)**1.5;return [d*Math.cos(a),d*Math.sin(a),a,d]},
    over(c,u,t,image,team){
      // The dark inside follows the waist, the nuclei follow their halves.
      plate??=wheel(40,96,Math.PI,g=>{
        g.fillStyle='#04202e';g.beginPath()
        g.moveTo(-7,0);g.bezierCurveTo(-7,-4.4,-2.4,-4,0,-1.7);g.bezierCurveTo(2.4,-4,7,-4.4,7,0)
        g.bezierCurveTo(7,4.4,2.4,4,0,1.7);g.bezierCurveTo(-2.4,4,-7,4.4,-7,0);g.fill()
      })
      const core=cores[team]??=wheel(1,96,TAU,g=>paintNucleus(g,0,palette[team],0,5.4)),[x,y,a,d]=this.shift(u,t)
      c.globalAlpha=1
      plate(c,a,u.x,u.y,12.4+.8*d)
      for(const s of [-1,1])core(c,0,u.x+s*1.02*x,u.y+s*1.02*y,5.6)
    }},
  C:{name:'Как было',says:'ядра сходятся и расходятся',over(c,u,t){
    const f=wave(t*1.5,u.phase)**1.5,a=u.phase*2+t*.35,d=1.2+3.5*f
    c.globalAlpha=1
    c.fillStyle='#04202e';c.beginPath();c.ellipse(u.x,u.y,3.2+3.4*f,3.4,a,0,TAU);c.fill()
    for(const s of [-1,1]){
      const x=u.x+s*d*Math.cos(a),y=u.y+s*d*Math.sin(a)
      dot(c,pale,x,y,4.2,.45);c.globalAlpha=1
      c.fillStyle='#eafffb';c.beginPath();c.arc(x,y,1.9,0,TAU);c.fill()
    }
  }}
}
