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
function field(k,room,{base,seconds,close,loud,cut,wide,seed}){
  const r=k.seeded(seed)
  for(const [d,l] of [[1,1],[1.0045,1],[1.5,.55],[2.003,.5],[3.007,.2],[.5,.8]])for(const s of [-1,1]){
    const pan=k.ctx.createStereoPanner(),off=1+.003*(r()-.5)
    pan.pan.setValueAtTime(.95*s*wide,0);pan.pan.linearRampToValueAtTime(.18*s,close)
    into(k,k.chain(k.tone('sawtooth',[[0,base*d*off*.84],[close,base*d*off],[seconds,base*d*off]],seconds),k.filter('lowpass',[[0,190],[.9*close,cut],[close+.25,.42*cut],[seconds,170]],1.5),k.level([[0,.0001],[.03,.22*loud*l],[close,loud*l*.6],[close+.3,.38*loud*l],[seconds,.0001]]),pan),room,.4)
  }
}
// A row of men. Everyone has a throat, a pitch and a moment of his own.
function voices(k,room,{at,seconds,count,low,high,shape,loud,open,second,breath,rough,spread,seed,share=1}){
  const r=k.seeded(seed)
  for(let i=0;i<count;i++){
    const pitch=low+(high-low)*(count>1?i/(count-1):.5),size=.93+.14*r()
    into(k,k.chain(k.throat({seconds,seed:seed+i+1,at:at+spread*r(),rough,skip:rough,breath,pitch:shape.map(([t,v])=>[t,v*pitch]),loud,
      vowels:[{freq:open.map(([t,f])=>[t,f*size]),width:85,strength:1},{freq:second.map(([t,f])=>[t,f*size]),width:110,strength:.55},{freq:[[0,2350*size],[seconds,2300*size]],width:220,strength:.12}]}),k.level(share*1.6/Math.sqrt(count)),k.side(1.7*(i+.5)/count-.85)),room,.5)
  }
}

