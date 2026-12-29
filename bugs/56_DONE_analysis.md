# Bug 56 — Forecast checked at the wrong time

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 candidate, 2026-12-29
**Fixing:** this session

## Goal and acceptance

Even the final 1, 25 and 80 ticks bound the forecast. Each level keeps its baseline lookahead.

## Symptom and reproduction

A 20 s forecast at tick 275 included 22.5 s of combat. With 25 ticks left in Survival the model simulated 60. Reproduce on the pre-fix snapshot described in [the audit](../reports/KAIF_AUDIT/2026-12-29_game_analysis.md#f56--forecast-checked-at-the-wrong-time).

## Root cause and fix

`web/mind.js:92` · `const dt=STEP_SECONDS`

Clamp the partial step and use the elapsed time of the chosen route. Keep the configured horizon separately.

TWINS: [cross-checks and evidence](../testcases/reports/2026-12-29_rules220.md). EXP-0020 · forward model. Plan 14.
Hygiene: source comparison and focused assertions.
Functional run: `node --test tests/mind.test.mjs tests/skills.test.mjs` and the corresponding observed path in the linked report.

## Decisions made without the owner

[AI] Clamp the partial step and use the elapsed time of the chosen route. Keep the configured horizon separately.

## ✅ STATUS: DONE (2026-12-29 16:15 +03:00)
