// Sounds of the pickups. The recipes stand in design/sounds/, the build there
// renders the chosen ones into web/sounds/, so a tablet spends nothing on
// synthesis in the middle of a match. The owner chose them by ear, plan 21.
import {gameBuild} from './version.js'

// Several variants of one kind take turns by chance. This chance never touches
// the random streams of the match, so players of a room may hear different ones.
export const pickupSounds={wave:['wave-1','wave-2','wave-4','wave-5'],berserk:['berserk-6'],biobomb:['biobomb-11'],reserve:['reserve-5'],budding:['budding-4'],immunity:['immunity-19'],phobia:['phobia-17'],rush:['rush-13'],fertility:['fertility-9']}
// The offline build puts the files right here.
const packed=/*PACKED SOUNDS*/{}
const LOUDNESS=.5,WIDTH=.55
// Soft tones are stored with room to spare, so that they never rattle.
const LOUDER={budding:1.7,fertility:1.2}
const ready=new Map(),last={}

// Fetch and decode before the first pickup. A failed file is asked for again
// at the next match, until then its pickup stays silent.
export async function loadSounds(){
  if(!window.OfflineAudioContext)return
  for(const name of Object.values(pickupSounds).flat()){
    if(ready.has(name))continue
    ready.set(name,null)
    try{
      const answer=await fetch(packed[name]??'sounds/'+name+'.mp3?v='+gameBuild.version,{priority:'low'})
      if(!answer.ok)throw Error(answer.status)
      // Decoding needs no permission to play and no running context.
      ready.set(name,await new OfflineAudioContext(2,1,48000).decodeAudioData(await answer.arrayBuffer()))
    }catch{ready.delete(name)}
  }
}
// `side` runs from -1 at the left rim of the field to 1 at the right one.
export function playPickup(audio,kind,side=0){
  const names=(pickupSounds[kind]??[]).filter(name=>ready.get(name))
  // Never the same one twice in a row while there is a choice.
  const fresh=names.length>1?names.filter(name=>name!==last[kind]):names
  const name=fresh[Math.floor(Math.random()*fresh.length)]
  if(!name)return null
  last[kind]=name
  const source=audio.createBufferSource(),gain=audio.createGain()
  source.buffer=ready.get(name);gain.gain.value=LOUDNESS*(LOUDER[kind]??1)
  source.connect(gain)
  if(audio.createStereoPanner){
    const pan=audio.createStereoPanner();pan.pan.value=WIDTH*side
    gain.connect(pan).connect(audio.destination)
  }else gain.connect(audio.destination)
  source.start()
  return name
}

// Which pickups are new since the last frame? A room may rewind and play the
// same ticks again, so remember each one by its owner, kind and tick. The caller
// stays away while a room replays minutes that have passed long ago.
export function createEars(){
  const known=new Map()
  return m=>{
    const fresh=[]
    for(const [owner,effects] of (m.boosts?.effects??[]).entries())for(const kind in effects){
      const {from,x}=effects[kind],key=owner+kind
      if(!known.has(key))known.set(key,[])
      const heard=known.get(key)
      // A rewind can move a pickup by a few ticks, that is still the same one.
      if(heard.some(tick=>Math.abs(from-tick)<20))continue
      heard.push(from)
      // Whoever joins late does not hear old pickups.
      if(m.ticks-from<30)fresh.push({kind,side:2*x/m.w-1})
    }
    return fresh
  }
}
