# Audit 01 · analysis (2026-12-29)

Independent review and separate reproduction. See [coverage and scope](2026-12-29_game_SUMMARY.md).

## F55 — Long games were ranked by population

1. `tools/ai-ladder.mjs:24` · `m.objective?teamScores(m).get(p.team):p.count`
2. A truncated Survival pair 7:4 with seed 1 gave 50% in the ladder and 25% by the actual records. This affects the 200 s cutoff, not the normal two-minute run.
3. S2 · Act. A normal game, comparison or capture could silently yield an incorrect result.
4. New. kaif-fp: analysis :: 55 :: v2.2. Dedup attestation: searched `git grep -ilE "gameplay|analysis|rooms|capture" -- bugs EXPERIENCE.md` and the related evidence below.
5. Use teamScores except for last. Keep the game outcome on a completed round.
6. `node tools/ai-ladder.mjs --modes survival --pairs 7:4 --minutes 5 --seeds 1 --workers 2` · The 200 s pair agrees with ai-log at the same cutoff.
7. Preserve other modes, command order and previously accepted controls.
8. 2026-12-29 · EXP-0026 · rating noise. tools/README.md. [Fix record](../../bugs/55_DONE_analysis.md).

## F56 — Forecast checked at the wrong time

1. `web/mind.js:92` · `const dt=STEP_SECONDS`
2. A 20 s forecast at tick 275 included 22.5 s of combat. With 25 ticks left in Survival the model simulated 60.
3. S2 · Act. A normal game, comparison or capture could silently yield an incorrect result.
4. New. kaif-fp: analysis :: 56 :: v2.2. Dedup attestation: searched `git grep -ilE "gameplay|analysis|rooms|capture" -- bugs EXPERIENCE.md` and the related evidence below.
5. Clamp the partial step and use the elapsed time of the chosen route. Keep the configured horizon separately.
6. `node --test tests/mind.test.mjs tests/skills.test.mjs` · Even the final 1, 25 and 80 ticks bound the forecast. Each level keeps its baseline lookahead.
7. Preserve other modes, command order and previously accepted controls.
8. 2026-12-29 · EXP-0020 · forward model. Plan 14. [Fix record](../../bugs/56_DONE_analysis.md).

## F57 — Hunger created a grudge against an uninvolved rival

1. `web/ai.js:221` · `now.grudge[rival.id]=Math.min(1,now.grudge[rival.id]+exact(Math.min(1,blow)))`
2. At tick 110 of Survival seed 1, no kills but a grudge of 0.3337. With three or more players this changes attack choices.
3. S2 · Act. A normal game, comparison or capture could silently yield an incorrect result.
4. New. kaif-fp: analysis :: 57 :: v2.2. Dedup attestation: searched `git grep -ilE "gameplay|analysis|rooms|capture" -- bugs EXPERIENCE.md` and the related evidence below.
5. Count losses by attacker when kills are awarded. Keep emotional reactions separate.
6. `node --test tests/mind.test.mjs` · Hunger creates zero grudges. Only the credited attacker receives one.
7. Preserve other modes, command order and previously accepted controls.
8. 2026-12-29 · EXP-0024 · forward model. Plan 14, memory of opponents. [Fix record](../../bugs/57_DONE_analysis.md).
