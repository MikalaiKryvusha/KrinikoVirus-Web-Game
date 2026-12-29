// The cut of the 3.0.0 trailers, plan 23. The film, the search for moments and
// the sound share these numbers, so a cut never drifts from the music.
export const FPS=60,LENGTH=60,SIZE=[1080,1920],FIELD=[1264,790]
export const SONG={file:'web/music/pathogen_protocol.mp3',start:98.571429,tempo:140}
export const frameAt=beat=>Math.round(beat*60/SONG.tempo*FPS)
// First beat and name. Everything between two cuts runs at one tick a frame.
const list=[[0,'intro'],[6,'bomb'],[18,'push'],[29,'ctf'],[45,'hunt'],[58,'modes'],[66,'zone'],[77,'mind'],
  [86,'boosts'],[100,'music'],[106,'online'],[113,'devices'],[120,'fields'],[126,'end'],[140]]
export const shots=list.slice(0,-1).map(([beat,name],i)=>({name,beat,from:frameAt(beat),to:frameAt(list[i+1][0])}))
export const shot=name=>shots.find(s=>s.name===name)
// The frame on which the thing happens that the shot is about.
export const HITS={bomb:frameAt(10),push:frameAt(21),ctf:shot('ctf').from+150,hunt:shot('hunt').from+150,zone:shot('mind').from}
// The windows of the boosts light up one after the other.
export const BOOSTS=['rush','immunity','berserk','reserve','fertility','budding','phobia']
export const litAt=i=>frameAt(86+1.5*i)
// Four computer players of the levels 7, 6, 5 and 4, all of one temper.
export const roster=n=>Array.from({length:n},(_,i)=>({role:'ai',team:i+1,color:i+1,level:[7,6,5,4][i],temper:3}))
