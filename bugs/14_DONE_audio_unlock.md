# A first tap could pause a blocked theme

[AI] 2026-12-28 15:11 +03:00 · DONE · Severity S2 · Local 1.2.0 during development, Windows 11 and Chromium.

## Repro

Deny the first play request and click the record.

## Expected, actual and cause

One click must start the theme. The capture handler started playback before the button toggled it off.

## Fix and verification

Leave explicit playback controls to their own handlers. No change to owner decisions.

- Hygiene · npm test and npm run build
- Functional run · node tests/scenes-browser.mjs. One click started the menu theme.
- [Acceptance and limits](../testcases/reports/2026-12-28_120.md)
