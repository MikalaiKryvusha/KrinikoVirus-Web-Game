# A nearby opponent pulled viruses out of formation

[AI] 2026-12-28 15:48 +03:00 · DONE · Severity S2 · Local 1.2.0, Windows 11.

## Repro

Move two colonies near each other and remove the flags.

## Expected, actual and cause

The previous engine moved each virus toward the nearest enemy within 44 units. The owner explicitly rejected the behaviour. Removed the approach step. Only active Biophobia can repel an opposing virus at that range.

## Verification

- Hygiene · npm test and npm run build
- Functional run · node tests/front.test.mjs. Identical drift trajectories with a near or far rival. At 12.01 neutral units there was no movement and at 12 there was a collision. Actual flag games are in the play log.
- [Browser and command trials](../testcases/reports/2026-12-28_120.md)

No change to owner decisions.
