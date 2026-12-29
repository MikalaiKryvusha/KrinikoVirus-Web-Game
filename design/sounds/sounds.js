// Proposals for the sounds of the pickups, plan 21. The owner chooses by ear.
// Each recipe gets the workshop of kit.js. Time zero is the pickup itself.
const metal=[[1,1,1.5],[1.483,.8,1.2],[1.932,.62,1],[2.546,.7,.85],[2.63,.5,.8],[3.29,.5,.62],[4.12,.42,.5],[5.07,.35,.36],[6.41,.3,.25],[8.23,.24,.16],[10.7,.18,.1]]
const tube=[[1,1,1],[2.76,.7,.62],[5.4,.5,.38],[8.93,.34,.22],[13.3,.2,.12]]

// Send a part to the output and, softly, through a room.
function into(k,node,room,wet=.5,dry=1){
  k.chain(node,k.level(dry),k.out)
  if(room)k.chain(node,k.level(wet),room)
}
function hall(k,seconds,options){const v=k.room(seconds,options);v.connect(k.out);return v}
// The low blow that is felt more than heard.
const blow=(k,from,to,fall,loud,length,at=0)=>k.chain(k.tone('sine',[[0,from],[fall,to],[length,to*.8]],length,at),k.level([[0,.0001],[.004,loud],[length*.35,loud*.55],[length,.0001]],at),k.drive(2.2))
const burst=(k,{colour='pink',seconds,cut,q=.6,loud,seed=1,at=0,type='lowpass'})=>k.chain(k.noise(seconds,{colour,seed,at}),k.filter(type,cut,q,at),k.level(loud,at))

// The shock wave rolls away as one long breath of low noise. The owner asked
// for tails without repeated reflections on 29 December 2026, 20:10.
const rumble=(k,seconds,loud,cut)=>burst(k,{seconds,cut:[[0,cut*3],[.4,cut*1.7],[seconds*.6,cut*.7],[seconds,110]],loud:[[0,.0001],[.06,loud*.6],[.6,loud*.42],[seconds*.6,loud*.13],[seconds,.0001]],seed:59})

// A big cat. `size` lowers the voice and the vowels together, `edge` is the
// rasp, `cut` closes the mouth. The owner wanted the first roar lower and
// softer on 29 December 2026, 20:11.
function beast(k,{size,rough,skip,edge,cut,seconds,seed,open=1,breath=.45}){
  const n=seconds,v=hall(k,1.5,{dark:1500,seed:seed+1}),to=(from,high)=>from+(high-from)*open,deep=.5+.5*size
  const voice=k.chain(k.throat({seconds:n,rough,skip,breath,seed,
    pitch:[[0,44*size],[.35*n,68*size],[.6*n,60*size],[n,34*size]],loud:[[0,0],[.12*n,.35],[.32*n,1],[.55*n,.85],[n,0]],
    vowels:[{freq:[[0,300*deep],[.35*n,to(330,540)*deep],[n,260*deep]],width:95,strength:1},{freq:[[0,680*deep],[.35*n,to(700,980)*deep],[n,600*deep]],width:140,strength:.75},{freq:[[0,1900*deep],[n,1600*deep]],width:260,strength:.2}]}),
    k.drive(edge),k.filter('lowpass',[[0,.6*cut],[.35*n,cut],[n,.45*cut]],.6))
  into(k,voice,v,.3)
  // The chest hums along an octave below the mouth.
  into(k,k.chain(k.throat({seconds:n,rough:.3,skip:.15,breath:.05,seed:seed+2,pitch:[[0,44*size],[.35*n,68*size],[.6*n,60*size],[n,34*size]],loud:[[0,0],[.3*n,.9],[.6*n,.8],[n,0]],vowels:[{freq:[[0,120*size],[.35*n,150*size],[n,105*size]],width:70,strength:1}]}),k.drive(1.6)),null,0,.26)
}

