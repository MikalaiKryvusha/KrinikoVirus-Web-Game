# Review 02 · Session state · 2026-12-30

Local events outlive one action or change a state without confirmation. References are in 45ec775. Dedup attestation: searched bugs, EXPERIENCE, previous audits and tests for disconnect, held Escape, pause and rehearsal. All three are new. [Cases](../../testcases/TC_display_input.md).

## F4

`web/main.js:1392` — `if(lost.length && state==='play'){if(net.active())net.pause();show('pause')}`

kaif-fp: room :: unconfirmed-pause :: v3.0

Act, S2. Drop the pause request as the pad disconnects. The guest keeps playing. `node tests/online-browser.mjs --local --pad-drop` timed out after eight seconds. Show the pause on confirmation, retry after recovery while the pad is missing. Expect two attempts and matching snapshots. Keep the local pause immediate. EXP-0003.

## F5

`web/main.js:1377` — `if(e.key==='Escape' && !fullscreenActive())backAction()`

kaif-fp: navigation :: held-key :: v3.0

Act. A held key resumes without a decision to resume. Ignore repeated Escape. `node tests/navigation-browser.mjs` read play on the second keydown, expected pause. Preserve a new press and native fullscreen exit. Bug 27.

## F6

`web/main.js:577` — `drawMatch(1,loudMoment(m,rehearsed++))`

kaif-fp: briefing :: disabled-pickups :: v3.0

Attend. Each two-player briefing with boosts off draws 18 frames for preparation. `node tests/blast-browser.mjs` observed nine synthetic scenes, target two. Keep one per colour when pickups are off and all nine otherwise. Keep the growth site states and the cold first-use check. EXP-0046.
