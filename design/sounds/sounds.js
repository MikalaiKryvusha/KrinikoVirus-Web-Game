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

// The body of the fifth bomb, the one the owner tolerates, without its bells.
function warhead(k,room,loud=1,at=0){
  into(k,k.chain(k.noise(.03,{seed:2,at}),k.level([[0,1.6*loud],[.03,.0001]],at)),room,.5)
  into(k,burst(k,{colour:'brown',seconds:3,cut:[[0,3800],[.2,900],[1.2,260],[3,70]],loud:[[0,.0001],[.006,2.6*loud],[.25,1.7*loud],[1.2,.6*loud],[3,.0001]],seed:19,at}),room,.8)
  into(k,burst(k,{seconds:.8,cut:[[0,9000],[.8,300]],loud:[[0,.0001],[.004,.95*loud],[.8,.0001]],seed:20,at}),room,.6)
  into(k,blow(k,92,23,.9,1.7*loud,2.6,at),room,.1)
}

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
function planted(k,room,at,loud){
  into(k,burst(k,{seconds:.13,cut:[[0,1700],[.13,260]],loud:[[0,.0001],[.003,1.7*loud],[.13,.0001]],seed:71,at}),room,.35)
  into(k,k.chain(k.tone('triangle',[[0,210],[.05,118],[.22,84]],.24,at),k.level([[0,.0001],[.004,1.05*loud],[.24,.0001]],at),k.drive(2.4)),room,.2)
}

// Caffeine and Autophagy, second attempt after 29 December 2026, 20:13. The
// turbine and the current of the first one were interesting, its little tunes
// and the cartoon gulps were not. One beat of a heart, audible on a tablet:
const pulse=(k,at,loud)=>k.chain(k.tone('triangle',[[0,150],[.04,86],[.2,50]],.24,at),k.level([[0,.0001],[.006,1.25*loud],[.07,.75*loud],[.24,.0001]],at),k.drive(3),k.filter('lowpass',900))
// Electric arcs, dry and restless.
function arc(k,room,at,seconds,loud,density,seed){
  into(k,k.chain(k.sparks(seconds,density,{seed,at}),k.filter('bandpass',2100,.6),k.level([[0,loud],[seconds,.1*loud]],at)),room,.25,.8)
}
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
function realBlast(k,room,{charges,crack,air,rumble:low,tail,cut,seed,hot,late=0,punch=1}){
  // The strike towers over the rest by about ten decibels, only it overloads.
  const strike=k.chain(k.level(1),k.drive(hot),k.level(1.9*punch)),body=k.chain(k.level(.8),k.drive(1.5))
  into(k,strike,room,.35,1);into(k,body,room,.45,.62)
  const blows=k.level(1.5),hits=k.level(1);k.chain(blows,strike);k.chain(hits,strike)
  k.chain(k.pressure(charges,{seconds:.7,rough:.8,seed}),blows)
  // Every charge shakes the ground for a moment, noise and no tone.
  for(const [t,v,length] of charges){
    k.chain(k.noise(.05,{seed:seed+Math.round(t*1000),at:t}),k.filter('highpass',900),k.level([[0,crack*v],[.008,.35*crack*v],[.05,.0001]],t),hits)
    k.chain(k.noise(.3,{colour:'brown',seed:seed+500+Math.round(t*1000),at:t}),k.filter('lowpass',420,.4),k.level([[0,.0001],[.004,3.6*v],[.03+1.5*length,2.2*v],[.3,.0001]],t),hits)
    k.chain(k.noise(.16,{colour:'pink',seed:seed+900+Math.round(t*1000),at:t}),k.filter('bandpass',700,.3),k.level([[0,.0001],[.003,1.7*v*air],[.04,.8*v*air],[.16,.0001]],t),hits)
  }
  // Air torn apart, the middle of the spectrum, gone within half a second.
  k.chain(k.boil(1.4,{seed:seed+1,pace:22,depth:.9}),k.filter('bandpass',480,.35),k.filter('lowpass',cut),k.level([[0,.0001],[.01,1.3*air],[late+.16,.75*air],[late+.5,.2*air],[1.4,.0001]]),body)
  // The ground takes over and carries the rest away.
  k.chain(k.boil(tail,{colour:'brown',seed:seed+2,pace:6,depth:.95}),k.filter('lowpass',260,.4),k.filter('highpass',28),k.level([[0,.0001],[.03,2.6*low],[late+.4,1.25*low],[.4*tail,.42*low],[.7*tail,.13*low],[tail,.0001]]),body)
  k.chain(k.boil(tail,{seed:seed+3,pace:8,depth:1}),k.filter('lowpass',620,.4),k.level([[0,.0001],[.03,.6*low],[late+.4,.3*low],[.45*tail,.09*low],[tail,.0001]]),body)
}
// Clods and splinters rain down, each a short dull knock, fewer and fewer.
function debris(k,room,{from,to,count,loud,seed}){
  const r=k.seeded(seed)
  for(let i=0;i<count;i++){
    const at=from+(to-from)*r()**1.6,d=.03+.07*r(),f=180+900*r()*r()
    into(k,k.chain(k.noise(d,{colour:'pink',seed:seed*7+i,at}),k.filter('bandpass',f,.7),k.level([[0,.0001],[.003,loud*(.3+.9*r()**2)*(1-.6*(at-from)/(to-from))],[d,.0001]],at),k.side(1.8*r()-.9)),room,.45)
  }
}

