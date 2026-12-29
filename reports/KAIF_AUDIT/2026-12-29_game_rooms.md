# Audit 01 · rooms (2026-12-29)

Independent review and separate reproduction. See [coverage and scope](2026-12-29_game_SUMMARY.md).

## F58 — An obsolete slot survived cancellation

1. `web/network.js:146` · `await s.creating`
2. Replacing a guest during create issued two invitations. Seats 1 and 2 instead of 2, followed by Start 409.
3. S2 · Act. A normal game, comparison or capture could silently yield an incorrect result.
4. New. kaif-fp: rooms :: 58 :: v2.2. Dedup attestation: searched `git grep -ilE "gameplay|analysis|rooms|capture" -- bugs EXPERIENCE.md` and the related evidence below.
5. Check promise identity after creation and on failure. Preserve reuse of valid tickets.
6. `node tests/room-start-browser.mjs` · Only seat 2 remains and both clients can start.
7. Preserve other modes, command order and previously accepted controls.
8. 2026-12-29 · EXP-0017 · delayed request. Bug 11. [Fix record](../../bugs/58_DONE_rooms.md).

## F59 — Roster changed during Start

1. `web/main.js:960` · `$('boosts').disabled=$('minutes').disabled=true`
2. Start 200, revoke 403 after editing a guest. Host went home and guest entered briefing.
3. S2 · Act. A normal game, comparison or capture could silently yield an incorrect result.
4. New. kaif-fp: rooms :: 59 :: v2.2. Dedup attestation: searched `git grep -ilE "gameplay|analysis|rooms|capture" -- bugs EXPERIENCE.md` and the related evidence below.
5. Freeze setup and Back while starting. Re-enable editing on refusal.
6. `node tests/room-start-browser.mjs` · Rejected start allows retry. While pending, the roster stays frozen and B cannot leave.
7. Preserve other modes, command order and previously accepted controls.
8. 2026-12-29 · EXP-0009 · confirmation. Bug 26. [Fix record](../../bugs/59_DONE_rooms.md).

## F61 — Paused guest retained the opening frame

1. `web/main.js:687` · `if(next==='pause' && state==='play'){drawMatch();hud()}`
2. A guest rejoined at tick 217. Digest and simulation read 217, drawn state read zero.
3. S2 · Act. A normal game, comparison or capture could silently yield an incorrect result.
4. New. kaif-fp: rooms :: 61 :: v2.2. Dedup attestation: searched `git grep -ilE "gameplay|analysis|rooms|capture" -- bugs EXPERIENCE.md` and the related evidence below.
5. Redraw after cancelling gestures and on every replay advance during pause. Preserve frozen clock.
6. `node .work/full-render-1550.mjs` · Drawn tick, digest and actual tick match after reload, before any resize.
7. Preserve other modes, command order and previously accepted controls.
8. 2026-12-29 · EXP-0003 · shared pause. Bug 53. [Fix record](../../bugs/61_DONE_rooms.md).

## F62 — Gamepad ignored in room dialogs

1. `web/main.js:1356` · `if(!$('roomPanel').hidden){if(!$('joinBox').hidden && !$('guestControl').disabled)guestDevices();return}`
2. While a room dialog was open, B and directional input did nothing.
3. S2 · Act. A normal game, comparison or capture could silently yield an incorrect result.
4. New. kaif-fp: rooms :: 62 :: v2.2. Dedup attestation: searched `git grep -ilE "gameplay|analysis|rooms|capture" -- bugs EXPERIENCE.md` and the related evidence below.
5. Read button edges and traverse visible dialog actions. Keep the controls behind the dialog inert.
6. `node tests/room-start-browser.mjs` · B closes host and guest dialogs. The guest can select a device.
7. Preserve other modes, command order and previously accepted controls.
8. 2026-12-29 · EXP-0009 · controller. Plan 04. [Fix record](../../bugs/62_DONE_rooms.md).
