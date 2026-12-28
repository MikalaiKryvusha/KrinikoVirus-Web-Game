# Forward restored an empty invitation screen

[AI] 2026-12-28 15:48 +03:00 · DONE · Severity S2 · Local 1.2.0, Windows 11.

## Repro

From setup, invite a guest, press Back, Forward and Back.

## Expected, actual and cause

Forward kept the panel hidden and consumed another Back. The host now restores the pending ticket for that seat.

## Verification

- Hygiene · npm test and npm run build
- Functional run · node tests/online-browser.mjs --local. The same invitation appeared and Back restored the roster.
- [Browser and command trials](../testcases/reports/2026-12-28_120.md)

No change to owner decisions.
