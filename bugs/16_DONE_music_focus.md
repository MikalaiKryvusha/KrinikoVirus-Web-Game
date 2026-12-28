# Rating a track lost keyboard focus

[AI] 2026-12-28 15:11 +03:00 · DONE · Severity S2 · Local 1.2.0 during development, Windows 11 and Chromium.

## Repro

Use Enter on the last star of track seven.

## Expected, actual and cause

Focus should stay on that star. Rebuilding the list left focus on the document body.

## Fix and verification

Restore the focused button by index without scrolling. No change to owner decisions.

- Hygiene · npm test and npm run build
- Functional run · node tests/controls-browser.mjs. The seventh track retained focus and its new rating.
- [Acceptance and limits](../testcases/reports/2026-12-28_120.md)
