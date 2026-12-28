# Repeated browser Back dropped the running game

[AI] 2026-12-28 15:13 +03:00 · DONE · Severity S2 · Local 1.2.0 (60 → 61), Windows 11, Chromium.

## Repro

Start a round, go Back, resume, repeat twice.

## Expected, actual and cause

Back should pause each time. The old code used one history entry per pause without replacing it. The third Back left the site.

## Fix and verification

Restore the roster entry on resume, return to setup from the local briefing and synchronize the menu on manual pause exit. No change to owner decisions.

- Hygiene · npm test and npm run build
- Functional run · node tests/navigation-browser.mjs. Three successive cycles stayed on the same game in the web and offline builds.
- [Report](../testcases/reports/2026-12-28_120.md)
