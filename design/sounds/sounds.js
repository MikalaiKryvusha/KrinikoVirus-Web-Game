// Proposals for the sounds of the pickups, plan 21. The owner chooses by ear.
// Each recipe gets the workshop of kit.js. Time zero is the pickup itself.
const metal=[[1,1,1.5],[1.483,.8,1.2],[1.932,.62,1],[2.546,.7,.85],[2.63,.5,.8],[3.29,.5,.62],[4.12,.42,.5],[5.07,.35,.36],[6.41,.3,.25],[8.23,.24,.16],[10.7,.18,.1]]
const tube=[[1,1,1],[2.76,.7,.62],[5.4,.5,.38],[8.93,.34,.22],[13.3,.2,.12]]
const canyon=[[0,1],[.17,.5],[.36,.62],[.62,.44],[.98,.5],[1.45,.33],[2.05,.28],[2.8,.17]]

// Send a part to the output and, softly, through a room.
function into(k,node,room,wet=.5,dry=1){
  k.chain(node,k.level(dry),k.out)
  if(room)k.chain(node,k.level(wet),room)
}
function hall(k,seconds,options){const v=k.room(seconds,options);v.connect(k.out);return v}
// The low blow that is felt more than heard.
const blow=(k,from,to,fall,loud,length,at=0)=>k.chain(k.tone('sine',[[0,from],[fall,to],[length,to*.8]],length,at),k.level([[0,.0001],[.004,loud],[length*.35,loud*.55],[length,.0001]],at),k.drive(2.2))
const burst=(k,{colour='pink',seconds,cut,q=.6,loud,seed=1,at=0,type='lowpass'})=>k.chain(k.noise(seconds,{colour,seed,at}),k.filter(type,cut,q,at),k.level(loud,at))

// Parts the bombs share. The discharge opens the first one, the warhead is the
// body of the fifth. The owner liked both on 29 December 2026, 20:09, and asked
// for no bells, so nothing metallic rings in the tail.
function discharge(k,room,loud){
  into(k,k.chain(k.tone('sawtooth',[[0,3400],[.05,700],[.16,62],[.3,40]],.3),k.filter('lowpass',[[0,9000],[.2,500]],4),k.level([[0,.7*loud],[.05,.6*loud],[.3,.0001]]),k.drive(3)),room,.5,.75)
}
function warhead(k,room,loud=1,at=0){
  into(k,k.chain(k.noise(.03,{seed:2,at}),k.level([[0,1.6*loud],[.03,.0001]],at)),room,.5)
  into(k,burst(k,{colour:'brown',seconds:3,cut:[[0,3800],[.2,900],[1.2,260],[3,70]],loud:[[0,.0001],[.006,2.6*loud],[.25,1.7*loud],[1.2,.6*loud],[3,.0001]],seed:19,at}),room,.8)
  into(k,burst(k,{seconds:.8,cut:[[0,9000],[.8,300]],loud:[[0,.0001],[.004,.95*loud],[.8,.0001]],seed:20,at}),room,.6)
  into(k,blow(k,92,23,.9,1.7*loud,2.6,at),room,.1)
}

