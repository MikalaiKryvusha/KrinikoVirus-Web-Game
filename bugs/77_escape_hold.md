# Bug 77 — Holding Escape resumes a paused match

**Status:** Open · **Severity:** S2 · **Fixing:** this session
**Build:** 325 · **Environment:** Local Chromium · **Evidence:** [D6](../testcases/TC_display_input.md)

## Goal and acceptance

One physical press toggles once. Hold Escape in play. The game must stay paused until a new press.

## Result and plan

INTENT: repeated keydown events alternate pause and play. The navigation case requires a distinct press for each action ([bug 27](27_DONE_pause_gesture.md)).

- [ ] Ignore repeated Escape before the dialog and menu handlers.
- [ ] Verify a held key, a second press and Back in both orientations.
