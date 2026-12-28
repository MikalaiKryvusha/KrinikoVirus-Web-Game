# A preview escaped into the menu

[AI] 2026-12-28 15:11 +03:00 · DONE · Severity S2 · Local 1.2.0 during development, Windows 11 and Chromium.

## Repro

Exclude the menu theme, preview it manually and close the library.

## Expected, actual and cause

The menu must respect zero stars. The draft only checked pool membership.

## Fix and verification

Check rating as well as scene on leaving preview. No change to owner decisions.

- Hygiene · npm test and npm run build
- Functional run · node tests/scenes-browser.mjs. After the fade all media elements were paused.
- [Acceptance and limits](../testcases/reports/2026-12-28_120.md)
