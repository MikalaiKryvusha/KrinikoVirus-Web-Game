# Open picker lost after rotation

[AI] 2026-12-28 15:13 +03:00 · DONE · Severity S2 · Local 1.2.0 (60 → 61), Windows 11, Chromium.

## Repro

Open the minutes selector in 844 × 390. Rotate to 320 × 568.

## Expected, actual and cause

All rows should stay reachable. The still-open list used a landscape anchor beyond the new viewport. The focused node was an option.

## Fix and verification

Recompute the closest select on resize. No change to owner decisions.

- Hygiene · npm test and npm run build
- Functional run · node tests/pickers-browser.mjs. After both rotations the checked option stayed visible. The final choice 10:00 was reachable.
- [Report](../testcases/reports/2026-12-28_120.md)
