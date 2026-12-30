# Review 02 · Display and input · 2026-12-30

The renderer moves the target while input or interpolation still reads an earlier coordinate. References below are in 45ec775. Dedup attestation: searched bugs, EXPERIENCE and the previous audit for flagSide, betweenTicks, reshape, during Push, during wave and turning. All three are new. [Cases](../../testcases/TC_display_input.md).

## F1

`web/main.js:1303` — `const view=fitField(m,width,height)`

kaif-fp: flag :: displaced-hit :: v3.0

Act, S2. A Push displaces the visible flag by more than the tap tolerance, adding a second flag. In `node tests/display-input-browser.mjs`, two remained with mouse and touch. Sample the last displayed lens at that point. Both counts must become zero. Keep the world coordinates of gamepad commands and the plain path. Plan 21 and EXP-0035.

## F2

`web/paint.js:1174` — `if(tick!==pose.tick){`

kaif-fp: swarm :: stale-pose :: v3.0

Attend. A resize reuses old positions for up to two frames, especially visible on a wide field. Reset the poses when dimensions change. In `node tests/display-input-browser.mjs` the first error was 5.50 units, target below one. Keep ordinary interpolation. Bugs 66 and 70.

## F3

`web/paint.js:372` — `export const flagSide=source=>banners.find(b=>b.source===source)?.side`

kaif-fp: flag :: turning-hit :: v3.0

Attend. As a neighbouring flag leaves, a click on the visible left cloth plants another flag. Read the actual direction and width. In `node tests/display-input-browser.mjs` two flags remained, target zero. Keep the pole tolerance and final direction. GOAL 23:34 and EXP-0015.
