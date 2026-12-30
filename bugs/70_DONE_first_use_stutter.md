# Bug 70 — The picture stops when a boost shows for the first time

**Status:** ✅ DONE, published in 3.0.0 on 2026-12-30 · **Severity:** S2 · **Version/build:** the blasts and Budding are new in 3.0.0, the icon stutters in 2.2.0 too
**Fixing:** this session · **Found by:** the independent judge of round 5, 2026-12-30. The icon was found while checking the fix.

[OWNER] 2026-12-29 22:06 +03:00. «Так как много изменений в рендерере графики было, то важно этот код хорошо проревьювить и отполировать, сделать качественным, устранить баги и неоптимальные места, сделать оптимально, эффективно, надежно» <!-- attribution-ok: current chat, 2026-12-29 22:06 +03:00 -->

## Symptom and reproduction

Longest gap between two frames in a running match, field 1706×1066, RTX 5070 Ti, processor slowed six times for Budding. A calm match has 18 to 22 ms.

| First time | Before | Now | Script in .work/strict/render5b/ |
|---|---:|---:|---|
| Budding, first colony | 62–65 ms | 20–30 ms | pickup.mjs --budding --slow |
| Budding, second colony | 54–59 ms | 20–21 ms | the same |
| BioBomb | 27–31 ms | 18 ms | firstblast.mjs |
| Icon of a boost on the field | 28–45 ms | no gap | hiccup.mjs |

## Root cause and fix

INTENT: prepareBlasts() promises that a match does not stutter on a blast; it compiles the shader but draws nothing, and the first draw still costs time. The pictures of Budding, 640 for each colour, are made at the pickup. Plan 21 says the first pickup causes no pause.

loudMoment() in web/paint.js makes nine moments that hold everything a match can show. web/main.js paints one of them a frame behind the briefing and the real field over it in the same frame, so nobody sees them. The same happens after the graphics process of the browser has ended.

TWINS: searched every picture that is made at its first use, spots, streaks, wheels, halos, sprites, rings, the sphere and the crest, and everything paint() draws only at times. hiccup.mjs watched three matches of 25 seconds in Deathmatch, Hunt, Capture the Flag and Domination.

## The other findings of round 5, all fixed in the same build

- The large ring of a free flag in the upper right corner stood below the buttons, where nobody could take the flag. It now stands where the flag lies.
- After the end of the graphics process the pictures of the help and the badges of carried boosts come back.
- At 60 frames a second the first seconds of a match repeated a picture and then jumped. Positions between two steps are now drawn at every rate, also when a frame brings two or three steps.
- Added light lies in the same layer as the swarm, all colonies of Survival share one light map. Autophagy needs one command, it was two. Four overgrown colonies need two, it was five.
- A lost context opens one new one, not two.
- A window that moves to a screen of another density gets a sharp field.

Hygiene: every check was red on build 303, tests/blast-browser.mjs (nothing is made or uploaded at a first pickup), tests/fps-browser.mjs (157 uneven steps, every frame moves the picture alike), tests/recovery-browser.mjs, tests/looks-browser.mjs, tests/swarm-browser.mjs.
Functional run: 42 browser suites on build 313, drawing also in WebKit, three room scenarios, read by eye: the swarm with all seven boosts drawn both ways looks the same.

## Decisions made without the owner

[AI] Drawing between two steps shows the match 8 ms later on average at 60 frames a second, as it did at 120. In exchange no picture repeats.

## ✅ STATUS: DONE (2026-12-30 05:58 +03:00)

[Published and checked](../testcases/reports/2026-12-30_300_public.md).
