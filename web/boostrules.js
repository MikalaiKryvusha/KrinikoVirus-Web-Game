// Shared by the simulation and the AI's estimates. Sizes are world units.
export const PICKUP_RADIUS=24
// The bomb kills three of four enemies in its centre. The share falls evenly
// to one of four at the edge of the burning cloud. Beyond it nobody dies.
// The owner asked for this on 29 December 2026, 19:23, and for half as much
// radius again at 20:19, together with a fifth more reach for the Push.
export const BOMB_RADIUS=180
const BOMB_CENTRE=.75,BOMB_EDGE=.25
export const bombKills=distance=>distance>BOMB_RADIUS?0:BOMB_CENTRE-(BOMB_CENTRE-BOMB_EDGE)*distance/BOMB_RADIUS
// Where computer players count the rivals for a Push. It reaches much further.
export const WAVE_RADIUS=312
// Rivals this close contest any other pickup. It must not grow with the bomb.
const CONTEST_RADIUS=120
export const blastRadius=kind=>kind==='wave'?WAVE_RADIUS:kind==='biobomb'?BOMB_RADIUS:CONTEST_RADIUS
// A front runs over almost the whole field, fast at first. Whom it reaches it
// throws, the Push far across the field, the wave of the bomb a few steps. Rules
// and picture share these numbers. Only plain multiplication, so that every
// browser in a room gets the same result.
export const BLASTS={wave:{seconds:1.7,reach:792,throws:440},biobomb:{seconds:1.8,reach:640,throws:120}}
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
// Growth sites and pickups blink for so many seconds before they vanish.
export const EXPIRY_WARNING=5
export const RUSH_FACTOR=1.25
export const BOOST_SECONDS=20
// More births at a growth site under the Stimulant. It was a quarter more until
// the owner asked for a half on 30 December 2026, 00:12.
export const STIMULANT_FACTOR=1.5
// Half of the viruses divide while Budding lasts. A colony far from any growth
// site gains four in ten, hunger included. One of four left it shrinking, six
// of ten was a little too much for the owner, 30 December 2026, 00:08.
export const BUDDING_SHARE=.5
// The same as births per virus and second, for the estimates of the computer players.
export const BUDDING_RATE=-Math.log(1-BUDDING_SHARE)/BOOST_SECONDS
