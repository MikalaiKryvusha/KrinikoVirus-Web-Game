// Shared by the simulation and the AI's estimates. Sizes are world units.
export const PICKUP_RADIUS=24
export const BOMB_RADIUS=120
// The Push has no other effect, so it reaches half as far again as the bomb.
export const WAVE_RADIUS=180
// Computer players also count the rivals around any other pickup with it.
export const blastRadius=kind=>kind==='wave'?WAVE_RADIUS:BOMB_RADIUS
export const RUSH_FACTOR=1.25
export const BOOST_SECONDS=20
