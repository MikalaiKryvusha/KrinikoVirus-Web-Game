# The first tap after an edge swipe was lost

[AI] 2026-12-28 15:13 +03:00 · DONE · Severity S2 · Local 1.2.0 (60 → 61), Windows 11, Chromium.

## Repro

Use a horizontal edge drag in setup, return to the menu and tap Help.

## Expected, actual and cause

Help should open. The browser received touchstart and touchend without a click. Keyboard Back and mouse controls worked. Cancelling horizontal scrolling only on the edge drag restored the next tap.

## Fix and verification

Prevent inertial scrolling on a horizontal edge gesture outside form controls. No change to owner decisions.

- Hygiene · npm test and npm run build
- Functional run · node tests/navigation-browser.mjs. Help opened on the first tap after both landscape and rotated swipes.
- [Report](../testcases/reports/2026-12-28_120.md)
