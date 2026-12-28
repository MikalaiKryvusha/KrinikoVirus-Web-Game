# Back could not close the host waiting screen

[AI] 2026-12-28 15:48 +03:00 · DONE · Severity S2 · Local 1.2.0, Windows 11.

## Repro

Start a room with a guest and confirm on the host only. Press Back while waiting.

## Expected, actual and cause

The browser restored the shared waiting screen even when the host could leave via the visible button. Both the browser and swipe now invoke the visible back action.

## Verification

- Hygiene · npm test and npm run build
- Functional run · node tests/online-browser.mjs --local --waiting. The host and guest both returned home.
- [Browser and command trials](../testcases/reports/2026-12-28_120.md)

No change to owner decisions.
