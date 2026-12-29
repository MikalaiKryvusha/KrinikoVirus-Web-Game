// A small workshop for sounds. A recipe builds a graph in an offline context,
// the finished buffer plays like a sample. Same numbers, same sound, on every
// device. Nothing is recorded or downloaded.
const seeded=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const mix=(a,b,k)=>a+(b-a)*k
// A curve through [time, value] points.
const curve=(points,t)=>{
  if(t<=points[0][0])return points[0][1]
  for(let i=1;i<points.length;i++)if(t<=points[i][0]){
    const [a,v]=points[i-1],[b,w]=points[i]
    return mix(v,w,(t-a)/(b-a))
  }
  return points.at(-1)[1]
}
export function workshop(ctx,out){
  const rate=ctx.sampleRate
  const buffer=(seconds,fill,channels=1)=>{
    const b=ctx.createBuffer(channels,Math.max(1,Math.ceil(seconds*rate)),rate)
    for(let c=0;c<channels;c++)fill(b.getChannelData(c),c)
    return b
  }
  const play=(b,at=0,speed=1)=>{const s=ctx.createBufferSource();s.buffer=b;s.playbackRate.value=speed;s.start(at);return s}
  // Loudness, pitch and cutoff all move along lists of [time, value]. Values
  // above zero glide in ratios, as the ear hears them.
  const ride=(param,points,at=0)=>{
    param.setValueAtTime(points[0][1],at+points[0][0])
    for(let i=1;i<points.length;i++){
      const [t,v]=points[i]
      if(v>0&&points[i-1][1]>0)param.exponentialRampToValueAtTime(v,at+t)
      else param.linearRampToValueAtTime(v,at+t)
    }
  }
  const kit={
    ctx,rate,out,
    // Connect a chain and hand back its last link.
    chain(...nodes){for(let i=1;i<nodes.length;i++)nodes[i-1].connect(nodes[i]);return nodes.at(-1)},
    level(points,at=0){const g=ctx.createGain();typeof points==='number'?g.gain.value=points:ride(g.gain,points,at);return g},
    side(v){const p=ctx.createStereoPanner();p.pan.value=v;return p},
    filter(type,freq,q=.7,at=0){const f=ctx.createBiquadFilter();f.type=type;f.Q.value=q;typeof freq==='number'?f.frequency.value=freq:ride(f.frequency,freq,at);return f},
    tone(type,freq,seconds,at=0){
      const o=ctx.createOscillator();o.type=type
      typeof freq==='number'?o.frequency.value=freq:ride(o.frequency,freq,at)
      o.start(at);o.stop(at+seconds);return o
    },
    // White, pink or brown noise.
    noise(seconds,{colour='white',seed=1,at=0}={}){
      const random=seeded(seed)
      return play(buffer(seconds,(d,c)=>{
        const r=c?seeded(seed+99):random;let a=0,b=0,e=0
        for(let i=0;i<d.length;i++){
          const w=2*r()-1
          if(colour==='white')d[i]=w*.6
          else if(colour==='brown'){a=(a+.02*w)/1.02;d[i]=3.2*a}
          else{a=.99765*a+w*.099046;b=.963*b+w*.2965164;e=.57*e+w*1.0526913;d[i]=(a+b+e+w*.1848)*.16}
        }
      },2),at)
    },
    // Sparse sparks, `density` of them each second.
    sparks(seconds,density,{seed=3,at=0}={}){
      const r=seeded(seed)
      return play(buffer(seconds,d=>{
        for(let i=0;i<d.length;i++)if(r()<curve(density,i/rate)/rate){
          const n=Math.round((.0004+.0022*r())*rate),v=(.25+.75*r())*(r()<.5?-1:1)
          for(let j=0;j<n&&i+j<d.length;j++)d[i+j]+=v*(1-j/n)*(j%7<3?1:-.6)
        }
      },2),at)
    },
    drive(amount){
      const s=ctx.createWaveShaper(),n=2049,c=new Float32Array(n)
      for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(amount*x)/Math.tanh(amount)}
      s.curve=c;s.oversample='4x';return s
    },
    // A room of diffuse echoes that fades evenly and loses its treble.
    room(seconds,{dark=2500,seed=7,pre=.008}={}){
      const v=ctx.createConvolver()
      v.normalize=false
      v.buffer=buffer(seconds,(d,c)=>{
        const r=seeded(seed+c*31);let low=0,energy=0
        for(let i=0;i<d.length;i++){
          const t=i/rate,age=t-pre-.012*c,e=age<0?0:Math.exp(-6.9/seconds*age)
          const cut=Math.min(.95,dark*Math.exp(-2.2*t/seconds)*6.283/rate)
          low+=cut*((2*r()-1)*e-low);d[i]=low;energy+=low*low
        }
        const k=1/Math.sqrt(energy||1)
        for(let i=0;i<d.length;i++)d[i]*=k*Math.min(1,(d.length-i)/(.05*rate))
      },2)
      return v
    },
    // A struck body, [ratio, strength, seconds to fade] of every partial.
    struck(freq,modes,{at=0,seconds=2,seed=5,bend=0}={}){
      const r=seeded(seed)
      return play(buffer(seconds,d=>{
        for(const [ratio,strength,fade] of modes){
          const f=freq*ratio*(1+.006*(r()-.5)),phase=6.283*r(),w=6.283*f/rate
          if(f>rate/2.2)continue
          const k=Math.exp(-6.9/(fade*rate));let a=strength,p=phase
          for(let i=0;i<d.length&&a>1e-5;i++){p+=w*(1+bend*Math.exp(-i/(.02*rate)));d[i]+=a*Math.sin(p);a*=k}
        }
        const soft=Math.round(.0006*rate)
        for(let i=0;i<soft;i++)d[i]*=i/soft
      }),at)
    },
    // The pressure of a real blast after Friedlander. It leaps up at once, falls
    // through zero and swings back slowly, [time, strength, length] of each
    // charge. Broken edges replace a pitch.
    pressure(charges,{seconds=.5,rough=.5,seed=1,at=0}={}){
      return play(buffer(seconds,(d,c)=>{
        const r=seeded(seed+c*17)
        for(const [t0,strength,length] of charges){
          const s=Math.round((t0+.0007*c)*rate),n=Math.round(7*length*rate);let low=0
          for(let i=0;i<n&&s+i<d.length;i++){
            const x=i/(length*rate)
            low+=.25*((2*r()-1)-low)
            d[s+i]+=strength*Math.min(1,(i+1)/6)*(1-x)*Math.exp(-x)*(1+rough*3*low)
          }
        }
      },2),at)
    },
    // Fire and dust. Noise whose strength boils, several swells inside each
    // other, so it neither hisses evenly nor beats. `calm` seconds pass before
    // the swells are at full strength, an early one sounds like a second blow.
    boil(seconds,{colour='pink',seed=1,at=0,pace=9,depth=.8,calm=0}={}){
      const source=kit.noise(seconds,{colour,seed,at}),g=ctx.createGain()
      const swell=buffer(seconds,(d,c)=>{
        const r=seeded(seed*3+c);let levels=[0,0,0],goals=[0,0,0]
        for(let i=0;i<d.length;i++)for(let j=0;j<3;j++){
          const speed=pace*3**j
          if(r()<speed/rate)goals[j]=2*r()-1
          levels[j]+=(goals[j]-levels[j])*speed*5/rate
          d[i]+=(j?.5/j:.6)*levels[j]*depth*(calm?Math.min(1,(i/rate/calm)**2):1)
        }
      },2)
      g.gain.value=1;play(swell,at).connect(g.gain)
      source.connect(g);return g
    },
    // A battered shield. Dozens of close tones without any harmony, all gone
    // within tenths of a second, chatter instead of a ring. `weight` lowers it.
    clank({seed=1,at=0,weight=1,fade=.16,bright=1}){
      const r=seeded(seed),seconds=3.2*fade
      return play(buffer(seconds,d=>{
        // The rim meets its neighbour two or three times in a blink.
        const hits=[[0,1],[.004+.012*r(),.6],[.016+.02*r(),.35*r()]],src=new Float32Array(d.length)
        for(const [t,v] of hits)for(let i=0,s=Math.round(t*rate),n=Math.round(.0025*rate);i<n&&s+i<src.length;i++)src[s+i]+=v*(1-i/n)*(2*r()-1)
        for(let m=0;m<46;m++){
          const spot=r(),f=(330+7600*spot**1.7)/weight*(1+.02*r())
          if(f>rate/2.3)continue
          const life=fade*(.35+.65*r())*Math.min(1,(900/f)**.45),q=Math.exp(-6.9/(life*rate)),c1=2*q*Math.cos(6.283*f/rate),c2=-q*q
          const gain=(.3+.7*r())*(f>2500?bright:1)*Math.sqrt(1-q)*3
          let a=0,b=0
          for(let i=0;i<d.length;i++){const y=gain*src[i]+c1*a+c2*b;b=a;a=y;d[i]+=y}
        }
        for(let i=0;i<d.length;i++)d[i]+=.5*src[i]
      }),at)
    },
    // A throat. The cords open and close with a pitch of their own, uneven from
    // beat to beat, and the mouth gives the vowel. Rough voices skip beats.
    throat({seconds,pitch,loud,vowels,rough=.5,breath=.25,skip=.45,seed=11,at=0}){
      const r=seeded(seed)
      return play(buffer(seconds,d=>{
        let phase=0,beat=1,even=0,wander=0,air=0
        const src=new Float32Array(d.length)
        for(let i=0;i<d.length;i++){
          const t=i/rate
          wander+=.0009*((2*r()-1)*9-wander)
          phase+=curve(pitch,t)*(1+rough*.35*wander)/rate
          if(phase>=1){phase-=1;even^=1;beat=(1-rough*.75*r())*(even?1-skip:1)}
          // The cords snap shut, that click carries all the overtones.
          const open=phase<.62?Math.sin(Math.PI*phase/.62)**2*(phase/.62):0,shut=phase>=.62&&phase<.67?-(1-(phase-.62)/.05):0
          air+=.35*((2*r()-1)-air)
          src[i]=beat*(open+1.5*shut)+breath*air*(.35+1.3*open)
        }
        for(let k=0;k<vowels.length;k++){
          const {freq,width,strength}=vowels[k];let a=0,b=0,c1=0,c2=0,g=0
          for(let i=0;i<d.length;i++){
            if(i%64===0){
              const t=i/rate,f=curve(freq,t),q=Math.exp(-Math.PI*width/rate)
              c1=2*q*Math.cos(6.283*f/rate);c2=-q*q;g=strength*(1-q)*Math.sqrt(1-2*q*Math.cos(2*6.283*f/rate)+q*q)*8
            }
            const y=g*src[i]+c1*a+c2*b;b=a;a=y;d[i]+=y
          }
        }
        for(let i=0;i<d.length;i++)d[i]*=curve(loud,i/rate)
      }),at)
    },
    seeded
  }
  return kit
}
// Bring every variant to the same loudness, a louder one always seems better.
// The measure is the loudest 0.3 s above the bass. The speaker of a tablet
// plays hardly anything below 250 Hz.
export function balance(b,target=.15){
  const n=b.length,window=Math.round(.3*b.sampleRate),k=Math.exp(-6.283*220/b.sampleRate)
  const power=new Float32Array(n);let top=0,most=0,sum=0
  for(let c=0;c<b.numberOfChannels;c++){
    const d=b.getChannelData(c);let x=0,y=0,w=0,z=0
    for(let i=0;i<n;i++){y=k*(y+d[i]-x);x=d[i];z=k*(z+y-w);w=y;power[i]+=z*z/b.numberOfChannels;top=Math.max(top,Math.abs(d[i]))}
  }
  for(let i=0;i<n;i++){sum+=power[i]-(i>=window?power[i-window]:0);most=Math.max(most,sum)}
  const loud=Math.sqrt(most/Math.min(n,window))||1,gain=target/loud
  // Peaks above full scale bend softly instead of clipping.
  for(let c=0;c<b.numberOfChannels;c++){
    const d=b.getChannelData(c)
    for(let i=0;i<n;i++){const v=d[i]*gain,a=Math.abs(v);d[i]=a<=.6?v:Math.sign(v)*(.6+.38*Math.tanh((a-.6)/.38))}
  }
  return {loud,top,gain,peak:top*gain}
}
export async function render({seconds,make},light=false,rate=48000){
  const ctx=new OfflineAudioContext(2,Math.ceil(seconds*rate),rate),out=ctx.createGain()
  const end=ctx.createGain()
  end.gain.setValueAtTime(1,Math.max(0,seconds-.12));end.gain.linearRampToValueAtTime(0,seconds)
  const bass=ctx.createBiquadFilter()
  bass.type='lowshelf';bass.frequency.value=190;bass.gain.value=light?-8:0
  out.connect(bass).connect(end).connect(ctx.destination)
  make(workshop(ctx,out))
  const b=await ctx.startRendering()
  b.stats=balance(b)
  return b
}
