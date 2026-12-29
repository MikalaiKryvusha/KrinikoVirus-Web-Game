# Bug 57 — Hunger created a grudge against an uninvolved rival

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 candidate, 2026-12-29
**Fixing:** this session

## Goal and acceptance

Hunger creates zero grudges. Only the credited attacker receives one.

## Symptom and reproduction

At tick 110 of Survival seed 1, no kills but a grudge of 0.3337. With three or more players this changes attack choices. Reproduce on the pre-fix snapshot described in [the audit](../reports/KAIF_AUDIT/2026-12-29_game_analysis.md#f57--hunger-created-a-grudge-against-an-uninvolved-rival).

## Root cause and fix

`web/ai.js:221` · `now.grudge[rival.id]=Math.min(1,now.grudge[rival.id]+exact(Math.min(1,blow)))`

Count losses by attacker when kills are awarded. Keep emotional reactions separate.

TWINS: [cross-checks and evidence](../testcases/reports/2026-12-29_rules220.md). EXP-0024 · forward model. Plan 14, memory of opponents.
Hygiene: source comparison and focused assertions.
Functional run: `node --test tests/mind.test.mjs` and the corresponding observed path in the linked report.

## Decisions made without the owner

[AI] Count losses by attacker when kills are awarded. Keep emotional reactions separate.

## ✅ STATUS: DONE (2026-12-29 16:15 +03:00)
