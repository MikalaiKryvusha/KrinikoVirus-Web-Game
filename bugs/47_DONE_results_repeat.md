# Bug 47 — Silence after the results theme ends

Severity: S2 · 2026-12-28 23:07 +03:00 · Fixing this session.

[AI] [Owner report](../GOAL.md). The single results recording should repeat on the scoreboard. The old transition calls next() in the last second of playback, replacing the audio element. Test a browser that denies a second play request without a gesture. Use the actual recording and seek into its final second twice. Expect the same element to wrap and advance, one audible voice, no player recall, and working user pause, exclusion and scene transitions.

## ✅ STATUS: DONE · 2026-12-29 06:03 +03:00

Released in 2.0.0. **Hygiene:** `npm test`. **Functional run:** tests/scenes-browser.mjs, the results theme wraps twice on each of four results. [Report](../testcases/reports/2026-12-29_200.md).

## Decisions made without the owner

None beyond the numbers named above.
