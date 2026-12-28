# Browser Back left the site from a direct invitation

[AI] 2026-12-28 15:48 +03:00 · DONE · Severity S2 · Local 1.2.0, Windows 11.

## Repro

Open a room link in a fresh tab, then press browser Back.

## Expected, actual and cause

The first entry had no in-game parent, so Back left play entirely. A separate parent now keeps the link fragment off the home entry.

## Verification

- Hygiene · npm test and npm run build
- Functional run · node tests/navigation-browser.mjs. Back opened home and Forward offered the same invitation without automatically joining.
- [Browser and command trials](../testcases/reports/2026-12-28_120.md)

No change to owner decisions.
