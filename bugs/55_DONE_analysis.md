# Bug 55 — Long games were ranked by population

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 candidate, 2026-12-29
**Fixing:** this session

## Goal and acceptance

The 200 s pair agrees with ai-log at the same cutoff.

## Symptom and reproduction

A truncated Survival pair 7:4 with seed 1 gave 50% in the ladder and 25% by the actual records. This affects the 200 s cutoff, not the normal two-minute run. Reproduce on the pre-fix snapshot described in [the audit](../reports/KAIF_AUDIT/2026-12-29_game_analysis.md#f55--long-games-were-ranked-by-population).

## Root cause and fix

`tools/ai-ladder.mjs:24` · `m.objective?teamScores(m).get(p.team):p.count`

Use teamScores except for last. Keep the game outcome on a completed round.

TWINS: [cross-checks and evidence](../testcases/reports/2026-12-29_rules220.md). EXP-0026 · rating noise. tools/README.md.
Hygiene: source comparison and focused assertions.
Functional run: `node tools/ai-ladder.mjs --modes survival --pairs 7:4 --minutes 5 --seeds 1 --workers 2` and the corresponding observed path in the linked report.

## Decisions made without the owner

[AI] Use teamScores except for last. Keep the game outcome on a completed round.

## ✅ STATUS: DONE (2026-12-29 16:15 +03:00)
