// The cut of the 3.0.1 trailers, plan 27. Times are measured on the recording
// after the trim. A fixed tempo alone put most edits four frames early.
export const FPS=60,LENGTH=60,SIZE=[1080,1920],FIELD=[1264,790]
export const SONG={file:'web/music/pathogen_protocol.mp3',start:98.571429}
const frameAt=seconds=>Math.round(seconds*FPS)
// Keep the two legendary modes together. The same battle continues into mind.
const list=[[0,'intro'],[2.204,'bomb'],[6.495,'push'],[10.345,'ctf'],[15.489,'zone'],[20.634,'mind'],
  [24.059,'hunt'],[29.634,'modes'],[33.065,'boosts'],[39.925,'music'],[42.919,'online'],
  [46.779,'devices'],[49.775,'fields'],[53.205,'end'],[LENGTH]]
export const shots=list.slice(0,-1).map(([time,name],i)=>({name,from:frameAt(time),to:frameAt(list[i+1][0])}))
export const shot=name=>shots.find(s=>s.name===name)
// The frame on which the thing happens that the shot is about.
export const HITS={bomb:frameAt(3.489),push:frameAt(7.780),ctf:frameAt(12.065),zone:frameAt(19.349),hunt:frameAt(26.220)}
// The windows of the boosts light up one after the other.
export const BOOSTS=['rush','immunity','berserk','reserve','fertility','budding','phobia']
const lights=[33.065,33.925,34.349,36.059,37.349,37.775,38.635].map(frameAt)
export const litAt=i=>lights[i]
// Four computer players of the levels 7, 6, 5 and 4, all of one temper.
export const roster=n=>Array.from({length:n},(_,i)=>({role:'ai',team:i+1,color:i+1,level:[7,6,5,4][i],temper:3}))
