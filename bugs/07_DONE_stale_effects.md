# Bug 07 — Final snapshot retains an eliminated owner's effects

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** build 28 · **Fixing:** this session

## Repro and evidence

Place two friendly viruses at 500 and 575. Push the last enemy at 550 with Autophagy active. Both colonies score once. The result still listed the dead enemy's effect.

## Fix and acceptance

Cleanup ran before the pulse. Clear the colony's slots at extinction together with flags. TWINS: all losses in hunger, combat and blast call lose. Verify the last command snapshot as well as the HUD.

## Decisions made without the owner

[AI] Expire effects on elimination even if the match ends on the same step.

## ✅ STATUS: DONE (2026-12-28 13:08 +03:00)

Hygiene: `node --test tests/boosts.test.mjs` reported two effects before and one after the change.

Functional run: command observation now returns only the survivor's active pulse. Chromium checks the list through pause and rematch. [Report](../testcases/reports/2026-12-28_110.md).
