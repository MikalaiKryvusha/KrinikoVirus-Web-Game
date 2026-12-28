# Edge swipe resumed a paused match instead of returning home

[AI] 2026-12-28 15:52 +03:00 · DONE · Severity S2 · Local 1.2.0 (70 → 71), Windows 11, Chromium.

## Repro

Start Hunt, pause and swipe inward from the left edge at 844 × 390. Repeat with browser Back and the on-screen return action.

## Expected, actual and cause

The gesture should follow the visible menu action. It previously called the keyboard pause toggle. The dedicated gesture handler now invokes the visible back button. Escape and controller pause still resume.

## Verification

- Hygiene · npm test and npm run build
- Functional run · node tests/navigation-browser.mjs exercises pause and edge drag in both orientations, with a web and an offline game.
- [Acceptance](../testcases/reports/2026-12-28_120.md)

No change to the owner's rule.
