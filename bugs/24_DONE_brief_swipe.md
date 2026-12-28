# A swipe missed the local briefing

[AI] 2026-12-28 15:48 +03:00 · DONE · Severity S2 · Local 1.2.0, Windows 11.

## Repro

Swipe at the screen edge before confirming a local round.

## Expected, actual and cause

The browser handled the briefing but the gesture skipped it. Both now follow the browser history entry.

## Verification

- Hygiene · npm test and npm run build
- Functional run · node tests/navigation-browser.mjs. The roster appeared on the web and offline after rebuilding both files.
- [Browser and command trials](../testcases/reports/2026-12-28_120.md)

No change to owner decisions.
