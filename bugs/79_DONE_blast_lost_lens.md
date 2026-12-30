# Bug 79 — Losing the lens mid-frame interrupts the match

**Status:** ✅ DONE · **Severity:** S2 · **Fixing:** this session
**Build:** 328 · **Environment:** Windows, injected WebGL loss · **Evidence:** [run](../testcases/reports/2026-12-30_301.md)

## Goal and acceptance

Keep the plain frame if the context dies between preparing and drawing a blast. Keep the camera transform for pointer events.

## Steps and actual result

Start a match, trigger a bomb, lose the graphics context while drawing the field and deny the replacement context. A nonempty event list outlives the renderer. The console reports `Cannot destructure property 'el' of 'lens' as it is null` at web/blast.js:220.

## Plan

INTENT: a second context check may invalidate the earlier selection. EXP-0041 requires the game to retain the ordinary field.

- [x] Reproduce loss between the two passes, including a failed replacement, in tests/recovery-browser.mjs.
- [x] Recheck availability before accessing the lens. Verify a plain frame and no exception. Keep ordinary GPU and fallback rendering.

## Decisions made without the owner

[AI] Retain the camera transform and drop only the missing lens until drawing recovers. No retry loop.

## ✅ STATUS: DONE (2026-12-30 10:35 +03:00)

Hygiene: a synthetic context loss threw on 328 and retained the frame on 329.

Functional run: Chromium and WebKit lost the active context, failed to replace it and returned identical canvas pixels. The rest of the recovery suite passed.
