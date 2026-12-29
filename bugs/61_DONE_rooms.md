# Bug 61 — Paused guest retained the opening frame

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 candidate, 2026-12-29
**Fixing:** this session

## Goal and acceptance

Drawn tick, digest and actual tick match after reload, before any resize.

## Symptom and reproduction

A guest rejoined at tick 217. Digest and simulation read 217, drawn state read zero. Reproduce on the pre-fix snapshot described in [the audit](../reports/KAIF_AUDIT/2026-12-29_game_rooms.md#f61--paused-guest-retained-the-opening-frame).

## Root cause and fix

`web/main.js:687` · `if(next==='pause' && state==='play'){drawMatch();hud()}`

Redraw after cancelling gestures and on every replay advance during pause. Preserve frozen clock.

TWINS: [cross-checks and evidence](../testcases/reports/2026-12-29_rules220.md). EXP-0003 · shared pause. Bug 53.
Hygiene: source comparison and focused assertions.
Functional run: `node .work/full-render-1550.mjs` and the corresponding observed path in the linked report.

## Decisions made without the owner

[AI] Redraw after cancelling gestures and on every replay advance during pause. Preserve frozen clock.

## ✅ STATUS: DONE (2026-12-29 16:15 +03:00)
