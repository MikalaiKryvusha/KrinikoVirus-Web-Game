# Bug 48 — The field stretches when the screen changes shape during a match

Severity: S2 · 2026-12-28 23:13 +03:00 · 1.6.1 (130) and 1.7.0 (135) · Fixing: this session.

[OWNER] «И есть какой-то баг с версткой и растяжением на весь экран, иногда игру искажает словно растягивает, и пропорции неправильные. Где-то на переворотах устройства это происходит и переходах в полный экран и обратно, словно неверно игра рсчитывает размеры вьюпорта.» <!-- attribution-ok: current chat, 2026-12-28 23:13 +03:00 -->

## Repro

Start a match in a browser window, then enter fullscreen or rotate the device. `node tests/viewport-browser.mjs` measures the drawn scale on both axes. Before the fix, a match started at 1280×720 was drawn with these vertical to horizontal ratios.

| Screen after the start | Ratio |
|---|---|
| 1280×720, unchanged | 1.000 |
| 1280×800, fullscreen | 1.111 |
| 800×1200, portrait with browser bars | 1.185 |
| 1280×690, taller browser bars | 0.958 |

The owner's tablet screenshot shows a 1.6 screen at 0:11 with every swarm and icon taller than wide.

## Root cause

The world takes the shape of the screen once, when the match is created. `resize()` in web/main.js then mapped it to the new canvas with separate horizontal and vertical factors. An online guest inherits the host's world and gets the same distortion on any screen of another shape.

A second path keeps the wrong scale. `resize()` returns early when the canvas size is unchanged, so a rematch started from the scoreboard gets a new world size but the transform of the previous one.

## Acceptance

At every step of window, fullscreen, portrait and back, both axes use one scale and the whole world is visible. A flag lands under the finger in each layout. A rematch fills the screen again. An online guest with another screen shape sees round viruses. The frame time stays within the existing check.

## ✅ STATUS: DONE · 2026-12-29 06:03 +03:00

Released in 2.0.0. **Hygiene:** `npm test`. **Functional run:** tests/viewport-browser.mjs, rotation, fullscreen and browser bars keep the proportions. [Report](../testcases/reports/2026-12-29_200.md).

## Decisions made without the owner

None beyond the numbers named above.
