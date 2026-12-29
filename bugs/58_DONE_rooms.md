# Bug 58 — An obsolete slot survived cancellation

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 candidate, 2026-12-29
**Fixing:** this session

## Goal and acceptance

Only seat 2 remains and both clients can start.

## Symptom and reproduction

Replacing a guest during create issued two invitations. Seats 1 and 2 instead of 2, followed by Start 409. Reproduce on the pre-fix snapshot described in [the audit](../reports/KAIF_AUDIT/2026-12-29_game_rooms.md#f58--an-obsolete-slot-survived-cancellation).

## Root cause and fix

`web/network.js:146` · `await s.creating`

Check promise identity after creation and on failure. Preserve reuse of valid tickets.

TWINS: [cross-checks and evidence](../testcases/reports/2026-12-29_rules220.md). EXP-0017 · delayed request. Bug 11.
Hygiene: source comparison and focused assertions.
Functional run: `node tests/room-start-browser.mjs` and the corresponding observed path in the linked report.

## Decisions made without the owner

[AI] Check promise identity after creation and on failure. Preserve reuse of valid tickets.

## ✅ STATUS: DONE (2026-12-29 16:15 +03:00)
