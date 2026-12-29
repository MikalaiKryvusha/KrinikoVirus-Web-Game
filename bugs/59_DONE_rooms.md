# Bug 59 — Roster changed during Start

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 candidate, 2026-12-29
**Fixing:** this session

## Goal and acceptance

Rejected start allows retry. While pending, the roster stays frozen and B cannot leave.

## Symptom and reproduction

Start 200, revoke 403 after editing a guest. Host went home and guest entered briefing. Reproduce on the pre-fix snapshot described in [the audit](../reports/KAIF_AUDIT/2026-12-29_game_rooms.md#f59--roster-changed-during-start).

## Root cause and fix

`web/main.js:960` · `$('boosts').disabled=$('minutes').disabled=true`

Freeze setup and Back while starting. Re-enable editing on refusal.

TWINS: [cross-checks and evidence](../testcases/reports/2026-12-29_rules220.md). EXP-0009 · confirmation. Bug 26.
Hygiene: source comparison and focused assertions.
Functional run: `node tests/room-start-browser.mjs` and the corresponding observed path in the linked report.

## Decisions made without the owner

[AI] Freeze setup and Back while starting. Re-enable editing on refusal.

## ✅ STATUS: DONE (2026-12-29 16:15 +03:00)
