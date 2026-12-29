# Bug 50 — Flags of several colonies hide behind one another

Severity: S2 · 2026-12-28 23:21 +03:00 · 1.6.1 (130) · Fixing: this session.

[AI] [Owner report and the three requirements](../GOAL.md). Computer players aim at the exact centre of a growth site, a pickup or a control point, so up to four poles share one coordinate. The wave of the cloth depends on the position alone, so stacked flags also move in step and the last one covers the rest completely.

## Acceptance

1. No two poles share a coordinate, whether planted, dragged or moved by an AI. The later one stands right beside the first, inside the field. Replays and both sides of a room agree.
2. Every flag waves with its own period and shape. The wave stays continuous during a drag and after a room replay.
3. A flag above others turns slightly transparent, with a smooth change in both directions. Up to four flags in a stack can be told apart. A flag with nothing beneath it stays opaque.

## ✅ STATUS: DONE · 2026-12-29 06:03 +03:00

Released in 2.0.0. **Hygiene:** `npm test`. **Functional run:** tests/poles.test.mjs, tests/overlap-browser.mjs, no two flags share a spot, a flag above others lets them show. [Report](../testcases/reports/2026-12-29_200.md).

## Decisions made without the owner

None beyond the numbers named above.

## Follow-up · 2026-12-29 11:36 +03:00

[AI] The [new request](../plans/01_foundation.md#battle-backgrounds-and-flags--2026-12-29) retires the fade in item 3. The other two requirements remain in force.
