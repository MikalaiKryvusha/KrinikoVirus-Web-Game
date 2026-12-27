// Isolate the direction process. Use identical initial coordinates, noise,
// travel speed and deadlines. No births or deaths in this comparison.
import { randomSource, STEP, CRUISE, RADIUS } from '../web/match.js'
for(const gap of [260,450,700,980]) {
  const rows=[]
  for(const memory of [0,2,6,24]) {
    const choices=randomSource(88119), noise=randomSource(714)
    let arrived=0, home=0
    for(let i=0;i<400;i++) {
      let x=(noise()-.5)*100,y=(noise()-.5)*100,vx=0,vy=0,heading=0
      for(let j=0;j<25/STEP;j++){
        const a=Math.hypot(x,y),b=Math.hypot(gap-x,y)
        if(j%Math.max(1,memory/STEP)===0) {
          const chance=(1+a/800)/(2+(a+b)/800)
          heading=choices()<chance?gap:0
        }
        const dx=heading-x,d=Math.max(1,Math.hypot(dx,y))
        vx=.85*vx+(noise()-.5)*66
        vy=.85*vy+(noise()-.5)*66
        const speed=CRUISE*Math.min(1,(d/72)**3)
        x+=STEP*(vx+dx/d*speed)
        y+=STEP*(vy-y/d*speed)
        if(Math.hypot(gap-x,y)<RADIUS) {arrived++;break}
      }
      if(Math.hypot(x,y)<RADIUS)home++
    }
    rows.push({memory,arrived,home})
  }
  console.log(gap,rows)
}