// Caffeine and Autophagy, second attempt after 29 December 2026, 20:13. The
// turbine and the current of the first one were interesting, its little tunes
// and the cartoon gulps were not. One beat of a heart, audible on a tablet:
const pulse=(k,at,loud)=>k.chain(k.tone('triangle',[[0,150],[.04,86],[.2,50]],.24,at),k.level([[0,.0001],[.006,1.25*loud],[.07,.75*loud],[.24,.0001]],at),k.drive(3),k.filter('lowpass',900))
// An engine that leaps to full speed. The front is steep, most of the climb
// happens in the first third of `rise`, the way down is long. Nothing knocks,
// hisses or crackles, the owner wanted the bare rev, 29 December 2026, 21:12.
function rev(k,room,{at,rise,hold,fall,from,to,rest,loud,cut,settle=1}){
  const top=rise+hold,seconds=top+fall
  for(const [d,side] of [[1,-.5],[1.011,.5],[.502,0],[2.017,-.2],[2.99,.2]]){
    const share=loud*(d>1.5?.35:d<1?.8:.6)
    into(k,k.chain(k.tone('sawtooth',[[0,from*d],[.33*rise,(from+.68*(to-from))*d],[rise,to*d],[top,to*settle*d],[seconds,to*settle*rest*d]],seconds,at),
      k.filter('lowpass',[[0,.3*cut],[.6*rise,cut],[top,.62*cut],[seconds,.07*cut]],1.4,at),
      k.level([[0,.0001],[.014,share*.6],[.8*rise,share],[top,.72*share],[seconds,.0001]],at),k.side(side)),room,.22)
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
// A burst of fire without a drum in it. A smooth pressure pulse on its own is
// exactly a bass drum, the owner heard "a barrel" on 29 December 2026, 21:10.
// So the strike is nothing but noise in three wide bands that overlap, no band
// stands out and nothing swings.
function whoomp(k,{rise,crack,hit,low,mid,flame,tail,seed,punch=1}){
  const v=hall(k,tail+.4,{dark:900,seed:seed-1}),fire=k.chain(k.level(.9),k.drive(1.5)),strike=k.chain(k.level(.8),k.drive(1.2))
  // The strike keeps a way of its own, or the roar would flatten it.
  into(k,fire,v,.3,.42);into(k,strike,v,.5,1.5*punch)
  const band=(source,from,to,points,bus=fire)=>k.chain(source,k.filter('highpass',from,.5),k.filter('lowpass',to,.5),k.filter('lowpass',1.6*to,.5),k.level(points),bus)
  band(k.boil(.9,{colour:'white',seed,pace:40,depth:.6,calm:.3}),1100,7500,[[0,.0001],[.0025,crack],[.03,.42*crack],[.16,.12*crack],[.9,.0001]],strike)
  band(k.boil(1.8,{seed:seed+1,pace:18,depth:.8,calm:.5}),110,1000,[[0,.0001],[rise,1.25*mid],[.14,.8*mid],[.45,.38*mid],[1.8,.0001]])
  band(k.noise(.4,{colour:'pink',seed:seed+5}),170,3200,[[0,.0001],[rise,hit],[.04+rise,.55*hit],[.13,.16*hit],[.4,.0001]],strike)
  band(k.boil(tail,{colour:'brown',seed:seed+2,pace:6,depth:.9,calm:.7}),38,300,[[0,.0001],[.012+rise,1.9*low],[.3,1.3*low],[.35*tail,.5*low],[.7*tail,.13*low],[tail,.0001]])
  into(k,k.chain(k.boil(tail+.5,{seed:seed+3,pace:7,depth:1,calm:.45}),k.filter('lowpass',[[0,1300],[.2,2300],[1.3,950],[tail+.5,160]],.5),k.filter('highpass',70,.5),k.level([[0,.0001],[.012,.3*flame],[.15,.72*flame],[.75,.4*flame],[2,.12*flame],[tail+.5,.0001]]),k.drive(1.4)),v,.35)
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
    {no:11,name:'Огненный шар, самый первый',says:'тот, что понравился, с двоением, только для сравнения',seconds:4.6,make(k){
      const v=hall(k,3.4,{dark:800,seed:411})
      realBlast(k,v,{charges:[[0,.6,.03],[.03,.8,.045],[.07,.5,.06]],crack:.35,air:.7,rumble:1,tail:3,cut:1700,seed:412,hot:2,punch:.62})
      into(k,k.chain(k.boil(3.6,{colour:'pink',seed:413,pace:7,depth:1.05}),k.filter('lowpass',[[0,900],[.35,2100],[1.4,900],[3.6,160]],.5),k.filter('highpass',70),k.level([[0,.0001],[.16,1.35],[.8,.55],[2,.16],[3.6,.0001]]),k.drive(1.5)),v,.35)
    }},
    {no:15,name:'Огненный шар без бочки',says:'один вдох пламени: вспухает, ревёт и опадает',seconds:4.6,make(k){
      whoomp(k,{rise:.009,crack:1.5,hit:2.3,low:.8,mid:1,flame:.85,tail:3.2,seed:812})
    }},
    {no:16,name:'Огненный удар',says:'резче на входе, как хлопок газа, потом рёв',seconds:4.4,make(k){
      whoomp(k,{rise:.003,crack:3.4,hit:3.8,low:.75,mid:1.1,flame:.6,tail:3,seed:832,punch:1.25})
    }},
    {no:17,name:'Большой пожар',says:'шире и дольше, низ раскатывается под пламенем',seconds:5.6,make(k){
      whoomp(k,{rise:.02,crack:1.1,hit:1.9,low:1.15,mid:.9,flame:1,tail:4.6,seed:852,punch:.75})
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
    {no:13,name:'Силовая сфера',says:'плотный гул поля, который медленно переливается',seconds:2.8,make(k){
      const v=hall(k,1.9,{dark:2200,seed:911}),{ctx}=k
      // A slowly moving copy of itself makes the hum shimmer like a membrane.
      const bus=k.level(1),late=ctx.createDelay(.05),sway=k.tone('sine',.55,2.7),depth=k.level(.0032)
      late.delayTime.value=.0058;sway.connect(depth).connect(late.delayTime)
      into(k,bus,v,.35,.8);into(k,k.chain(bus,late),v,.35,.75)
      field({...k,out:bus},null,{base:69,seconds:2.6,close:.8,loud:.42,cut:2700,wide:.5,seed:912})
    }},
    {no:14,name:'Клич строя',says:'войско коротко и низко выдыхает: «Ху!»',seconds:1.9,make(k){
      const v=hall(k,1.5,{dark:2100,seed:921})
      voices(k,v,{at:0,seconds:.62,count:13,low:82,high:124,shape:[[0,.9],[.09,1.12],[.62,.8]],loud:[[0,0],[.025,.75],[.07,1],[.3,.6],[.62,0]],open:[[0,350],[.1,480],[.62,330]],second:[[0,760],[.1,900],[.62,700]],breath:.95,rough:.22,spread:.035,seed:922})
    }},
    {no:15,name:'Хор стражей',says:'низкие мужские голоса поднимаются и встают стеной',seconds:3.1,make(k){
      const v=hall(k,2.4,{dark:2300,seed:931})
      for(const [i,p] of [73.4,110,146.8,220].entries())voices(k,v,{at:.05*i,seconds:2.5,count:i===3?3:4,low:p*.994,high:p*1.006,shape:[[0,.965],[.3,1],[2.5,.992]],loud:[[0,0],[.06,.25],[.75,1],[1.5,.7],[2.5,0]],open:[[0,300],[.8,520],[2.5,320]],second:[[0,650],[.8,880],[2.5,640]],breath:.22,rough:.05,spread:.05,seed:940+20*i,share:i===3?.45:1})
    }}
  ]},
  rush:{name:'Кофеин',light:true,variants:[
    {no:8,name:'Рывок',says:'обороты взлетают мгновенно и плавно отпускают',seconds:1.7,make(k){
      const v=hall(k,1,{dark:2600,seed:1001})
      rev(k,v,{at:0,rise:.15,hold:.18,fall:1.2,from:58,to:262,rest:.5,loud:.52,cut:3200})
    }},
    {no:9,name:'Турбина с места',says:'резкий взлёт с перехлёстом, потом держит скорость',seconds:2,make(k){
      const v=hall(k,1.1,{dark:2600,seed:1002})
      rev(k,v,{at:0,rise:.22,hold:.65,fall:1,from:50,to:330,settle:.72,rest:.42,loud:.46,cut:3600})
    }},
    {no:10,name:'Две передачи',says:'рывок, переключение и второй рывок выше',seconds:2,make(k){
      const v=hall(k,1,{dark:2500,seed:1003})
      rev(k,v,{at:0,rise:.13,hold:.12,fall:.13,from:56,to:196,rest:.72,loud:.5,cut:2700})
      rev(k,v,{at:.36,rise:.17,hold:.2,fall:1.2,from:128,to:292,rest:.45,loud:.52,cut:3300})
    }},
    {no:11,name:'Форсаж с места',says:'тяжёлый низкий двигатель, резкий и мощный',seconds:2,make(k){
      const v=hall(k,1.3,{dark:2100,seed:1004})
      rev(k,v,{at:0,rise:.18,hold:.35,fall:1.35,from:37,to:158,rest:.5,loud:.66,cut:2300})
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
    }},
    {no:10,name:'Сердце впереди',says:'тёплый стук главный, расцвет лёгкой дымкой за ним',seconds:3.3,clean:true,make(k){
      const v=hall(k,2.1,{dark:1700,seed:128})
      bloom(k,v,{notes:[220,329.6,415.3],gap:.42,rise:.5,long:2.1,loud:.11})
      heart(k,v,{beats:[0,.86,1.7],loud:1.15})
    }},
    {no:11,name:'Два аккорда',says:'с каждым ударом сердца раскрывается новое созвучие',seconds:3.4,clean:true,make(k){
      const v=hall(k,2.1,{dark:1900,seed:129})
      heart(k,v,{beats:[0,.95,1.9],loud:1})
      for(const [at,notes] of [[.05,[220,277.2]],[1,[246.9,311.1]],[1.95,[277.2,329.6,415.3]]])bloom(k,v,{at,notes,gap:.02,rise:.28,long:1.35,loud:.17})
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
