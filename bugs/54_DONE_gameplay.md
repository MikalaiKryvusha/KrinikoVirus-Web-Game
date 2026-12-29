# Bug 54 — Disputed zones pay during the colour delay

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 candidate, 2026-12-29
**Fixing:** this session

## Goal and acceptance

Income pauses on entry and resumes on exit, even with no change in tint.

## Symptom and reproduction

With two teams present, income changed only after 18 ticks. Seed 2 at tick 5980 gave 61–100, the immediate rate gave 61–99. Reproduce on the pre-fix snapshot described in [the audit](../reports/KAIF_AUDIT/2026-12-29_game_gameplay.md#f54--disputed-zones-pay-during-the-colour-delay).

## Root cause and fix

`web/objectives.js:127` · `for(const p of o.points)if(p.team!==null && !p.contested)o.rates[p.team]++`

Use actual shared occupancy for rate and HUD. Keep the two thresholds for colour.

TWINS: [cross-checks and evidence](../testcases/reports/2026-12-29_rules220.md). EXP-0003 · game clock. README, Domination.
Hygiene: source comparison and focused assertions.
Functional run: `node --test tests/objectives.test.mjs` and the corresponding observed path in the linked report.

## Decisions made without the owner

[AI] Use actual shared occupancy for rate and HUD. Keep the two thresholds for colour.

## ✅ STATUS: DONE (2026-12-29 16:15 +03:00)