export const sounds={
  biobomb:{name:'БиоБомба',film:'biobomb-1',variants:[
    {no:5,name:'Тяжёлая боеголовка',says:'прежний пятый без колоколов в конце',seconds:4.2,make(k){
      const v=hall(k,3.8,{dark:1500,seed:25})
      warhead(k,v)
    }},
    {no:10,name:'Фугас рядом',says:'хлёсткий удар, перегруженный рёв, сыплются комья',seconds:4.6,make(k){
      const v=hall(k,3.6,{dark:900,seed:401})
      realBlast(k,v,{charges:[[0,1,.012],[.006,.7,.021],[.019,.55,.034]],crack:1.2,air:1.1,rumble:1.15,tail:3.4,cut:2600,seed:402,hot:3.4})
      debris(k,v,{from:.5,to:3.2,count:26,loud:.5,seed:403})
    }},
    {no:11,name:'Огненный шар',says:'мягче на входе: пламя вспухает, ревёт и опадает',seconds:4.6,make(k){
      const v=hall(k,3.4,{dark:800,seed:411})
      realBlast(k,v,{charges:[[0,.6,.03],[.03,.8,.045],[.07,.5,.06]],crack:.35,air:.7,rumble:1,tail:3,cut:1700,seed:412,hot:2,punch:.62})
      const flame=k.boil(3.6,{colour:'pink',seed:413,pace:7,depth:1.05})
      into(k,k.chain(flame,k.filter('lowpass',[[0,900],[.35,2100],[1.4,900],[3.6,160]],.5),k.filter('highpass',70),k.level([[0,.0001],[.16,1.35],[.8,.55],[2,.16],[3.6,.0001]]),k.drive(1.5)),v,.35)
    }},
    {no:12,name:'Взрыв вдалеке',says:'глухо и тяжело, как из-за холма, долгий раскат',seconds:5.4,make(k){
      const v=hall(k,5,{dark:520,seed:421})
      const far=k.filter('lowpass',[[0,1100],[.5,620],[4.6,150]],.5);into(k,far,v,.7,.9)
      realBlast({...k,out:far},null,{charges:[[0,.8,.028],[.022,.7,.05],[.075,.5,.07]],crack:.25,air:.6,rumble:1.6,tail:4.6,cut:900,seed:422,hot:1.7,punch:.8})
    }},
    {no:13,name:'Цепной подрыв',says:'несколько зарядов подряд сливаются в один рёв',seconds:5,make(k){
      const v=hall(k,3.8,{dark:850,seed:431})
      const charges=[[0,.75,.011],[.055,.6,.016],[.098,.85,.014],[.17,1,.024],[.182,.8,.04]]
      realBlast(k,v,{charges,crack:.9,air:1.1,rumble:1.25,tail:3.8,cut:2200,seed:432,hot:3,late:.17})
      debris(k,v,{from:.7,to:3.6,count:20,loud:.42,seed:433})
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
    {no:5,name:'Лавина щитов',says:'щиты поднимаются ряд за рядом, слева направо',seconds:1.9,make(k){
      const v=hall(k,.9,{dark:2600,seed:85}),r=k.seeded(35)
      armour(k,v,0,.8,22,2.4,42)
      for(let i=0;i<24;i++){
        const at=.05+.72*(i/23)**.9+.025*r()
        into(k,k.chain(k.clank({seed:400+i,at,weight:1+.5*r(),fade:.11+.05*r()}),k.level(.32+.014*i),k.side(-.9+1.8*i/23)),v,.3)
      }
      ranks(k,v,{at:.84,spread:.05,count:16,seed:440,weight:1.35,fade:.18})
      planted(k,v,.85,1)
    }},
    {no:6,name:'Удары в щиты',says:'армия дважды бьёт в щиты: бум, бум',seconds:1.7,make(k){
      const v=hall(k,1,{dark:2200,seed:86})
      for(const [at,loud] of [[.02,.8],[.42,1.1]]){
        ranks(k,v,{at,spread:.06,count:20,seed:at?520:500,weight:1.7,fade:.13,loud:.75*loud,bright:.5})
        planted(k,v,at+.012,1.15*loud)
      }
    }},
    {no:7,name:'Тяжёлый щит',says:'один огромный щит вытягивают и вонзают в землю',seconds:1.6,make(k){
      const v=hall(k,1,{dark:2300,seed:87})
      // The edge scrapes out of its strap, rough and short.
      into(k,k.chain(k.noise(.19,{seed:61}),k.filter('bandpass',[[0,1300],[.19,3800]],1.4),k.level([[0,2.4],[.17,5],[.19,.0001]])),v,.25,.6)
      into(k,k.chain(k.sparks(.18,[[0,500],[.18,1100]],{seed:62}),k.filter('bandpass',2600,1),k.level([[0,1.6],[.18,3]])),v,.2,.5)
      for(const [seed,weight,loud] of [[561,2.6,1],[562,1.9,.7],[563,3.2,.8]])into(k,k.chain(k.clank({seed,at:.2,weight,fade:.26,bright:.6}),k.level(loud)),v,.35)
      planted(k,v,.2,1.5)
      armour(k,v,.27,.4,9,3,43)
    }}
  ]},
  rush:{name:'Кофеин',light:true,variants:[
    {no:4,name:'Впрыск',says:'толчок сердца, разряд, турбина рвётся вверх',seconds:1.9,make(k){
      const v=hall(k,1.1,{dark:2600,seed:188})
      into(k,pulse(k,0,1.1),v,.2)
      arc(k,v,.07,.7,.75,[[0,520],[.25,260],[.7,20]],241)
      turbine(k,v,{at:.1,seconds:1.55,from:52,to:236,loud:.5,cut:3000,peak:.62})
    }},
    {no:5,name:'Ток по венам',says:'гул набирает силу, удары сердца всё чаще',seconds:2.1,make(k){
      const v=hall(k,1.1,{dark:2400,seed:189})
      for(const [at,loud] of [[0,.8],[.42,.9],[.72,1],[.93,1.1],[1.07,1.25]])into(k,pulse(k,at,loud),v,.2)
      // Mains hum, torn by the current, opens up towards the last beat.
      const torn=k.level(1),r=k.seeded(77);torn.gain.setValueAtTime(.4,0)
      for(let t=.03;t<1.9;t+=.028+.03*r())torn.gain.linearRampToValueAtTime(.35+.65*r(),t)
      for(const [d,side] of [[1,-.35],[1.006,.35],[2.003,0]])into(k,k.chain(k.tone('sawtooth',[[0,52*d],[1.08,98*d],[1.9,74*d]],1.9),k.filter('lowpass',[[0,260],[1.08,2300],[1.9,240]],2.2),torn,k.level([[0,.0001],[.1,.18],[1.08,.4],[1.9,.0001]]),k.drive(1.8),k.side(side)),v,.25,.8)
      arc(k,v,.75,.75,.6,[[0,60],[.33,620],[.75,20]],242)
    }},
    {no:6,name:'Форсаж',says:'тяжёлый двигатель выходит на полную тягу',seconds:2.2,make(k){
      const v=hall(k,1.3,{dark:2200,seed:190})
      turbine(k,v,{at:0,seconds:1.95,from:38,to:150,loud:.62,cut:2300,peak:.8})
      into(k,k.chain(k.noise(1.6,{colour:'pink',seed:63,at:.35}),k.filter('lowpass',[[0,500],[.42,2600],[1.6,220]],.8,.35),k.level([[0,.0001],[.42,1.3],[.8,.7],[1.6,.0001]],.35)),v,.35)
      into(k,blow(k,96,40,.3,1.1,.8,.72),v,.2)
      arc(k,v,.7,.45,.4,[[0,500],[.45,30]],243)
    }},
    {no:7,name:'Накопитель',says:'заряд стягивается и бьёт коротким выбросом',seconds:1.7,make(k){
      const v=hall(k,1.2,{dark:2600,seed:192}),hit=.55
      for(const [d,side] of [[1,-.5],[1.02,.5],[1.5,0]])into(k,k.chain(k.tone('sawtooth',[[0,90*d],[hit,520*d]],hit),k.filter('bandpass',[[0,400],[hit,2100]],1.4),k.level([[0,.06],[hit-.02,.6],[hit,.0001]]),k.side(side)),v,.2)
      arc(k,v,.12,.43,.55,[[0,40],[.43,900]],244)
      into(k,blow(k,150,44,.16,1.4,.7,hit),v,.25)
      into(k,burst(k,{colour:'pink',seconds:1,cut:[[0,6500],[.2,1500],[1,180]],loud:[[0,.0001],[.004,1.6],[.2,.7],[1,.0001]],seed:64,at:hit}),v,.4)
    }}
  ]},
  reserve:{name:'Аутофагия',light:true,variants:[
    {no:4,name:'Поглощение',says:'клетка втягивает и глухо смыкается, внутри теплеет',seconds:2.1,make(k){
      const v=hall(k,1.2,{dark:1700,seed:195}),shut=.46
      into(k,k.chain(k.noise(shut,{colour:'pink',seed:65}),k.filter('lowpass',[[0,1900],[shut,260]],3.5),k.level([[0,.12],[shut-.03,2],[shut,.0001]])),v,.2)
      into(k,k.chain(k.tone('sawtooth',[[0,190],[shut,62]],shut),k.filter('lowpass',[[0,900],[shut,300]],2),k.level([[0,.1],[shut-.03,.6],[shut,.0001]])),v,.2)
      into(k,blow(k,128,46,.12,1.3,.5,shut),v,.3)
      into(k,burst(k,{seconds:.12,cut:[[0,1200],[.12,200]],loud:[[0,1],[.12,.0001]],seed:66,at:shut}),v,.3)
      warmth(k,v,shut+.05,1.5,.34)
    }},
    {no:5,name:'Тёплая волна',says:'низкое сытое тепло накатывает и уходит',seconds:2.4,make(k){
      const v=hall(k,1.5,{dark:1800,seed:196})
      into(k,pulse(k,0,.9),v,.25)
      warmth(k,v,.03,2.2,.6)
      into(k,k.chain(k.noise(2,{colour:'pink',seed:67}),k.filter('lowpass',[[0,240],[.7,900],[2,180]],.8),k.level([[0,.0001],[.65,.42],[2,.0001]])),v,.4)
    }},
    {no:6,name:'Утроба',says:'глубокое живое бурление, без мультяшных глотков',seconds:2.3,make(k){
      const v=hall(k,1.1,{dark:1700,seed:197}),r=k.seeded(97),wander=(low,high)=>{const p=[];for(let t=0;t<2;t+=.05+.09*r())p.push([t,low+(high-low)*r()]);return p}
      into(k,k.chain(k.throat({seconds:1.9,seed:221,rough:.7,skip:.3,breath:.5,pitch:[[0,34],[.5,52],[1.2,41],[1.9,28]],loud:[[0,0],[.2,.9],[.7,1],[1.3,.7],[1.9,0]],
        vowels:[{freq:wander(170,520),width:55,strength:1},{freq:wander(420,980),width:80,strength:.55}]}),k.drive(1.7),k.filter('lowpass',1500)),v,.3)
      warmth(k,v,.5,1.7,.26)
    }},
    {no:7,name:'Второе дыхание',says:'глубокий вдох и ровный сильный удар сердца',seconds:2.4,make(k){
      const v=hall(k,1.3,{dark:2000,seed:198})
      into(k,k.throat({seconds:.85,seed:231,rough:.1,skip:0,breath:1.3,pitch:[[0,46],[.85,58]],loud:[[0,0],[.6,.8],[.78,.55],[.85,0]],vowels:[{freq:[[0,320],[.7,620]],width:150,strength:1},{freq:[[0,850],[.7,1350]],width:220,strength:.55}]}),v,.35)
      for(const [at,loud] of [[.86,1.2],[1.08,.8]])into(k,pulse(k,at,loud),v,.3)
      warmth(k,v,.88,1.45,.36)
    }}
  ]},
  fertility:{name:'Стимулятор',light:true,variants:[
    {no:4,name:'Два сердца',says:'второй без нот: только стук, он учащается и стихает',seconds:2,make(k){
      const v=hall(k,1.1,{dark:2000,seed:105})
      for(const [at,loud] of [[0,1],[.17,.68],[.56,1.1],[.71,.75],[1,1.2],[1.13,.8]])into(k,pulse(k,at,.85*loud),v,.28)
      into(k,k.chain(k.noise(1.9,{colour:'pink',seed:69}),k.filter('lowpass',[[0,300],[1.05,1000],[1.9,220]],.8),k.level([[0,.02],[1.05,.34],[1.9,.0001]])),v,.4)
    }},
    {no:5,name:'Сердце и вздох',says:'стук учащается и переходит в тёплый выдох',seconds:2.4,make(k){
      const v=hall(k,1.5,{dark:2700,seed:125})
      for(const [at,loud] of [[0,1],[.16,.68],[.5,1.1],[.64,.75]])into(k,pulse(k,at,.8*loud),v,.28)
      into(k,k.throat({seconds:1.5,at:.72,seed:341,rough:.04,skip:0,breath:2.2,pitch:[[0,188],[.35,214],[1.5,150]],loud:[[0,0],[.28,.55],[.7,.4],[1.5,0]],
        vowels:[{freq:[[0,520],[.4,760],[1.5,470]],width:150,strength:.8},{freq:[[0,1050],[.4,1220],[1.5,960]],width:190,strength:.55},{freq:[[0,2600],[1.5,2400]],width:320,strength:.16}]}),v,.65,.8)
    }},
    {no:6,name:'Нежный расцвет',says:'третий, но ниже, без щипков, звуки плавно наплывают',seconds:2.8,make(k){
      const v=hall(k,2.1,{dark:2400,seed:106})
      petals(k,v,{notes:[220,277.2,329.6,415.3,493.9],gap:.15,rise:.22,long:1.7,loud:.3,cut:1300})
    }},
    {no:7,name:'Шёлк',says:'самый тихий и воздушный, как тёплое дыхание',seconds:2.9,make(k){
      const v=hall(k,2.2,{dark:2100,seed:126})
      petals(k,v,{notes:[138.6,207.7,277.2,329.6],gap:.24,rise:.38,long:1.9,loud:.24,cut:950})
      into(k,k.chain(k.noise(2.5,{colour:'pink',seed:70}),k.filter('bandpass',[[0,420],[1,980],[2.5,380]],.9),k.level([[0,.05],[.95,.6],[2.5,.0001]])),v,.6)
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
    {no:5,name:'Расхождение',says:'каждая капля плавно расходится на две, влево и вправо',seconds:2.4,make(k){
      const v=hall(k,1.8,{dark:2500,seed:117})
      ;[[0,220,.9],[.36,277,.72],[.68,330,.6]].forEach(([at,f,loud])=>{
        for(const s of [-1,1])for(const [d,l] of [[1,1],[2.01,.16]]){
          const pan=k.ctx.createStereoPanner(),o=k.tone('sine',[[0,f*d*.8],[.05,f*d],[.16,f*d],[.75,f*d*(s>0?1.18:.86)]],.8,at)
          pan.pan.setValueAtTime(0,at+.12);pan.pan.linearRampToValueAtTime(.85*s,at+.6)
          into(k,k.chain(o,k.level([[0,.0001],[.03,.34*l*loud],[.2,.24*l*loud],[.8,.0001]],at),pan),v,.6)
        }
      })
    }},
    {no:6,name:'Новая жизнь',says:'тёплая глубина, из которой всплывает облако капель',seconds:2.6,make(k){
      const v=hall(k,1.9,{dark:2700,seed:118}),r=k.seeded(57)
      warmth(k,v,0,2.1,.26)
      for(let i=0;i<26;i++){const x=i/25;bubble(k,v,{at:.06+1.25*x**.72+.03*r(),from:190+260*x*r()+60*r(),loud:.34*(1-.35*x),side:1.8*r()-.9,long:.15+.08*r()})}
    }}
  ]},
  phobia:{name:'Биофобия',light:true,variants:[
    {no:4,name:'Тревога из глубины',says:'второй, но низкий и мягкий, созвучие медленно сползает',seconds:2.7,make(k){
      const v=hall(k,2.1,{dark:1700,seed:112})
      dread(k,v,{at:0,seconds:2.2,base:116,loud:.42,cut:1150})
      into(k,k.chain(k.tone('sine',[[0,58],[2,41]],2),k.level([[0,.0001],[.3,.4],[2,.0001]])),v,.2)
    }},
    {no:5,name:'Шёпот',says:'созвучие едва слышно, вокруг шепчут голоса',seconds:2.8,make(k){
      const v=hall(k,1.9,{dark:3000,seed:119}),r=k.seeded(67)
      dread(k,v,{at:0,seconds:2.3,base:104,loud:.24,cut:900})
      for(let i=0;i<7;i++){
        // Breath alone, the mouth keeps changing its shape as in words.
        const at=.02+.2*i+.06*r(),n=.55+.35*r(),shape=(low,high)=>{const p=[];for(let t=0;t<=n;t+=.06+.05*r())p.push([t,low+(high-low)*r()]);return p},gate=[[0,0]]
        for(let t=.05;t<n-.1;t+=.07+.08*r())gate.push([t,r()<.25?.12:.5+.5*r()])
        gate.push([n,0])
        into(k,k.chain(k.throat({seconds:n,seed:300+i,rough:0,skip:1,breath:2.4,pitch:[[0,60],[n,50]],loud:gate,vowels:[{freq:shape(420,900),width:130,strength:.5},{freq:shape(1100,2300),width:190,strength:.9},{freq:shape(2700,3900),width:320,strength:.5}]}),k.filter('highpass',500),k.level(.9),k.side(i%2?.85-.1*i:-.85+.1*i)),v,.5)
      }
    }},
    {no:6,name:'Оно рядом',says:'стон из темноты, тишина и один глухой удар',seconds:2.7,make(k){
      const v=hall(k,1.9,{dark:1900,seed:120})
      for(const [p,side,seed] of [[1,-.5,321],[1.062,.5,322],[1.41,0,323]])into(k,k.chain(k.throat({seconds:1.35,seed,rough:.16,skip:.08,breath:.5,pitch:[[0,88*p],[.4,104*p],[1.35,66*p]],loud:[[0,0],[.12,.45],[.75,1],[1.25,.5],[1.35,0]],
        vowels:[{freq:[[0,280],[.7,430],[1.35,260]],width:90,strength:1},{freq:[[0,640],[.7,860],[1.35,600]],width:130,strength:.5},{freq:[[0,2200],[1.35,1900]],width:260,strength:.1}]}),k.level(.6),k.side(side)),v,.6)
      into(k,pulse(k,1.62,1.25),v,.5)
    }},
    {no:7,name:'Холод по спине',says:'созвучие нарастает, дрожит и гаснет на вдохе',seconds:2.5,make(k){
      const v=hall(k,1.8,{dark:2300,seed:121}),shiver=k.level(1),r=k.seeded(87)
      shiver.gain.setValueAtTime(.8,0)
      for(let t=.05;t<2;t+=.055+.02*r())shiver.gain.linearRampToValueAtTime(.55+.45*r(),t)
      into(k,shiver,v,.5)
      dread({...k,out:shiver},null,{at:0,seconds:2,base:174,loud:.34,cut:1500})
      into(k,k.chain(k.noise(1.9,{colour:'pink',seed:68}),k.filter('bandpass',[[0,500],[1.2,1700],[1.9,700]],1.8),k.level([[0,.02],[1.25,.5],[1.9,.0001]])),v,.5)
    }}
  ]}
}