// An army lifts its shields. The first three attempts rang like bells and the
// owner dropped them on 29 December 2026, 20:12. Now nothing rings: rims
// chatter, wood and leather take the blow, the ground answers.
function armour(k,room,at,seconds,count,loud,seed){
  const r=k.seeded(seed)
  for(let i=0;i<count;i++){
    const t=at+seconds*(i+r())/count,d=.018+.03*r()
    into(k,k.chain(k.noise(d,{seed:seed*10+i,at:t}),k.filter('bandpass',1100+2600*r(),1.3),k.level([[0,.0001],[.005,loud*(.4+.6*r())],[d,.0001]],t),k.side(1.8*r()-.9)),room,.25)
  }
}
function ranks(k,room,{at,spread,count,seed,weight,fade,loud=1,bright=1}){
  const r=k.seeded(seed)
  for(let i=0;i<count;i++){
    // The rows behind are later, duller and quieter.
    const row=i/count,t=at+spread*(row*.7+.3*r()),far=k.filter('lowpass',7500-4200*row)
    into(k,k.chain(k.clank({seed:seed+i,at:t,weight:weight*(.8+.5*r()),fade:fade*(.7+.6*r()),bright}),far,k.level(.5*loud*(1-.45*row)),k.side(1.8*r()-.9)),room,.3)
  }
}
// Edges drag over stone and straps until the blow.
function scrape(k,room,{seconds,loud,from,to,seed}){
  into(k,k.chain(k.boil(seconds,{seed,pace:60,depth:1}),k.filter('bandpass',[[0,from],[seconds,to]],1.2),k.level([[0,.5*loud],[seconds-.02,1.5*loud],[seconds,.0001]])),room,.25,.6)
  into(k,k.chain(k.sparks(seconds,[[0,350],[seconds,1000]],{seed:seed+1}),k.filter('bandpass',1.3*to>4000?4000:1.3*to,.9),k.level([[0,.4*loud],[seconds,.8*loud]])),room,.2,.5)
}
function planted(k,room,at,loud){
  into(k,burst(k,{seconds:.13,cut:[[0,1700],[.13,260]],loud:[[0,.0001],[.003,1.7*loud],[.13,.0001]],seed:71,at}),room,.35)
  into(k,k.chain(k.tone('triangle',[[0,210],[.05,118],[.22,84]],.24,at),k.level([[0,.0001],[.004,1.05*loud],[.24,.0001]],at),k.drive(2.4)),room,.2)
}

// Caffeine and Autophagy, second attempt after 29 December 2026, 20:13. The
// turbine and the current of the first one were interesting, its little tunes
// and the cartoon gulps were not. One beat of a heart, audible on a tablet:
const pulse=(k,at,loud)=>k.chain(k.tone('triangle',[[0,150],[.04,86],[.2,50]],.24,at),k.level([[0,.0001],[.006,1.25*loud],[.07,.75*loud],[.24,.0001]],at),k.drive(3),k.filter('lowpass',900))
// A heavy rotor. Its voices drift against each other and never play a note.
function turbine(k,room,{at,seconds,from,to,loud,cut,peak}){
  const top=peak*seconds,mid=Math.sqrt(from*to)
  for(const [d,side] of [[1,-.5],[1.011,.5],[.502,0],[2.017,-.2],[2.99,.2]]){
    const share=loud*(d>1.5?.35:d<1?.8:.6)
    into(k,k.chain(k.tone('sawtooth',[[0,from*d],[top*.45,mid*d],[top,to*d],[seconds,to*.55*d]],seconds,at),k.filter('lowpass',[[0,cut*.1],[top,cut],[seconds,cut*.09]],1.6,at),k.level([[0,.0001],[.02,share*.22],[top*.3,share*.5],[top,share],[seconds,.0001]],at),k.side(side)),room,.25)
  }
}
// Deep open fifths swell and sink, dull enough to be felt as warmth.
function warmth(k,room,at,seconds,loud){
  for(const [f,side] of [[73.4,0],[110,-.4],[110.6,.4],[146.8,-.2],[220.4,.2]])into(k,k.chain(k.tone('sawtooth',[[0,f*.97],[.3*seconds,f],[seconds,f*.985]],seconds,at),k.filter('lowpass',[[0,130],[.32*seconds,720],[seconds,120]],.9,at),k.level([[0,.0001],[.03,loud*.12],[.3*seconds,loud*(f>200?.4:.5)],[seconds,.0001]],at),k.side(side)),room,.35)
}

// One deep beat without an edge, a heart heard through the wall of a cell.
const depth=(k,{from,to,rise,length,loud,dull})=>k.chain(k.tone('triangle',[[0,from],[.4*length,to*1.15],[length,to]],length),k.level([[0,.0001],[rise,loud],[.45*length,.5*loud],[length,.0001]]),k.drive(1.8),k.filter('lowpass',dull,.5))
function swellOfWarmth(k,room,at=0){
  warmth(k,room,.03+at,2.2,.6)
  into(k,k.chain(k.noise(2,{colour:'pink',seed:67,at}),k.filter('lowpass',[[0,240],[.7,900],[2,180]],.8,at),k.level([[0,.0001],[.65,.42],[2,.0001]],at)),room,.4)
}
// A round drop, no edge at the start and no ring at the end.
function bubble(k,room,{at,from,loud,side,long}){
  into(k,k.chain(k.tone('sine',[[0,from],[long*.45,from*1.42],[long,from*1.5]],long,at),k.level([[0,.0001],[.014,loud],[long*.4,loud*.5],[long,.0001]],at),k.filter('lowpass',1900),k.side(side)),room,.75)
}
// Voices a hair apart rub against each other and sink together.
function dread(k,room,{at,seconds,base,loud,cut}){
  for(const [d,side] of [[1,-.7],[1.0595,.7],[1.122,-.25],[1.498,.3],[1.587,0],[.5,0]])into(k,k.chain(k.tone('sawtooth',[[0,base*d*1.03],[.35*seconds,base*d],[seconds,base*d*.91]],seconds,at),k.filter('lowpass',[[0,cut*.4],[.4*seconds,cut],[seconds,cut*.22]],1.1,at),k.level([[0,.0001],[.05,loud*.3],[.4*seconds,loud*.62],[seconds,.0001]],at),k.side(side)),room,.5)
}

