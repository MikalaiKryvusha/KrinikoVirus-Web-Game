# Bug 77 — Holding Escape resumes a paused match

**Status:** ✅ DONE · **Severity:** S2 · **Fixing:** this session
**Build:** 325 · **Environment:** Local Chromium · **Evidence:** [D6](../testcases/TC_display_input.md)

## Goal and acceptance

One physical press toggles once. Hold Escape in play. The game must stay paused until a new press.

## Result and plan

INTENT: repeated keydown events alternate pause and play. The navigation case requires a distinct press for each action ([bug 27](27_DONE_pause_gesture.md)).

- [x] Ignore repeated Escape before the dialog and menu handlers.
- [x] Verify a held key, a second press and Back in both orientations.

## Decisions made without the owner

[AI] Ignore repeated Escape before handling any dialog. The next physical keydown still toggles pause.

## ✅ STATUS: DONE (2026-12-30 10:34 +03:00)

Hygiene: build and regression checks in [the release report](../testcases/reports/2026-12-30_301.md).

Functional run: Both window orientations and the offline game held pause through a repeated keydown.
