# Escape closed the whole dialog

[AI] 2026-12-28 15:11 +03:00 · DONE · Severity S2 · Local 1.2.0 during development, Windows 11 and Chromium.

## Repro

Open the language picker in settings and press Escape.

## Expected, actual and cause

Only the list should close. The menu handler also returned home.

## Fix and verification

Give the open native select priority. No change to owner decisions.

- Hygiene · npm test and npm run build
- Functional run · node tests/pickers-browser.mjs. The settings button remained visible after Escape.
- [Acceptance and limits](../testcases/reports/2026-12-28_120.md)