export const sounds={
  biobomb:{name:'БиоБомба',film:'biobomb-1',variants:[
    {name:'Плазменный заряд',says:'резкий разряд, огонь, треск искр',seconds:3,make(k){
      const v=hall(k,2.4,{dark:3200,seed:21})
      const zap=k.chain(k.tone('sawtooth',[[0,3400],[.05,700],[.16,62],[.3,40]],.3),k.filter('lowpass',[[0,9000],[.2,500]],4),k.level([[0,.7],[.05,.6],[.3,.0001]]),k.drive(3))
      into(k,zap,v,.5,.75)
      into(k,burst(k,{seconds:1.7,cut:[[0,9000],[.12,2600],[.7,420],[1.7,120]],loud:[[0,.0001],[.004,1.5],[.12,.95],[.6,.3],[1.7,.0001]],seed:4}),v,.7)
      into(k,blow(k,130,34,.35,1.25,1.3),v,.15)
      into(k,k.chain(k.sparks(1.5,[[0,260],[.5,90],[1.5,8]],{seed:9,at:.06}),k.filter('bandpass',3400,.8),k.level([[0,.6],[1.5,.05]],.06)),v,.4,.55)
    }},
    {no:5,name:'Тяжёлая боеголовка',says:'прежний пятый без колоколов в конце',seconds:4.2,make(k){
      const v=hall(k,3.8,{dark:1500,seed:25})
      warhead(k,v)
    }},
    {no:6,name:'Плазма и боеголовка',says:'разряд из первого, тяжёлое тело и хвост из пятого',seconds:4.2,make(k){
      const v=hall(k,3.8,{dark:1700,seed:26})
      discharge(k,v,.8)
      warhead(k,v,.9)
      into(k,k.chain(k.sparks(1.1,[[0,220],[.4,70],[1.1,6]],{seed:109,at:.08}),k.filter('bandpass',2600,.8),k.level([[0,.45],[1.1,.03]],.08)),v,.4,.5)
    }},
    {no:7,name:'Двойной подрыв',says:'удар, через миг второй, ещё тяжелее, и глухой обвал',seconds:4.4,make(k){
      const v=hall(k,3.8,{dark:1500,seed:27}),second=.17,r=k.seeded(15)
      into(k,k.chain(k.noise(.025,{seed:132}),k.level([[0,1.3],[.025,.0001]])),v,.4)
      into(k,burst(k,{seconds:.4,cut:[[0,6500],[.4,500]],loud:[[0,.0001],[.004,1],[.4,.0001]],seed:133}),v,.5)
      into(k,blow(k,140,52,.12,.9,.3),v,.1)
      warhead(k,v,1,second)
      // Dull lumps fall, no ring in them.
      for(let i=0;i<13;i++){const at=.65+2*r(),f=130+190*r();into(k,k.chain(burst(k,{colour:'brown',seconds:.22,cut:[[0,f*2.4],[.22,f*.6]],loud:[[0,.0001],[.012,1.5*(1-.28*at)],[.22,.0001]],seed:140+i,at}),k.side(1.5*r()-.75)),v,.7)}
    }},
    {no:8,name:'Плазменный шторм',says:'разряд, потом долго ревёт и гаснет пламя',seconds:4,make(k){
      const v=hall(k,3,{dark:2200,seed:28}),r=k.seeded(19)
      discharge(k,v,1)
      into(k,blow(k,120,30,.45,1.5,1.7),v,.12)
      into(k,burst(k,{seconds:.7,cut:[[0,9500],[.12,2800],[.7,500]],loud:[[0,.0001],[.004,1.5],[.7,.0001]],seed:151}),v,.6)
      // The fire flutters, slower and darker while it dies.
      const flame=k.level(1)
      flame.gain.setValueAtTime(1,0)
      for(let t=.12;t<3;t+=.045+.03*t)flame.gain.linearRampToValueAtTime(.35+.65*r(),t)
      into(k,k.chain(k.noise(3.2,{colour:'pink',seed:152}),k.filter('lowpass',[[0,3200],[.5,1500],[3.2,190]],.9),flame,k.level([[0,.0001],[.06,1.5],[.7,.8],[3.2,.0001]])),v,.4)
      into(k,k.chain(k.sparks(2,[[0,200],[.6,60],[2,6]],{seed:153,at:.1}),k.filter('bandpass',2900,.8),k.level([[0,.4],[2,.04]],.1)),v,.4,.5)
    }},
    {no:9,name:'Глубинный заряд',says:'самый низкий, воздух проваливается и возвращается',seconds:5,make(k){
      const v=hall(k,4.6,{dark:1100,seed:29})
      into(k,k.chain(k.noise(.02,{seed:161}),k.level([[0,1.2],[.02,.0001]])),v,.4)
      into(k,k.chain(k.tone('triangle',[[0,120],[.9,27],[3,21]],3),k.level([[0,.0001],[.005,1.6],[.8,1.1],[3,.0001]]),k.drive(4.5),k.filter('lowpass',[[0,900],[3,160]])),v,.2)
      // The blow empties the air, then the pressure rolls back.
      into(k,burst(k,{colour:'brown',seconds:4,cut:[[0,4200],[.12,700],[.6,420],[4,65]],loud:[[0,.0001],[.005,2.8],[.1,.9],[.3,.35],[.75,1.7],[1.6,.8],[4,.0001]],seed:162}),v,.8)
      into(k,burst(k,{seconds:.45,cut:[[0,8000],[.45,350]],loud:[[0,.0001],[.004,.9],[.45,.0001]],seed:163}),v,.6)
    }}
  ]},
  wave:{name:'Толчок',film:'push-1',variants:[
    {name:'Гаусс-пушка',says:'щелчок, гулкая труба, раскат по каньону',seconds:4.6,make(k){
      const v=hall(k,4.2,{dark:2100,seed:41,taps:canyon})
      const shot=k.chain(k.tone('sine',[[0,8200],[.012,1900],[.05,240],[.16,58]],.2),k.level([[0,1.2],[.04,1],[.2,.0001]]),k.drive(4))
      into(k,shot,v,.9)
      into(k,k.chain(k.noise(.05,{seed:3}),k.level([[0,1.5],[.05,.0001]])),v,.8)
      into(k,k.chain(k.struck(94,tube,{seconds:1.1,seed:8,bend:.9}),k.level(.42),k.drive(2.5)),v,.5)
      into(k,blow(k,150,36,.16,1.35,.9),v,.35)
    }},
    {name:'Тяжёлый бластер',says:'фантастический выстрел с эхом',seconds:4.2,make(k){
      const v=hall(k,3.6,{dark:2600,seed:42,taps:canyon}),e=k.echo(.21,.52,1700)
      e.output.connect(k.out);e.output.connect(v)
      for(const [type,detune,side] of [['sawtooth',1,-.35],['square',1.012,.35]]){
        const beam=k.chain(k.tone(type,[[0,3600*detune],[.05,1300*detune],[.19,150*detune],[.34,70*detune]],.36),k.filter('lowpass',[[0,11000],[.3,700]],3),k.level([[0,.0001],[.003,.55],[.14,.4],[.36,.0001]]),k.side(side))
        into(k,beam,v,.5);k.chain(beam,k.level(.5),e.input)
      }
      into(k,k.chain(k.noise(.09,{seed:6}),k.filter('highpass',1200),k.level([[0,1],[.09,.0001]])),v,.6)
      into(k,blow(k,170,40,.12,1.3,.8),v,.4)
    }},
    {name:'Рельсотрон',says:'сухой удар с электрическим гулом',seconds:4.6,make(k){
      const v=hall(k,4.2,{dark:1800,seed:43,taps:canyon})
      into(k,k.chain(k.noise(.16,{seed:13}),k.filter('lowpass',[[0,16000],[.16,900]]),k.level([[0,2],[.02,1.1],[.16,.0001]]),k.drive(3)),v,1)
      const hum=k.chain(k.tone('square',[[0,104],[.6,52]],.75),k.filter('bandpass',[[0,2600],[.7,240]],1.6),k.level([[0,1.1],[.12,.6],[.75,.0001]]),k.drive(4))
      into(k,hum,v,.35,.55)
      into(k,k.chain(k.sparks(.7,[[0,420],[.7,20]],{seed:14}),k.filter('highpass',2200),k.level([[0,.7],[.7,.05]])),v,.4,.6)
      into(k,blow(k,200,31,.14,1.6,1.1),v,.5)
    }},
    {name:'Гравитационный удар',says:'пространство прогибается, волна уходит вдаль',seconds:4.8,make(k){
      const v=hall(k,4.2,{dark:1500,seed:44,taps:canyon}),{ctx}=k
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
    {name:'Громовой раскат',says:'короткий импульс и очень долгое эхо',seconds:6,make(k){
      const v=hall(k,5.6,{dark:1300,seed:45,taps:[[0,1],[.24,.7],[.5,.85],[.85,.6],[1.3,.78],[1.9,.5],[2.6,.46],[3.5,.3]]}),r=k.seeded(61)
      into(k,k.chain(k.tone('sawtooth',[[0,5200],[.03,640],[.12,70]],.16),k.filter('lowpass',7000),k.level([[0,1],[.16,.0001]]),k.drive(3)),v,1)
      into(k,k.chain(k.noise(.11,{seed:17}),k.filter('lowpass',[[0,14000],[.11,1200]]),k.level([[0,1.7],[.11,.0001]])),v,1.2)
      into(k,blow(k,140,33,.2,1.5,1),v,.6)
      for(let i=0;i<7;i++){
        const at=.3+.42*i+.2*r(),loud=.95*.76**i
        into(k,burst(k,{colour:'brown',seconds:1.1,cut:[[0,520-40*i],[1.1,80]],loud:[[0,.0001],[.09,loud*2],[1.1,.0001]],seed:70+i,at}),v,.5)
      }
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
    {name:'Оскал волка',says:'злое короткое рычание и бросок',seconds:1.9,make(k){
      const v=hall(k,.8,{dark:3200,seed:82})
      const snarl=k.chain(k.throat({seconds:1.35,pitch:[[0,78],[.75,92],[.86,190],[1,240],[1.35,120]],loud:[[0,0],[.08,.5],[.7,.62],[.84,1.1],[1.02,1],[1.35,0]],rough:.95,skip:.7,breath:.75,seed:93,
        vowels:[{freq:[[0,420],[.8,480],[.95,820],[1.35,420]],width:110,strength:.9},{freq:[[0,1500],[.8,1620],[.95,1500],[1.35,1300]],width:150,strength:1},{freq:[[0,2700],[1.35,2500]],width:220,strength:.7},{freq:[[0,3900],[1.35,3700]],width:350,strength:.35}]}),k.drive(4))
      into(k,snarl,v,.25)
    }},
    {name:'Зверь из бездны',says:'огромный, медленный, с гулом',seconds:2.8,make(k){
      const v=hall(k,2.2,{dark:1700,seed:83})
      for(const [p,side,seed] of [[1,-.4,94],[1.07,.4,95],[.5,0,96]])into(k,k.chain(k.throat({seconds:2,pitch:[[0,40*p],[.4,72*p],[1.1,64*p],[2,30*p]],loud:[[0,0],[.2,.7],[.45,1],[1.2,.85],[2,0]],rough:.85,skip:.6,breath:.45,seed,
        vowels:[{freq:[[0,240],[.45,520],[2,230]],width:110,strength:1},{freq:[[0,640],[.45,980],[2,600]],width:160,strength:.75},{freq:[[0,1900],[2,1600]],width:280,strength:.35}]}),k.drive(4.5),k.side(side)),v,.4,.6)
      into(k,blow(k,64,28,.9,.8,1.9),v,.2)
    }}
  ]},
  immunity:{name:'Иммунитет',variants:[
    {name:'Стена щитов',says:'строй разом смыкает щиты',seconds:2.4,make(k){
      const v=hall(k,1.8,{dark:3800,seed:84}),r=k.seeded(31)
      // Straps and armour stir first, then all shields lock within a blink.
      for(let i=0;i<9;i++){const at=.015*i+.02*r();into(k,k.chain(k.noise(.03,{seed:200+i,at}),k.filter('bandpass',1800+1600*r(),2),k.level([[0,.3],[.03,.0001]],at),k.side(1.6*r()-.8)),v,.3)}
      for(let i=0;i<12;i++){
        const at=.15+.07*r()*r(),f=210+260*r()
        into(k,k.chain(k.struck(f,metal,{at,seconds:1.3,seed:300+i,bend:.05}),k.level(.13+.05*r()),k.side(1.8*r()-.9)),v,.5)
      }
      into(k,burst(k,{seconds:.16,cut:[[0,6000],[.16,500]],loud:[[0,1.2],[.16,.0001]],seed:22,at:.15}),v,.6)
      into(k,blow(k,125,58,.1,1,.4,.15),v,.3)
    }},
    {name:'Волна щитов',says:'лязг пробегает по рядам слева направо',seconds:2.6,make(k){
      const v=hall(k,1.9,{dark:3600,seed:85}),r=k.seeded(33)
      for(let i=0;i<15;i++){
        const at=.02+.62*(i/14)**.85+.02*r(),side=-.9+1.8*i/14,last=i===14,f=(last?165:250)+190*r()
        into(k,k.chain(k.struck(f,metal,{at,seconds:last?1.7:.8,seed:400+i,bend:.05}),k.level(last?.42:.17+.01*i),k.side(last?0:side)),v,.45)
        into(k,k.chain(k.noise(.035,{seed:430+i,at}),k.filter('bandpass',2600,1),k.level([[0,.4],[.035,.0001]],at),k.side(side)),v,.3)
      }
      into(k,blow(k,115,50,.1,1.1,.45,.64),v,.3)
    }},
    {name:'Щит и силовое поле',says:'один тяжёлый щит, над ним гул поля',seconds:2.6,make(k){
      const v=hall(k,2,{dark:4200,seed:86})
      into(k,k.chain(k.struck(148,metal,{seconds:2.2,seed:501,bend:.12}),k.level(.6)),v,.45)
      into(k,k.chain(k.struck(151.5,metal,{at:.045,seconds:2,seed:502}),k.level(.3)),v,.4)
      into(k,burst(k,{seconds:.1,cut:[[0,8000],[.1,700]],loud:[[0,1],[.1,.0001]],seed:23}),v,.5)
      for(const [f,s] of [[220,-.5],[331,.5],[441.5,0]])into(k,k.chain(k.tone('sawtooth',[[0,f*.5],[.45,f],[1.7,f]],1.7,.1),k.filter('lowpass',[[0,300],[.5,2200],[1.7,500]],5,.1),k.level([[0,.0001],[.4,.1],[1.7,.0001]],.1),k.side(s)),v,.6)
      into(k,blow(k,110,52,.1,.9,.4),v,.2)
    }}
  ]},
  rush:{name:'Кофеин',variants:[
    {name:'Банка энергетика',says:'щелчок, пшик, пузырьки',seconds:1.7,make(k){
      const v=hall(k,.5,{dark:5000,seed:87}),r=k.seeded(41)
      into(k,k.chain(k.struck(1150,metal.slice(0,7).map(([a,b,c])=>[a,b,c*.09]),{seconds:.2,seed:601}),k.level(.6)),v,.3)
      into(k,k.chain(k.struck(720,metal.slice(0,7).map(([a,b,c])=>[a,b,c*.12]),{at:.075,seconds:.25,seed:602}),k.level(.8)),v,.3)
      into(k,k.chain(k.noise(.75,{seed:42,at:.08}),k.filter('bandpass',[[0,3000],[.1,6500],[.75,8500]],.7,.08),k.level([[0,.0001],[.012,1.1],[.13,.5],[.75,.0001]],.08)),v,.2)
      for(let i=0;i<40;i++){const at=.25+1.1*r(),f=2200+4200*r();into(k,k.chain(k.tone('sine',[[0,f],[.018,f*1.35]],.018,at),k.level([[0,.0001],[.003,.16*(1.4-at)],[.018,.0001]],at),k.side(1.6*r()-.8)),null)}
      into(k,k.chain(k.tone('triangle',[[0,240],[.45,960]],.5,.2),k.level([[0,.0001],[.35,.22],[.5,.0001]],.2)),v,.4)
    }},
    {name:'Разгон',says:'турбина набирает обороты и проносится',seconds:1.7,make(k){
      const v=hall(k,.9,{dark:4200,seed:88})
      for(const [d,s] of [[1,-.4],[1.013,.4],[2.01,0]])into(k,k.chain(k.tone('sawtooth',[[0,85*d],[.7,430*d],[1.25,300*d]],1.3),k.filter('lowpass',[[0,350],[.7,5200],[1.3,600]],4),k.level([[0,.0001],[.12,.2],[.7,.34],[1.3,.0001]]),k.side(s)),v,.35)
      const {ctx}=k,pan=ctx.createStereoPanner();pan.pan.setValueAtTime(-.9,.3);pan.pan.linearRampToValueAtTime(.9,1.1)
      into(k,k.chain(k.noise(1.1,{colour:'pink',seed:43,at:.25}),k.filter('bandpass',[[0,500],[.45,3600],[1.1,420]],1.2,.25),k.level([[0,.0001],[.45,1.3],[1.1,.0001]],.25),pan),v,.3)
    }},
    {name:'Искра',says:'электрический треск и быстрый взлёт нот',seconds:1.5,make(k){
      const v=hall(k,.9,{dark:5200,seed:89})
      into(k,k.chain(k.sparks(.6,[[0,700],[.2,380],[.6,30]],{seed:44}),k.filter('highpass',1500),k.level([[0,.8],[.6,.1]])),v,.25,.7)
      const notes=[392,494,587,784,988,1175,1568]
      notes.forEach((f,i)=>into(k,k.chain(k.tone('square',f,.16,.04+.045*i),k.filter('lowpass',[[0,6000],[.16,900]],2,.04+.045*i),k.level([[0,.0001],[.004,.2],[.16,.0001]],.04+.045*i),k.side(i%2?.4:-.4)),v,.5))
    }}
  ]},
  reserve:{name:'Аутофагия',variants:[
    {name:'Глоток',says:'два сочных глотка',seconds:1.4,make(k){
      const v=hall(k,.5,{dark:2600,seed:101})
      for(const [at,p,loud] of [[0,1,1],[.27,.86,.9]]){
        into(k,k.chain(k.tone('sine',[[0,150*p],[.05,430*p],[.13,170*p],[.19,300*p]],.2,at),k.level([[0,.0001],[.02,loud],[.11,.6*loud],[.2,.0001]],at),k.drive(1.6)),v,.3)
        into(k,k.chain(k.noise(.16,{seed:45+at*10,at}),k.filter('bandpass',[[0,500],[.06,1500],[.16,420]],3,at),k.level([[0,.0001],[.03,.5],[.16,.0001]],at)),v,.2)
      }
      into(k,k.chain(k.tone('triangle',[[0,130],[.5,112]],.7,.5),k.level([[0,.0001],[.15,.22],[.7,.0001]],.5)),v,.4)
    }},
    {name:'Хрум-хрум',says:'три хрустящих укуса',seconds:1.3,make(k){
      const v=hall(k,.35,{dark:3600,seed:102})
      ;[[0,1],[.23,.85],[.46,1.1]].forEach(([at,p],i)=>{
        into(k,k.chain(k.sparks(.13,[[0,1500],[.05,2400],[.13,200]],{seed:50+i,at}),k.filter('bandpass',1700*p,.9),k.level([[0,1],[.13,.2]],at)),v,.25)
        into(k,k.chain(k.noise(.1,{seed:55+i,at}),k.filter('lowpass',900*p,1),k.level([[0,.7],[.1,.0001]],at)),v,.2)
      })
      into(k,k.chain(k.tone('sine',[[0,170],[.06,390],[.16,150]],.18,.74),k.level([[0,.0001],[.02,.8],[.18,.0001]],.74)),v,.3)
    }},
    {name:'Сытое ядро',says:'мягкий тёплый аккорд с пузырём',seconds:2,make(k){
      const v=hall(k,1.5,{dark:2600,seed:103})
      into(k,k.chain(k.tone('sine',[[0,180],[.1,520]],.12),k.level([[0,.0001],[.02,.8],[.12,.0001]])),v,.5)
      for(const [f,s,l] of [[174.6,-.4,.34],[220,.4,.28],[261.6,-.2,.26],[349.2,.2,.18]])into(k,k.chain(k.tone('triangle',f,1.6,.07),k.filter('lowpass',[[0,400],[.3,1800],[1.6,350]],1,.07),k.level([[0,.0001],[.18,l],[1.6,.0001]],.07),k.side(s)),v,.5)
    }}
  ]},
  fertility:{name:'Стимулятор',variants:[
    {name:'Вздох',says:'тёплый долгий выдох',seconds:2.2,make(k){
      const v=hall(k,1.4,{dark:3600,seed:104})
      into(k,k.throat({seconds:1.6,pitch:[[0,212],[.3,262],[1.6,178]],loud:[[0,0],[.3,.5],[.6,.42],[1.6,0]],rough:.05,skip:0,breath:1.1,seed:111,
        vowels:[{freq:[[0,620],[.4,860],[1.6,560]],width:130,strength:.7},{freq:[[0,1150],[.4,1320],[1.6,1050]],width:160,strength:.6},{freq:[[0,2800],[1.6,2600]],width:260,strength:.35}]}),v,.55,.8)
      for(const [f,s] of [[220,-.4],[277.2,.4],[329.6,0]])into(k,k.chain(k.tone('sine',f,2),k.level([[0,.0001],[.5,.1],[2,.0001]]),k.side(s)),v,.6)
    }},
    {name:'Два сердца',says:'стук учащается и расцветает',seconds:2.2,make(k){
      const v=hall(k,1.2,{dark:3000,seed:105})
      for(const [at,loud] of [[0,1],[.15,.7],[.52,1.05],[.65,.75]])into(k,k.chain(k.tone('sine',[[0,120],[.05,62],[.16,46]],.2,at),k.level([[0,.0001],[.008,1.3*loud],[.2,.0001]],at),k.drive(2.4)),v,.25)
      for(const [f,s,i] of [[329.6,-.5,0],[415.3,.5,1],[493.9,-.2,2],[659.3,.2,3]])into(k,k.chain(k.tone('triangle',f,1.2,.82+.05*i),k.level([[0,.0001],[.06,.2],[1.2,.0001]],.82+.05*i),k.side(s)),v,.7)
    }},
    {name:'Расцвет',says:'нежный перебор вверх',seconds:2,make(k){
      const v=hall(k,1.6,{dark:5200,seed:106})
      ;[329.6,415.3,493.9,622.3,830.6,987.8].forEach((f,i)=>{
        const at=.075*i
        into(k,k.chain(k.struck(f,[[1,1,1.1],[2,.35,.6],[3.01,.16,.35],[4.02,.08,.2]],{at,seconds:1.2,seed:700+i}),k.level(.3),k.side(i%2?.45:-.45)),v,.6)
      })
      into(k,k.chain(k.noise(1.1,{seed:46}),k.filter('bandpass',[[0,2500],[.6,6500],[1.1,8000]],1.5),k.level([[0,.0001],[.5,.07],[1.1,.0001]])),v,.6)
    }}
  ]},
  budding:{name:'Почкование',variants:[
    {name:'Раздвоение',says:'один тон расходится на два',seconds:1.7,make(k){
      const v=hall(k,1,{dark:4200,seed:107})
      for(const [to,s] of [[220,-.7],[440,.7]])into(k,k.chain(k.tone('triangle',[[0,311],[.32,311],[.6,to],[1.3,to]],1.35),k.level([[0,.0001],[.03,.4],[.5,.35],[1.35,.0001]]),k.side(s)),v,.5)
      into(k,k.chain(k.tone('sine',[[0,260],[.07,900]],.08,.33),k.level([[0,.0001],[.012,1],[.08,.0001]],.33)),v,.5)
    }},
    {name:'Чпок-чпок',says:'натянулось, лопнуло, стало двое',seconds:1.2,make(k){
      const v=hall(k,.5,{dark:3800,seed:108})
      into(k,k.chain(k.tone('sawtooth',[[0,150],[.3,430]],.3),k.filter('bandpass',[[0,500],[.3,1500]],7),k.level([[0,.0001],[.12,.35],[.29,.5],[.3,.0001]])),v,.2)
      for(const [at,f,s] of [[.31,330,-.6],[.44,440,.6]])into(k,k.chain(k.tone('sine',[[0,f],[.055,f*2.7]],.075,at),k.level([[0,.0001],[.005,1.1],[.075,.0001]],at),k.side(s)),v,.4)
    }},
    {name:'Две, четыре, восемь',says:'пузырьки удваиваются',seconds:1.4,make(k){
      const v=hall(k,.8,{dark:4600,seed:109}),r=k.seeded(47)
      let at=0
      ;[[1,300,.17],[2,390,.17],[4,500,.2],[8,650,.3]].forEach(([n,f,span])=>{
        for(let i=0;i<n;i++){const t=at+span*.8*i/n+.012*r(),p=f*(1+.22*(r()-.5));into(k,k.chain(k.tone('sine',[[0,p],[.04,p*2.2]],.055,t),k.level([[0,.0001],[.005,.85/Math.sqrt(n)],[.055,.0001]],t),k.side(n>1?1.6*i/(n-1)-.8:0)),v,.4)}
        at+=span+.03
      })
    }}
  ]},
  phobia:{name:'Биофобия',variants:[
    {name:'Погремушка',says:'змея трещит хвостом и шипит',seconds:1.8,make(k){
      const v=hall(k,.6,{dark:5200,seed:110}),{ctx}=k
      const rattle=ctx.createGain(),lfo=k.tone('square',[[0,30],[.3,44],[1.3,38]],1.4),d=k.level(.5)
      rattle.gain.value=.5;lfo.connect(d).connect(rattle.gain)
      into(k,k.chain(k.noise(1.4,{seed:48}),k.filter('bandpass',5200,2.2),rattle,k.level([[0,.0001],[.08,1],[.9,.9],[1.4,.0001]])),v,.25)
      into(k,k.chain(k.noise(1,{seed:49,at:.55}),k.filter('highpass',[[0,2600],[.4,4800],[1,3400]],1.2,.55),k.level([[0,.0001],[.18,.75],[1,.0001]],.55)),v,.3)
    }},
    {name:'Тревога',says:'режущий аккорд, как в фильме ужасов',seconds:1.9,make(k){
      const v=hall(k,1.4,{dark:3600,seed:112}),{ctx}=k
      const shake=ctx.createGain(),lfo=k.tone('sine',13,1.4),d=k.level(.35)
      shake.gain.value=.65;lfo.connect(d).connect(shake.gain);into(k,shake,v,.45)
      ;[[466,-.6],[494,.6],[523,-.3],[699,.3],[740,0]].forEach(([f,s])=>k.chain(k.tone('sawtooth',[[0,f*.97],[.12,f],[1.3,f*1.03]],1.35),k.filter('bandpass',2100,.8),k.level([[0,.0001],[.03,.34],[.3,.22],[.95,.36],[1.35,.0001]]),k.side(s),shake))
      into(k,blow(k,90,44,.2,.7,.7),v,.3)
    }},
    {name:'Отпугивающий крик',says:'пронзительный вопль и толчок воздуха',seconds:1.7,make(k){
      const v=hall(k,1.1,{dark:4600,seed:113})
      into(k,k.chain(k.throat({seconds:.85,pitch:[[0,520],[.12,980],[.4,860],[.85,430]],loud:[[0,0],[.05,1],[.45,.8],[.85,0]],rough:.55,skip:.35,breath:.6,seed:114,
        vowels:[{freq:[[0,1100],[.2,1500],[.85,950]],width:200,strength:.9},{freq:[[0,2600],[.2,3100],[.85,2300]],width:300,strength:.9},{freq:[[0,4300],[.85,3900]],width:420,strength:.5}]}),k.drive(3)),v,.4)
      into(k,k.chain(k.noise(.9,{colour:'pink',seed:53,at:.1}),k.filter('bandpass',[[0,900],[.2,2400],[.9,200]],1.1,.1),k.level([[0,.0001],[.16,1],[.9,.0001]],.1)),v,.35)
    }}
  ]}
}
