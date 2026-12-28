# Bug 43 — Playback interrupted an active dismissal gesture

[AI] S2 · 2026-12-28 21:58 +03:00 · Fixed for 1.6.0. [Cases](../testcases/TC_music_160.md).

Start a left swipe on the fourth star while the menu theme is loading. Let playback start and release outside the player. Chromium kept the card expanded on 122 because rendering replaced the captured button. Earlier trials also showed the next tap being consumed after a fling.

## DONE · 2026-12-28 21:58 +03:00

Hygiene: TWINS: both star groups use drawStars. Keep the current buttons while updating their rating and labels. Suppress inertial scrolling only during a player swipe.

Functional run: `node tests/music-swipe-browser.mjs` passed on 123 across the player, record, rating and skip controls, including the pending transfer and the rotated viewport. The field received no touches. Music continued.

## Decisions made without the owner

[AI] Measure along the landscape axis. Require a predominantly leftward gesture. Adapt the threshold to the smallest compact card.
