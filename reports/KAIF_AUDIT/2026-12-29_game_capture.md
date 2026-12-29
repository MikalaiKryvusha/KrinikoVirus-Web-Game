# Audit 01 · capture (2026-12-29)

Independent review and separate reproduction. See [coverage and scope](2026-12-29_game_SUMMARY.md).

## F60 — Gallery used a frozen clock

1. `tools/gallery.mjs:71` · `run(0)`
2. After frame pacing, one unique frame in 108. Two different Hunt ticks produced the same still on reshoot.
3. S2 · Act. A normal game, comparison or capture could silently yield an incorrect result.
4. New. kaif-fp: capture :: 60 :: v2.2. Dedup attestation: searched `git grep -ilE "gameplay|analysis|rooms|capture" -- bugs EXPERIENCE.md` and the related evidence below.
5. A driver-only binding draws the current view after explicit steps. Leave production pacing intact.
6. `node tools/gallery.mjs swarm hunt-before hunt-after` · 108 distinct frames, two different Queen owners and distinct images.
7. Preserve other modes, command order and previously accepted controls.
8. 2026-12-29 · EXP-0027 · capture timing. HOUSE_RULES.md gallery. [Fix record](../../bugs/60_DONE_capture.md).
