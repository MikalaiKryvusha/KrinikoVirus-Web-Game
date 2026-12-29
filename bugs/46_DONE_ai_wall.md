# Bug 46 — Retreat into the wall or corner

Severity: S2 · 2026-12-28 23:04–23:06 +03:00 · 1.6.1 (130) · Fixing this session.

[AI] [Two owner observations](../GOAL.md) describe a Grandmaster trapped in a corner and another at the bottom wall. The correction covers all seven levels. No original seed or replay was supplied. Reconstruct the situations with controlled public positions in a match.

## Repro and expected behaviour

Put a smaller colony at each of the four walls and four corners. Approach directly and diagonally with an overwhelming opponent. Check the actual flag and the subsequent path over multiple turns. The retreat must give the swarm room to move along a boundary. Block one exit, mirror it, add an ally and move an opponent's visible flag. Check open-water retreat, normal attack decisions and deterministic replay.

## Cause

The planner projects directly away from the nearest hostile unit and clamps each coordinate to the field. A perpendicular attack or a corner can leave the destination under the retreating swarm. A near-zero attraction gives the enemy time to close in. See [AI constraints](../plans/04_roster.md).

## ✅ STATUS: DONE · 2026-12-29 06:03 +03:00

Released in 2.0.0. **Hygiene:** `npm test`. **Functional run:** tests/edge-retreat.test.mjs, all seven levels leave four walls and four corners, survival of a chase grows with the level. [Report](../testcases/reports/2026-12-29_200.md).

## Decisions made without the owner

None beyond the numbers named above.