// Tones that swell one after another and melt together. Nothing is plucked.
function petals(k,room,{notes,gap,rise,long,loud,cut}){
  notes.forEach((f,i)=>{
    for(const [d,l] of [[.9985,.55],[1.0015,.55],[2,.24],[3,.07]]){
      const at=gap*i
      into(k,k.chain(k.tone('sine',[[0,f*d*.985],[rise,f*d],[long,f*d*.995]],long,at),k.level([[0,.0001],[.03,loud*l*.2],[rise,loud*l*(1-.08*i)],[long,.0001]],at),k.filter('lowpass',cut),k.side((i%2?.5:-.5)*(d>1?1:.4))),room,.75)
    }
  })
}

// Realism, asked for on 29 December 2026, 20:22: "все они у тебя какие-то
// бластерные". Every sliding tone reads as a blaster, so nothing here has a
// pitch. After Farnell a blast is rumble, air and dust. The highs die within a
// tenth of a second, the middle within half, the lows roll on, and the first
// moment overloads like a microphone that stood too close.
function realBlast(k,room,{charges,crack,air,rumble:low,tail,cut,seed,hot,late=0,punch=1,calm=0,bed=.62}){
  // The strike towers over the rest by about ten decibels, only it overloads.
  const strike=k.chain(k.level(1),k.drive(hot),k.level(1.9*punch)),body=k.chain(k.level(.8),k.drive(1.5))
  into(k,strike,room,.35,1);into(k,body,room,.45,bed)
  const blows=k.level(1.5),hits=k.level(1);k.chain(blows,strike);k.chain(hits,strike)
  k.chain(k.pressure(charges,{seconds:.7,rough:.8,seed}),blows)
  // Every charge shakes the ground for a moment, noise and no tone.
  for(const [t,v,length] of charges){
    k.chain(k.noise(.05,{seed:seed+Math.round(t*1000),at:t}),k.filter('highpass',900),k.level([[0,crack*v],[.008,.35*crack*v],[.05,.0001]],t),hits)
    k.chain(k.noise(.3,{colour:'brown',seed:seed+500+Math.round(t*1000),at:t}),k.filter('lowpass',420,.4),k.level([[0,.0001],[.004,3.6*v],[.03+1.5*length,2.2*v],[.3,.0001]],t),hits)
    k.chain(k.noise(.16,{colour:'pink',seed:seed+900+Math.round(t*1000),at:t}),k.filter('bandpass',700,.3),k.level([[0,.0001],[.003,1.7*v*air],[.04,.8*v*air],[.16,.0001]],t),hits)
  }
  // Air torn apart, the middle of the spectrum, gone within half a second.
  k.chain(k.boil(1.4,{seed:seed+1,pace:22,depth:.9,calm}),k.filter('bandpass',480,.35),k.filter('lowpass',cut),k.level([[0,.0001],[.01,1.3*air],[late+.16,.75*air],[late+.5,.2*air],[1.4,.0001]]),body)
  // The ground takes over and carries the rest away.
  k.chain(k.boil(tail,{colour:'brown',seed:seed+2,pace:6,depth:.95,calm}),k.filter('lowpass',260,.4),k.filter('highpass',28),k.level([[0,.0001],[.03,2.6*low],[late+.4,1.25*low],[.4*tail,.42*low],[.7*tail,.13*low],[tail,.0001]]),body)
  k.chain(k.boil(tail,{seed:seed+3,pace:8,depth:1,calm}),k.filter('lowpass',620,.4),k.level([[0,.0001],[.03,.6*low],[late+.4,.3*low],[.45*tail,.09*low],[tail,.0001]]),body)
}
// One strike and the fire that grows straight out of it. Several charges within
// a tenth of a second sounded like a double, the owner wanted a single one.
function fireball(k,{length,crack,punch,flame,seed}){
  const v=hall(k,3.4,{dark:800,seed:seed-1})
  realBlast(k,v,{charges:[[0,1,length]],crack,air:.75,rumble:1,tail:3,cut:1700,seed,hot:2,punch,calm:.8,bed:.42})
  into(k,k.chain(k.boil(3.6,{colour:'pink',seed:seed+1,pace:7,depth:.85,calm:.8}),k.filter('lowpass',[[0,2300],[.5,1700],[1.4,900],[3.6,160]],.5),k.filter('highpass',70),k.level([[0,.0001],[.012,1.05*flame],[.15,.85*flame],[.5,.62*flame],[1,.4*flame],[2.1,.13*flame],[3.6,.0001]]),k.drive(1.5)),v,.35)
}

