# Bug 60 — Gallery used a frozen clock

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 candidate, 2026-12-29
**Fixing:** this session

## Goal and acceptance

108 distinct frames, two different Queen owners and distinct images.

## Symptom and reproduction

After frame pacing, one unique frame in 108. Two different Hunt ticks produced the same still on reshoot. Reproduce on the pre-fix snapshot described in [the audit](../reports/KAIF_AUDIT/2026-12-29_game_capture.md#f60--gallery-used-a-frozen-clock).

## Root cause and fix

`tools/gallery.mjs:71` · `run(0)`

A driver-only binding draws the current view after explicit steps. Leave production pacing intact.

TWINS: [cross-checks and evidence](../testcases/reports/2026-12-29_rules220.md). EXP-0027 · capture timing. HOUSE_RULES.md gallery.
Hygiene: source comparison and focused assertions.
Functional run: `node tools/gallery.mjs swarm hunt-before hunt-after` and the corresponding observed path in the linked report.

## Decisions made without the owner

[AI] A driver-only binding draws the current view after explicit steps. Leave production pacing intact.

## ✅ STATUS: DONE (2026-12-29 16:15 +03:00)
