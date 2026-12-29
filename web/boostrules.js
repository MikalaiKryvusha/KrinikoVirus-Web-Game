// Shared by the simulation and the AI's estimates. Sizes are world units.
export const PICKUP_RADIUS=24
// The bomb kills within its core. Its cloud covers the wider radius.
export const BOMB_CORE=70
export const BOMB_RADIUS=120
// Where computer players count the rivals for a Push. It reaches much further.
export const WAVE_RADIUS=260
export const blastRadius=kind=>kind==='wave'?WAVE_RADIUS:BOMB_RADIUS
// A front runs over almost the whole field, fast at first. Whom it reaches it
// throws, the Push far across the field, the wave of the bomb a little. Rules
// and picture share these numbers. Only plain multiplication, so that every
// browser in a room gets the same result.
export const BLASTS={wave:{seconds:1.7,reach:660,throws:440},biobomb:{seconds:1.8,reach:640,throws:190}}
export const frontAt=(kind,age)=>{
  const {seconds,reach}=BLASTS[kind],rest=Math.max(0,1-age/seconds)
  return reach*(1-rest*rest*rest)
}
export const throwAt=(kind,distance)=>{
  const {reach,throws}=BLASTS[kind],near=Math.max(0,1-distance/reach)
  return throws*near*near
}
// These two work at once. Nobody carries them, so no timer shows them.
export const isInstant=kind=>kind==='wave'||kind==='biobomb'
export const RUSH_FACTOR=1.25
export const BOOST_SECONDS=20