// Two soft bass beats at a time, lub and dub, deep under everything else.
function heartUnder(k,room,{beats,loud,dull}){
  for(const at of beats)for(const [late,share] of [[0,1],[.2,.62]]){
    const t=at+late
    into(k,k.chain(k.tone('triangle',[[0,82],[.16,50],[.42,42]],.42,t),k.level([[0,.0001],[.045,loud*share],[.2,.5*loud*share],[.42,.0001]],t),k.drive(1.7),k.filter('lowpass',dull,.5)),room,.3)
  }
}

// A bubble bursts. The film tears with a tiny snap, then the hollow answers,
// shorter the smaller it was, and its tone leaps up while it opens.
function pop(k,room,{at,f,loud,snap,side,wet=.35}){
  const long=.016+15/f,out=k.side(side);into(k,out,room,wet)
  k.chain(k.tone('sine',[[0,.62*f],[.3*long,f],[long,1.55*f]],long,at),k.level([[0,.0001],[.0016,loud],[.35*long,.5*loud],[long,.0001]],at),out)
  k.chain(k.tone('sine',[[0,.5*f],[long,.4*f]],long,at),k.level([[0,.0001],[.003,.5*loud],[long,.0001]],at),out)
  k.chain(k.noise(.005,{seed:Math.round(at*1e4)+7,at}),k.filter('bandpass',2600,.8),k.level([[0,snap*loud],[.005,.0001]],at),out)
}
// One, two, four, eight. Each generation is smaller, higher and closer
// together, `wave` is the share of its time that it fills.
function doubling(k,room,{start,rise,gaps,wave,loud,snap,loose,seed,wet=.12}){
  const r=k.seeded(seed);let at=.004
  gaps.forEach((gap,g)=>{
    const n=2**g
    for(let i=0;i<n;i++)pop(k,room,{at:at+gap*wave[g]*2*i/(2*n-1)+loose*r(),f:start*rise**g*(1+.16*(r()-.5)),loud:loud/n**.38,snap,wet,side:n>1?1.6*i/(n-1)-.8:0})
    at+=gap
  })
}

// A pulse for Biophobia, a force that pushes outwards in waves. Whatever is
// connected to it breathes at the given times and is almost silent between.
function throb(k,room,{times,length,rise,fade,room:wet,weights=[],swell=false}){
  const g=k.ctx.createGain(),p=g.gain
  p.setValueAtTime(.03,0)
  times.forEach((t,i)=>{
    const end=Math.min(t+length,(times[i+1]??Infinity)-.004),x=i/Math.max(1,times.length-1)
    const top=(weights[i]??1)*fade**i*(swell?.55+.75*Math.sin(Math.PI*Math.min(1,.18+.9*x)):1)
    p.setValueAtTime(.04*top+.008,t)
    p.linearRampToValueAtTime(top,t+rise*(end-t))
    p.exponentialRampToValueAtTime(.04*top+.008,end)
  })
  into(k,g,room,wet)
  return g
}

