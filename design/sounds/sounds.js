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

// Immunity, invented anew on 29 December 2026, 21:11. Bells, wood and iron are
// all out. What the player sees is a blue sphere of force, so energy gathers
// from both sides and closes over the colony. `close` is the moment it shuts.
function field(k,room,{base,seconds,close,loud,cut,wide,seed,steep=false}){
  const r=k.seeded(seed)
  for(const [d,l] of [[1,1],[1.0045,1],[1.5,.55],[2.003,.5],[3.007,.2],[.5,.8]])for(const s of [-1,1]){
    const pan=k.ctx.createStereoPanner(),off=1+.003*(r()-.5)
    pan.pan.setValueAtTime(.95*s*wide,0);pan.pan.linearRampToValueAtTime(.18*s,close)
    into(k,k.chain(k.tone('sawtooth',[[0,base*d*off*(steep?.7:.84)],[close,base*d*off],[seconds,base*d*off]],seconds),k.filter('lowpass',[[0,steep?600:190],[.9*close,cut],[close+.25,.42*cut],[seconds,170]],1.5),k.level([[0,.0001],[steep?Math.min(.014,.4*close):.03,(steep?.42:.22)*loud*l],[close,loud*l*.6],[close+.3,.38*loud*l],[seconds,.0001]]),pan),room,.4)
  }
}
// Immunity 12 with a steep front, asked for on 29 December 2026, 21:41.
function dome(k,close){
  const v=hall(k,1.7,{dark:2400,seed:901}),peak=close*.95,seconds=1.6+close
  field(k,v,{base:82,seconds,close,loud:.44,cut:2300,wide:1,seed:902,steep:true})
  into(k,k.chain(k.noise(.55+close,{colour:'pink',seed:903}),k.filter('lowpass',[[0,700],[peak,1700],[.55+close,240]],1.1),k.level([[0,.0001],[Math.min(.012,.4*peak),.45],[peak,.85],[.55+close,.0001]])),v,.4)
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

// Single clean tones that open one after another and never rub against each
// other. Two close copies beat, a small speaker turns that into a rattle.
function bloom(k,room,{at=0,notes,gap,rise,long,loud}){
  notes.forEach((f,i)=>{
    const t=at+gap*i
    for(const [d,l] of [[1,1],[2,.12]])into(k,k.chain(k.tone('sine',f*d,long,t),k.level([[0,.0001],[.04,.12*loud*l],[rise,loud*l],[.55*long,.45*loud*l],[long,.0001]],t),k.side(i%2?.45:-.45)),room,.7)
  })
}
// A warm heart that the speaker of a tablet can play. Its body lies between
// 90 and 400 Hz, a deeper one only makes the membrane flap.
function heart(k,room,{beats,loud}){
  for(const at of beats)for(const [late,share,f] of [[0,1,1],[.21,.68,1.16]]){
    const t=at+late
    into(k,k.chain(k.tone('triangle',[[0,158*f],[.07,112*f],[.3,92*f]],.32,t),k.level([[0,.0001],[.018,loud*share],[.1,.55*loud*share],[.32,.0001]],t),k.drive(2.6),k.filter('lowpass',620,.5)),room,.22)
  }
}
// The two last beats of Biophobia 10, which the owner called very beautiful on
// 29 December 2026, 21:15. Each is performed alone by the original recipe and
// then played like an instrument, [moment, which of the two, pitch].
async function tune(k,{speed,score}){
  const ten=sounds.phobia.variants.find(v=>v.no===10),notes=[]
  for(const [time,weight] of [[1.84,1],[2.08,.62]])notes.push(await sample({seconds:3.4,make:w=>ten.make(w,[time],[weight])}))
  // Lift what a small speaker can play, the two sounds are known by it.
  const longest=1.5,lift=k.filter('highshelf',240,.7);lift.gain.value=11
  lift.connect(k.out)
  for(const [at,which,pitch] of score){
    const s=k.ctx.createBufferSource(),from=[1.84,2.08][which]
    s.buffer=notes[which];s.playbackRate.value=speed*pitch;s.start(at,from,longest)
    k.chain(s,k.level([[0,which?1.6:1],[.7*longest/pitch/speed,which?1.6:1],[longest/pitch/speed,.0001]],at),lift)
  }
}

export const sounds={
  biobomb:{name:'БиоБомба',film:'biobomb-1',variants:[
    {no:11,name:'Огненный шар',says:'пламя вспухает, ревёт и опадает',seconds:4.6,make(k){
      const v=hall(k,3.4,{dark:800,seed:411})
      realBlast(k,v,{charges:[[0,.6,.03],[.03,.8,.045],[.07,.5,.06]],crack:.35,air:.7,rumble:1,tail:3,cut:1700,seed:412,hot:2,punch:.62})
      into(k,k.chain(k.boil(3.6,{colour:'pink',seed:413,pace:7,depth:1.05}),k.filter('lowpass',[[0,900],[.35,2100],[1.4,900],[3.6,160]],.5),k.filter('highpass',70),k.level([[0,.0001],[.16,1.35],[.8,.55],[2,.16],[3.6,.0001]]),k.drive(1.5)),v,.35)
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
    {no:12,name:'Купол',says:'энергия сходится с двух сторон и смыкается над колонией',seconds:2.4,make(k){
      const v=hall(k,1.7,{dark:2400,seed:901})
      field(k,v,{base:82,seconds:2.2,close:.62,loud:.44,cut:2300,wide:1,seed:902})
      into(k,k.chain(k.noise(1.1,{colour:'pink',seed:903}),k.filter('lowpass',[[0,320],[.6,1500],[1.1,260]],1.2),k.level([[0,.05],[.58,.8],[1.1,.0001]])),v,.4)
    }},
    {no:16,name:'Купол, быстрый',says:'тот же купол, смыкается за 0,2 секунды',seconds:2.1,make(k){dome(k,.2)}},
    {no:17,name:'Купол, очень быстрый',says:'смыкается за 0,11 секунды, начало почти ударное',seconds:2,make(k){dome(k,.11)}},
    {no:18,name:'Купол, мгновенный',says:'сразу в полную силу, дальше ровно гаснет',seconds:1.9,make(k){dome(k,.045)}}
  ]},
  rush:{name:'Кофеин',light:true,variants:[
    {no:4,name:'Впрыск',says:'прежний, ничего не изменено: чистая турбина рвётся вверх и плавно отпускает',seconds:1.9,make(k){
      const v=hall(k,1.1,{dark:2600,seed:188})
      turbine(k,v,{at:0,seconds:1.75,from:56,to:236,loud:.5,cut:2600,peak:.55})
    }},
    {no:6,name:'Форсаж',says:'прежний, ничего не изменено: один тяжёлый двигатель выходит на полную тягу',seconds:2.3,make(k){
      const v=hall(k,1.3,{dark:2100,seed:190})
      turbine(k,v,{at:0,seconds:2.05,from:41,to:150,loud:.62,cut:2000,peak:.6})
    }},
    // The same engines. Only the way up is shorter, the tone, the brightness and
    // the way down stay. 0.96 and 1.23 seconds before.
    {no:12,name:'Впрыск, быстрый взлёт',says:'тот же четвёртый, на оборотах уже через 0,3 секунды',seconds:1.35,make(k){
      const v=hall(k,1.1,{dark:2600,seed:188});turbine(k,v,{at:0,seconds:.3+.79,from:56,to:236,loud:.5,cut:2600,peak:.3/(.3+.79)})
    }},
    {no:13,name:'Форсаж, быстрый взлёт',says:'тот же шестой, на полной тяге через 0,4 секунды',seconds:1.6,make(k){
      const v=hall(k,1.3,{dark:2100,seed:190});turbine(k,v,{at:0,seconds:.4+.82,from:41,to:150,loud:.62,cut:2000,peak:.4/(.4+.82)})
    }},
    {no:14,name:'Форсаж, рывок',says:'тот же шестой, на полной тяге через 0,2 секунды',seconds:1.4,make(k){
      const v=hall(k,1.3,{dark:2100,seed:190});turbine(k,v,{at:0,seconds:.2+.82,from:41,to:150,loud:.62,cut:2000,peak:.2/(.2+.82)})
    }}
  ]},
  reserve:{name:'Аутофагия',light:true,variants:[
    {no:5,name:'Тёплая волна',says:'тот же пятый, удар в начале глубже и мягче',seconds:2.4,make(k){
      const v=hall(k,1.5,{dark:1800,seed:196})
      into(k,depth(k,{from:84,to:42,rise:.05,length:.55,loud:.42,dull:230}),v,.35)
      swellOfWarmth(k,v)
    }}
  ]},
  fertility:{name:'Стимулятор',light:true,variants:[
    {no:9,name:'Нежный расцвет',says:'шестой: сердце слышно, звуки ровные, без дрожи и хрипа',seconds:3.2,clean:true,make(k){
      const v=hall(k,2,{dark:1900,seed:106})
      bloom(k,v,{notes:[220,277.2,329.6,415.3],gap:.26,rise:.34,long:2,loud:.2})
      heart(k,v,{beats:[0,.82,1.64],loud:.95})
    }}
  ]},
  budding:{name:'Почкование',light:true,variants:[
    {no:4,name:'Две, четыре, восемь',says:'тот же четвёртый, чистый, без хрипа',seconds:2.3,clean:true,make(k){
      const v=hall(k,1.7,{dark:2600,seed:109}),r=k.seeded(47)
      let at=0
      for(const [n,f,span] of [[1,196,.2],[2,247,.21],[4,294,.24],[8,370,.4]]){
        for(let i=0;i<n;i++)bubble(k,v,{at:at+span*.85*i/n+.012*r(),from:f*(1+.2*(r()-.5)),loud:.62/n**.42,side:n>1?1.7*i/(n-1)-.85:0,long:.2})
        at+=span+.02
      }
    }}
  ]},
  phobia:{name:'Биофобия',light:true,variants:[
    {no:10,name:'Два удара страха',says:'медленный двойной пульс в темноте, самый тяжёлый',seconds:2.8,make(k,times=[0,.24,.92,1.16,1.84,2.08],weights=[1,.62,1,.62,1,.62]){
      const v=hall(k,1.8,{dark:1400,seed:715})
      const beat=throb(k,v,{times,length:.36,rise:.2,fade:.93,room:.5,weights})
      dread({...k,out:beat},null,{at:0,seconds:2.6,base:73,loud:.62,cut:1050})
      k.chain(k.tone('triangle',[[0,55],[2.6,46]],2.6),k.level(.55),beat)
    }},
    {no:12,name:'Только они',says:'те самые два звука, чисто, дважды',seconds:3,clean:true,make(k){
      return tune(k,{speed:2.3,score:[[0,0,1],[.26,1,1],[1.05,0,1],[1.31,1,1]]})
    }},
    {no:13,name:'Зов и ответ',says:'пара вопросом вверх, пара ответом вниз',seconds:3.1,clean:true,make(k){
      return tune(k,{speed:2.3,score:[[0,0,1],[.26,1,1.189],[.92,0,1.335],[1.18,1,1.189],[1.72,1,1]]})
    }},
    {no:14,name:'Сползание',says:'мелодия шагами спускается в темноту',seconds:3.2,clean:true,make(k){
      return tune(k,{speed:2.05,score:[[0,0,2],[.28,1,1.888],[.62,0,1.587],[.9,1,1.498],[1.28,0,1.189],[1.56,1,1]]})
    }},
    {no:15,name:'Крадётся',says:'шаги подбираются ближе, последний замирает',seconds:3.1,clean:true,make(k){
      return tune(k,{speed:2.45,score:[[0,0,1],[.4,1,1.059],[.74,0,1],[1.02,1,1.059],[1.25,0,1.189],[1.44,1,1.26]]})
    }},
    {no:16,name:'Колыбельная страха',says:'самая певучая, печальная и тихая',seconds:3.4,clean:true,make(k){
      return tune(k,{speed:2.75,score:[[0,0,1.498],[.34,1,1.189],[.68,1,1],[1.12,0,1.335],[1.46,1,1.122],[1.8,1,1]]})
    }}
  ]}
}
