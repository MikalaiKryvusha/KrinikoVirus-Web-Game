# Audit 01 · gameplay (2026-12-29)

Independent review and separate reproduction. See [coverage and scope](2026-12-29_game_SUMMARY.md).

## F54 — Disputed zones pay during the colour delay

1. `web/objectives.js:127` · `for(const p of o.points)if(p.team!==null && !p.contested)o.rates[p.team]++`
2. With two teams present, income changed only after 18 ticks. Seed 2 at tick 5980 gave 61–100, the immediate rate gave 61–99.
3. S2 · Act. A normal game, comparison or capture could silently yield an incorrect result.
4. New. kaif-fp: gameplay :: 54 :: v2.2. Dedup attestation: searched `git grep -ilE "gameplay|analysis|rooms|capture" -- bugs EXPERIENCE.md` and the related evidence below.
5. Use actual shared occupancy for rate and HUD. Keep the two thresholds for colour.
6. `node --test tests/objectives.test.mjs` · Income pauses on entry and resumes on exit, even with no change in tint.
7. Preserve other modes, command order and previously accepted controls.
8. 2026-12-29 · EXP-0003 · game clock. README, Domination. [Fix record](../../bugs/54_DONE_gameplay.md).
