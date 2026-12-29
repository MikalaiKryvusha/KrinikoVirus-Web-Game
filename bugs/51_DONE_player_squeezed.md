# Bug 51 — The compact player loses its controls when three or four colonies play

Severity: S2 · 2026-12-28 23:40 +03:00 · 1.6.1 (130) · Fixing: this session.

[OWNER] «Баг в виджете музыки. Место полно, а он открылся сломанным. Он должен жить в своем потоке поверх игры. Вероятно, ломаетсч от поворотов устройства туда сюда, от пересчетов браузером вьюпорта и выходов/входов в полноэкранный режим.» <!-- attribution-ok: current chat, 2026-12-28 23:40 +03:00 -->

## Cause

Three container queries in web/style.css tied the card to the HUD. With three or four seats on a stage up to 1100 CSS pixels wide they narrowed it to `88cqw - 600px` and hid the ratings and the skip button, while the height stayed the same. The screenshot gives a card of 0.143 of the stage width, which matches a stage of about 1065 pixels. A rotation, browser bars and fullscreen change the stage width, so the card switched between both looks.

The rule contradicted the 18:41 and 19:57 requirements in [GOAL.md](../GOAL.md). The player lives above the game and may cover the score.

## Fix and acceptance

Remove the dependency. The compact card shows the title, five stars and the skip button at every stage width and seat count, with an unchanged aspect ratio. `node tests/viewport-browser.mjs` checks it through rotations and fullscreen.

## ✅ STATUS: DONE · 2026-12-29 06:03 +03:00

Released in 2.0.0. **Hygiene:** `npm test`. **Functional run:** tests/roster-browser.mjs, tests/interface-browser.mjs, tests/music-browser.mjs, the small player keeps its size with two to four colonies. [Report](../testcases/reports/2026-12-29_200.md).

## Decisions made without the owner

None beyond the numbers named above.