export const sounds={
  biobomb:{name:'БиоБомба',film:'biobomb-1',variants:[
    {no:11,name:'Огненный шар',says:'прежний одиннадцатый, но удар один, пламя растёт прямо из него',seconds:4.6,make(k){
      fireball(k,{length:.036,crack:.4,punch:1.25,flame:1,seed:412})
    }},
    {no:14,name:'Огненный шар, тяжелее',says:'тоже один удар, он сильнее и ниже, пламени меньше',seconds:4.6,make(k){
      fireball(k,{length:.05,crack:.55,punch:1.7,flame:.62,seed:442})
    }}
  ]},
  wave:{name:'Толчок',film:'push-2',variants:[
    {name:'Гаусс-пушка',says:'щелчок, гулкая труба, ровный раскат',seconds:4.6,make(k){
      const v=hall(k,4.2,{dark:2100,seed:41})
      const shot=k.chain(k.tone('sine',[[0,8200],[.012,1900],[.05,240],[.16,58]],.2),k.level([[0,1.2],[.04,1],[.2,.0001]]),k.drive(4))
      into(k,shot,v,.9)
      into(k,k.chain(k.noise(.05,{seed:3}),k.level([[0,1.5],[.05,.0001]])),v,.8)
      into(k,k.chain(k.struck(94,tube,{seconds:1.1,seed:8,bend:.9}),k.level(.42),k.drive(2.5)),v,.5)
      into(k,blow(k,150,36,.16,1.35,.9),v,.35)
      into(k,rumble(k,3.8,0.8,520),v,.25)
    }},
    {name:'Тяжёлый бластер',says:'фантастический выстрел с долгим хвостом',seconds:4.2,make(k){
      const v=hall(k,3.6,{dark:2600,seed:42})
      for(const [type,detune,side] of [['sawtooth',1,-.35],['square',1.012,.35]]){
        const beam=k.chain(k.tone(type,[[0,3600*detune],[.05,1300*detune],[.19,150*detune],[.34,70*detune]],.36),k.filter('lowpass',[[0,11000],[.3,700]],3),k.level([[0,.0001],[.003,.55],[.14,.4],[.36,.0001]]),k.side(side))
        into(k,beam,v,.7)
      }
      into(k,k.chain(k.noise(.09,{seed:6}),k.filter('highpass',1200),k.level([[0,1],[.09,.0001]])),v,.6)
      into(k,blow(k,170,40,.12,1.3,.8),v,.4)
      into(k,rumble(k,3.4,0.7,620),v,.25)
    }},
    {name:'Рельсотрон',says:'сухой удар с электрическим гулом',seconds:4.6,make(k){
      const v=hall(k,4.2,{dark:1800,seed:43})
      into(k,k.chain(k.noise(.16,{seed:13}),k.filter('lowpass',[[0,16000],[.16,900]]),k.level([[0,2],[.02,1.1],[.16,.0001]]),k.drive(3)),v,1)
      const hum=k.chain(k.tone('square',[[0,104],[.6,52]],.75),k.filter('bandpass',[[0,2600],[.7,240]],1.6),k.level([[0,1.1],[.12,.6],[.75,.0001]]),k.drive(4))
      into(k,hum,v,.35,.55)
      into(k,k.chain(k.sparks(.7,[[0,420],[.7,20]],{seed:14}),k.filter('highpass',2200),k.level([[0,.7],[.7,.05]])),v,.4,.6)
      into(k,blow(k,200,31,.14,1.6,1.1),v,.5)
      into(k,rumble(k,3.8,0.9,460),v,.25)
    }},
    {name:'Гравитационный удар',says:'пространство прогибается, волна уходит вдаль',seconds:4.8,make(k){
      const v=hall(k,4.2,{dark:1500,seed:44}),{ctx}=k
      const deep=ctx.createOscillator(),wob=ctx.createOscillator(),depth=ctx.createGain()
      deep.frequency.setValueAtTime(250,0);deep.frequency.exponentialRampToValueAtTime(29,.55)
      wob.frequency.setValueAtTime(34,0);wob.frequency.exponentialRampToValueAtTime(6,1.2)
      depth.gain.setValueAtTime(90,0);depth.gain.exponentialRampToValueAtTime(4,1.2)
      wob.connect(depth).connect(deep.frequency)
      for(const o of [deep,wob]){o.start(0);o.stop(1.7)}
      into(k,k.chain(deep,k.level([[0,.0001],[.005,1.4],[.4,.8],[1.7,.0001]]),k.drive(3)),v,.45)
      into(k,k.chain(k.noise(.04,{seed:16}),k.level([[0,1.3],[.04,.0001]])),v,.9)
      // The front races past to both sides.
      for(const [side,seed] of [[-.8,51],[.8,52]])into(k,k.chain(k.noise(1.5,{colour:'pink',seed}),k.filter('bandpass',[[0,260],[.24,1900],[1.5,130]],1.3),k.level([[0,.01],[.22,1.5],[1.5,.0001]]),k.side(side)),v,.5)
    }},
    {name:'Громовой раскат',says:'короткий импульс и очень долгий ровный гул',seconds:6,make(k){
      const v=hall(k,5.6,{dark:1300,seed:45})
      into(k,k.chain(k.tone('sawtooth',[[0,5200],[.03,640],[.12,70]],.16),k.filter('lowpass',7000),k.level([[0,1],[.16,.0001]]),k.drive(3)),v,1)
      into(k,k.chain(k.noise(.11,{seed:17}),k.filter('lowpass',[[0,14000],[.11,1200]]),k.level([[0,1.7],[.11,.0001]])),v,1.2)
      into(k,blow(k,140,33,.2,1.5,1),v,.6)
      into(k,rumble(k,5.4,1.5,440),v,.35)
    }}
  ]},
  berserk:{name:'Берсерк',variants:[
    {name:'Рык льва',says:'раскрывается и опадает',seconds:2.2,make(k){
      const v=hall(k,1.2,{dark:2400,seed:81})
      const roar=k.chain(k.throat({seconds:1.7,pitch:[[0,58],[.25,96],[.7,88],[1.7,46]],loud:[[0,0],[.1,.6],[.3,1],[.8,.9],[1.7,0]],rough:.8,skip:.55,breath:.5,seed:91,
        vowels:[{freq:[[0,320],[.3,640],[1,560],[1.7,300]],width:120,strength:1},{freq:[[0,800],[.3,1180],[1.7,760]],width:170,strength:.8},{freq:[[0,2300],[1.7,1900]],width:260,strength:.4},{freq:[[0,3400],[1.7,3000]],width:380,strength:.2}]}),k.drive(3.4))
      into(k,roar,v,.28)
      into(k,k.chain(k.throat({seconds:1.7,pitch:[[0,30],[.3,48],[1.7,24]],loud:[[0,0],[.15,.8],[.9,.7],[1.7,0]],rough:.9,skip:.3,breath:.1,seed:92,vowels:[{freq:[[0,150],[1.7,120]],width:90,strength:1}]}),k.drive(2)),null,0,.55)
    }},
    {no:4,name:'Большой лев',says:'первый, но ниже и мягче',seconds:2.6,make(k){beast(k,{size:1,rough:.55,skip:.42,edge:1.9,cut:2100,seconds:2,seed:191})}},
    {no:5,name:'Глухой рык',says:'ещё ниже, пасть почти закрыта',seconds:2.8,make(k){beast(k,{size:.82,rough:.45,skip:.36,edge:1.4,cut:1150,seconds:2.1,seed:201,open:.6})}},
    {no:6,name:'Сонный великан',says:'самый мягкий, рокот на выдохе',seconds:3.1,make(k){beast(k,{size:.7,rough:.32,skip:.3,edge:1.15,cut:1500,seconds:2.4,seed:211,open:.8,breath:.8})}}
  ]},
  immunity:{name:'Иммунитет',light:true,variants:[
    {no:4,name:'Сомкнуть строй',says:'шорох доспехов и общий глухой удар щит к щиту',seconds:1.5,make(k){
      const v=hall(k,.9,{dark:2600,seed:84})
      armour(k,v,0,.15,12,14,41)
      ranks(k,v,{at:.15,spread:.075,count:26,seed:300,weight:1.25,fade:.17})
      planted(k,v,.165,1)
    }},
    {no:7,name:'Тяжёлый щит',says:'один огромный щит вытягивают и вонзают в землю',seconds:1.6,make(k){
      const v=hall(k,1,{dark:2300,seed:87})
      // The edge scrapes out of its strap, rough and short.
      into(k,k.chain(k.noise(.19,{seed:61}),k.filter('bandpass',[[0,1300],[.19,3800]],1.4),k.level([[0,2.4],[.17,5],[.19,.0001]])),v,.25,.6)
      into(k,k.chain(k.sparks(.18,[[0,500],[.18,1100]],{seed:62}),k.filter('bandpass',2600,1),k.level([[0,1.6],[.18,3]])),v,.2,.5)
      for(const [seed,weight,loud] of [[561,2.6,1],[562,1.9,.7],[563,3.2,.8]])into(k,k.chain(k.clank({seed,at:.2,weight,fade:.26,bright:.6}),k.level(loud)),v,.35)
      planted(k,v,.2,1.5)
      armour(k,v,.27,.4,9,3,43)
    }},
    {no:8,name:'Стена встала',says:'4 и 7 вместе: скрежет многих щитов и один тяжёлый общий удар',seconds:1.8,make(k){
      const v=hall(k,1.2,{dark:2200,seed:684})
      scrape(k,v,{seconds:.2,loud:16,from:900,to:3000,seed:601})
      armour(k,v,0,.19,9,9,602)
      ranks(k,v,{at:.2,spread:.05,count:20,seed:610,weight:1.6,fade:.19,loud:.7,bright:.7})
      for(const [seed,weight,loud,side] of [[641,2.7,.95,-.3],[642,3.3,.85,.3],[643,2.1,.6,0]])into(k,k.chain(k.clank({seed,at:.205,weight,fade:.28,bright:.5}),k.level(loud),k.side(side)),v,.35)
      planted(k,v,.2,1.7)
      armour(k,v,.32,.4,8,2.5,603)
    }},
    {no:9,name:'Фаланга',says:'тяжёлый шаг строя, и щиты смыкаются следом',seconds:1.7,make(k){
      const v=hall(k,1.2,{dark:2200,seed:685})
      for(const [at,loud] of [[0,1.1],[.012,.7],[.03,.6]])planted(k,v,at,loud)
      armour(k,v,.02,.22,12,7,612)
      ranks(k,v,{at:.25,spread:.07,count:24,seed:660,weight:1.75,fade:.18,loud:.95,bright:.65})
      planted(k,v,.26,1.2)
    }},
    {no:10,name:'Крепостные ворота',says:'огромная створка встаёт на место, низко и глухо',seconds:2.2,make(k){
      const v=hall(k,1.7,{dark:1700,seed:686})
      scrape(k,v,{seconds:.26,loud:18,from:420,to:1500,seed:621})
      for(const [seed,weight,loud] of [[671,4.4,1.15],[672,3.6,1],[673,5.2,.9],[674,2.4,.4]])into(k,k.chain(k.clank({seed,at:.26,weight,fade:.34,bright:.35}),k.level(loud)),v,.45)
      planted(k,v,.26,2)
      into(k,burst(k,{colour:'pink',seconds:.6,cut:[[0,1300],[.6,170]],loud:[[0,.0001],[.01,1],[.6,.0001]],seed:622,at:.265}),v,.4)
    }},
    {no:11,name:'Щит великана',says:'7, но ниже и мягче, с долгим выдохом зала',seconds:2.4,make(k){
      const v=hall(k,2,{dark:1500,seed:687})
      scrape(k,v,{seconds:.19,loud:16,from:700,to:2100,seed:631})
      for(const [seed,weight,loud] of [[681,3.4,1.1],[682,2.6,.7],[683,4.2,.9]])into(k,k.chain(k.clank({seed,at:.2,weight,fade:.3,bright:.35}),k.filter('lowpass',3400),k.level(loud)),v,.6)
      planted(k,v,.2,1.7)
      armour(k,v,.3,.45,8,2,632)
    }}
  ]},
  rush:{name:'Кофеин',light:true,variants:[
    {no:4,name:'Впрыск',says:'чистая турбина рвётся вверх и плавно отпускает',seconds:1.9,make(k){
      const v=hall(k,1.1,{dark:2600,seed:188})
      turbine(k,v,{at:0,seconds:1.75,from:56,to:236,loud:.5,cut:2600,peak:.55})
    }},
    {no:5,name:'Ток по венам',says:'только гул тока, он дрожит, набирает силу и стихает',seconds:2.1,make(k){
      const v=hall(k,1.1,{dark:2400,seed:189}),torn=k.level(1),r=k.seeded(77)
      torn.gain.setValueAtTime(.6,0)
      for(let t=.05;t<1.95;t+=.05+.045*r())torn.gain.linearRampToValueAtTime(.6+.4*r(),t)
      for(const [d,side] of [[1,-.35],[1.006,.35],[2.003,0],[3.01,.15]])into(k,k.chain(k.tone('sawtooth',[[0,55*d],[1.05,104*d],[1.95,72*d]],1.95),k.filter('lowpass',[[0,260],[1.05,1900],[1.95,200]],1.3),torn,k.level([[0,.0001],[.04,.1],[1.05,d>2.5?.14:.4],[1.95,.0001]]),k.side(side)),v,.3,.8)
    }},
    {no:6,name:'Форсаж',says:'один тяжёлый двигатель выходит на полную тягу',seconds:2.3,make(k){
      const v=hall(k,1.3,{dark:2100,seed:190})
      turbine(k,v,{at:0,seconds:2.05,from:41,to:150,loud:.62,cut:2000,peak:.6})
    }},
    {no:7,name:'Накопитель',says:'заряд стягивается всё выше и мягко растворяется',seconds:2,make(k){
      const v=hall(k,1.5,{dark:2600,seed:192})
      for(const [d,side] of [[1,-.5],[1.013,.5],[1.5,-.15],[2.02,.2]])into(k,k.chain(k.tone('triangle',[[0,92*d],[.95,392*d],[1.75,430*d]],1.8),k.filter('lowpass',[[0,420],[.95,2400],[1.75,500]],1),k.level([[0,.0001],[.04,.1],[.95,d>1.4?.2:.42],[1.8,.0001]]),k.side(side)),v,.5)
    }}
  ]},
  reserve:{name:'Аутофагия',light:true,variants:[
    {no:5,name:'Тёплая волна',says:'тот же пятый, удар в начале глубже и мягче',seconds:2.4,make(k){
      const v=hall(k,1.5,{dark:1800,seed:196})
      into(k,depth(k,{from:84,to:42,rise:.05,length:.55,loud:.42,dull:230}),v,.35)
      swellOfWarmth(k,v)
    }},
    {no:8,name:'Тёплая волна, глубже',says:'удара почти нет, волна поднимается из глубины',seconds:2.5,make(k){
      const v=hall(k,1.7,{dark:1500,seed:206})
      into(k,depth(k,{from:64,to:37,rise:.12,length:.8,loud:.4,dull:180}),v,.4)
      swellOfWarmth(k,v,.05)
    }}
  ]},
  fertility:{name:'Стимулятор',light:true,variants:[
    {no:6,name:'Нежный расцвет',says:'тот же шестой, под ним мягкое глубокое сердце',seconds:3,make(k){
      const v=hall(k,2.1,{dark:2400,seed:106})
      petals(k,v,{notes:[220,277.2,329.6,415.3,493.9],gap:.15,rise:.22,long:1.8,loud:.3,cut:1300})
      heartUnder(k,v,{beats:[0,.78,1.5],loud:.36,dull:210})
    }},
    {no:8,name:'Расцвет и сердце',says:'сердце слышнее и чуть медленнее, расцвет ниже',seconds:3.3,make(k){
      const v=hall(k,2.3,{dark:2100,seed:127})
      petals(k,v,{notes:[185,220,277.2,370,415.3],gap:.2,rise:.3,long:2,loud:.27,cut:1100})
      heartUnder(k,v,{beats:[0,.9,1.75],loud:.56,dull:250})
    }}
  ]},
  budding:{name:'Почкование',light:true,variants:[
    {no:4,name:'Две, четыре, восемь',says:'третий, но пузырьки ниже, круглее и в мягком зале',seconds:2.3,make(k){
      const v=hall(k,1.7,{dark:2600,seed:109}),r=k.seeded(47)
      let at=0
      for(const [n,f,span] of [[1,196,.2],[2,247,.21],[4,294,.24],[8,370,.4]]){
        for(let i=0;i<n;i++)bubble(k,v,{at:at+span*.85*i/n+.012*r(),from:f*(1+.2*(r()-.5)),loud:.62/n**.42,side:n>1?1.7*i/(n-1)-.85:0,long:.2})
        at+=span+.02
      }
    }},
    {no:7,name:'Раз, два, четыре, восемь',says:'пузырьки чётко лопаются, каждый раз их вдвое больше',seconds:2,make(k){
      const v=hall(k,.7,{dark:3000,seed:137})
      doubling(k,v,{start:430,rise:1.24,gaps:[.3,.3,.32,.34],wave:[0,.5,.62,.72],loud:.9,snap:.5,loose:.006,seed:138})
    }},
    {no:8,name:'Мягкие пузыри',says:'те же удвоения, пузыри крупнее, круглее и тише щёлкают',seconds:2.4,make(k){
      const v=hall(k,1.3,{dark:2300,seed:147})
      doubling(k,v,{start:290,rise:1.2,gaps:[.34,.34,.36,.4],wave:[0,.5,.66,.8],loud:.95,snap:.16,loose:.014,seed:148})
    }},
    {no:9,name:'Пена',says:'удвоения идут дальше, до шестнадцати, и рассыпаются в пену',seconds:2.5,make(k){
      const v=hall(k,1,{dark:3400,seed:157}),r=k.seeded(159)
      doubling(k,v,{start:340,rise:1.24,gaps:[.27,.26,.26,.27,.3],wave:[0,.5,.66,.78,.95],loud:.9,snap:.32,loose:.012,seed:158})
      for(let i=0;i<46;i++){const x=i/45;pop(k,v,{at:1.38+.85*x**1.3+.02*r(),f:900+900*r(),loud:.17*(1-x)**1.2+.01,snap:.5,side:1.8*r()-.9})}
    }},
    {no:10,name:'Под водой',says:'глубокие пузыри лопаются у поверхности, самый мягкий',seconds:2.6,make(k){
      const v=hall(k,1.6,{dark:1500,seed:167}),deep=k.filter('lowpass',1100,.5);into(k,deep,v,.2,.9)
      doubling({...k,out:deep},null,{start:210,rise:1.2,gaps:[.36,.36,.38,.44],wave:[0,.5,.68,.84],loud:1,snap:.1,loose:.02,seed:168})
    }}
  ]},
  phobia:{name:'Биофобия',light:true,variants:[
    {no:8,name:'Силовое поле',says:'низкие волны давят наружу: вум, вум, вум',seconds:2.6,make(k){
      const v=hall(k,1.2,{dark:1700,seed:712})
      const beat=throb(k,v,{times:[0,.36,.72,1.08,1.44,1.8],length:.34,rise:.3,fade:.86,room:.35})
      dread({...k,out:beat},null,{at:0,seconds:2.3,base:98,loud:.62,cut:1500})
      k.chain(k.tone('sine',[[0,62],[2.3,48]],2.3),k.level(.5),beat)
    }},
    {no:9,name:'Прочь',says:'толчки воздуха всё чаще, каждый отгоняет сильнее',seconds:2.4,make(k){
      const v=hall(k,1.2,{dark:2000,seed:713}),times=[0,.42,.76,1.03,1.25,1.43]
      const beat=throb(k,v,{times,length:.3,rise:.16,fade:1.07,room:.4})
      dread({...k,out:beat},null,{at:0,seconds:2,base:87,loud:.5,cut:1200})
      const air=k.noise(2,{colour:'pink',seed:714}),wide=k.filter('lowpass',500,.8)
      for(const [i,t] of times.entries()){wide.frequency.setValueAtTime(1500+130*i,t+.02);wide.frequency.exponentialRampToValueAtTime(260,t+.29)}
      k.chain(air,wide,k.level(1.1),beat)
    }},
    {no:10,name:'Два удара страха',says:'медленный двойной пульс в темноте, самый тяжёлый',seconds:2.8,make(k){
      const v=hall(k,1.8,{dark:1400,seed:715})
      const beat=throb(k,v,{times:[0,.24,.92,1.16,1.84,2.08],length:.36,rise:.2,fade:.93,room:.5,weights:[1,.62,1,.62,1,.62]})
      dread({...k,out:beat},null,{at:0,seconds:2.6,base:73,loud:.62,cut:1050})
      k.chain(k.tone('triangle',[[0,55],[2.6,46]],2.6),k.level(.55),beat)
    }},
    {no:11,name:'Дрожь',says:'пульс учащается до дрожи и гаснет',seconds:2.6,make(k){
      const v=hall(k,1.5,{dark:2000,seed:716}),times=[];let t=0,gap=.3
      while(t<1.85){times.push(t);t+=gap;gap=Math.max(.085,gap*.86)}
      const beat=throb(k,v,{times,length:.2,rise:.35,fade:1,room:.4,swell:true})
      dread({...k,out:beat},null,{at:0,seconds:2.2,base:110,loud:.56,cut:1300})
    }}
  ]}
}
