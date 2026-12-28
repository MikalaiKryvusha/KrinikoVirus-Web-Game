# Control points, the neutral flag and compact HUD

**Created** 2026-12-28 18:53 +03:00 · **Run by** Codex · **Version/build** local 1.4.0 (92). The published tag remains build 78.

## 1. Work

[AI] [Owner decisions](../../GOAL.md), [plan](../../plans/09_EPIC_objectives.md) and [cases](../TC_objectives.md). Replace the kill contest with Domination and add a single white flag. Keep the Queen design separate from the six playable modes.

## 2. Contour

Windows 11, Node 24.15, Playwright and Chromium 149, local HTTP, offline HTML and two clients using the real room worker with a local database fixture. Match simulations used a 1280 × 720 world. Measured phone layouts at 480 × 270, 568 × 320, 844 × 390 and rotated 390 × 844.

REAL WORLD: Local browser emulation. No new public room or Pages deployment. The published relay does not advertise these modes. Test with the local worker before a future coordinated release.

## 3. Runs

| # | Moment, Minsk | Command | Exit / outcome |
|---|---|---|---|
| 1 | 2026-12-28 18:15 | `node --test tests/objectives.test.mjs` | 1 then 0 · corrected drop boundary and blast fixture |
| 2 | 2026-12-28 18:16 | `node .work/objective-trials.mjs` | 0 · 96 initial games, obsolete ten-second rule |
| 3 | 2026-12-28 18:21 | `node tests/brief-browser.mjs`, `node tests/interface-browser.mjs` | 0 · six modes, clock and layouts |
| 4 | 2026-12-28 18:31 | `node tests/online-browser.mjs --local --boosts --domination` and `node tests/online-browser.mjs --local --ctf` | 0 · paired states, pause and restart |
| 5 | 2026-12-28 18:41 | `node tests/ai-study.mjs 6` | 0 · 420 openings, all profiles, observed orders checked |
| 6 | 2026-12-28 18:42 | `node tests/effects-browser.mjs` on previous rings | 1 · reproduced oversized death rings |
| 7 | 2026-12-28 18:49 | `node tests/music-browser.mjs` and `node tests/results-browser.mjs` | 0 · touch and hover, results, gamepad and restart |
| 8 | 2026-12-28 18:50 | `npm run build` | 0 · portable game and standalone Queen preview |
| 9 | 2026-12-28 18:51 | `npm test`, `npm run browser`, `node tests/objectives-browser.mjs`, `node tests/interface-browser.mjs --capture`, `node tests/effects-browser.mjs` | 0 · 99 checks and live local sessions |
| 10 | 2026-12-28 18:52 | Both local room commands from row 4, `node .work/kuips-objectives.mjs`, `node .work/queen-offline.mjs`, `node .work/optical.mjs` | 0 · client pairs, 21 KUIPS screens, four Queen views and four digit shapes |
| 11 | 2026-12-28 18:52 | `node tests/objective-trials.mjs` | 0 · 96 complete games under the revised rules |
| 12 | 2026-12-28 18:55 | `npm run build`, `npm test`, `npm run browser`, `node tests/objectives-browser.mjs`, `node tests/music-browser.mjs` | 0 · build 92, final white and gold appearance |

## 4. Checks

Hygiene: 99 Node checks. All 15 catalogues carry both rules and values. The Arabic checks recognize singular and dual point forms. Tests cover simultaneous arrival, allies, no control, faction changes, fractional decay, the 99/100 boundary, 100/100 tie, immunity, collision, blast, starvation, pickup after death, rejection of the old Hunt setting and relay validation. Historical Hunt studies target the v1.4.0 tag.

Functional run: Selected both modes from the menu, confirmed the briefing, used normal flags, paused, resumed, finished and restarted. Map 101 at 960 × 540 gave 10–7 then 8–100 in Domination, and 3–0 then 100–0 carrying the flag. Both results repeated with boosts in the offline edition. Score meters returned to zero on retry. The CLI with a pole on (448,360) showed 12–9 and two separate +1 rates at 18 seconds. Local hosts and guests matched at ticks 1099 and 1104, with a successful guest reload in the boosted trial.

The timer stayed centred to within 0.1 CSS pixels at two, three and four seats. Both nearest group edges were six pixels from it. The aligned bars were four pixels high. Counts from 0 to 10,000 retained their positions. The centre of mass of each team digit in a 16-unit square missed centre by less than .04 units per axis in the high-resolution alpha sample. Passing over the player on desktop still opens the large card above the counters. The joint drawing test showed white neutral points, teal and red held points, and a white contested point with a halo alternating between white and soft gold. The other point retained its red edge. A pole placed on A remained visible at 480 × 270. The white flag's light follows the cloth. Death rings reach radius 9 over .24 seconds, start at half opacity and disappear before .25 seconds. The blast remains unchanged.

AI sample: seeds 101–106, level 4 temperament 3, 1v1, three independent colonies, 2v2 and four independent colonies, with boosts off and on. Both races reached 100 in all 48 games each. Domination took 64–157 seconds, Capture the Flag 107–173 seconds. By the score threshold just one team remained in 30/48 Domination games and 48/48 flag games. These are repeated maps, not a population survey. Survival of all opponents remains a balance concern.

## 5. Found

- The initial ten-second prototype was discarded after the owner's correction. Each zone now pays independently. Losing both drains the meter, including the final fraction. Both races require 100 points. Total extinction or simultaneous full meters produce a draw.
- A small-screen point could cover a pole. Rendering the control points first and attaching the command cloth above the rim preserved the real target and touch coordinates.
- On a touch-only browser, moving the compact player caused a synthetic mouse entry to keep the large card open. Checking hover capability restored collapse. A delayed invitation check also timed out once under concurrent load. Isolated runs of both room modes passed.
- Trial values pending play feedback are the 100-point Domination threshold and one point lost per five seconds without an objective. No respawn, Queen scoring or other future Hunt rules were added.

## 6. Traces

[Engine](../../web/objectives.js) · [checks](../../tests/objectives.test.mjs) · [browser driver](../../tests/objectives-browser.mjs) · [KUIPS](../../design/flow-map.html). Local raw observations are in .work/objective-trials91.jsonl. The Queen concept runs at /queen.html on the KUIPS stand and in dist/Queen.html.

## 7. Verdict

pass — Both objectives and the compact display passed local observation. Publishing and physical-device verification remain separate.
