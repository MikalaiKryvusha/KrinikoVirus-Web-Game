# An old relay lost custom time

[AI] 2026-12-28 15:11 +03:00 · DONE · Severity S2 · Local 1.2.0 during development, Windows 11 and Chromium.

## Repro

Join a room served by the older worker and select a one-minute game.

## Expected, actual and cause

The selected duration must reach both players. Older relays dropped minutes and both started at five.

## Fix and verification

Announce supportsMinutes. Reject custom values on an older relay with a localized five-minute alternative. No change to owner decisions.

- Hygiene · npm test and npm run build
- Functional run · node tests/online-browser.mjs --local --legacy. The browser displayed 5:00 in the notice, then both accepted a one-minute retry after capability recovery.
- [Acceptance and limits](../testcases/reports/2026-12-28_120.md)
