# Bug 06 — A pulse repeats distant protected combat

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** build 28 · **Fixing:** this session

## Repro and evidence

Two enemies with Berserk at x 900 and 910 survive initial contact. A pulse from x 500 moves another virus. Both distant viruses died in the same step. Expected zero kills, observed one per side.

## Fix and acceptance

Save previous positions of moving targets. A push substep must resolve only newly touching opponents. TWINS: both Push and BioBomb use the same substeps. The regular collision pass remains unchanged.

## Decisions made without the owner

[AI] Keep the previous positions only during a pulse.

## ✅ STATUS: DONE (2026-12-28 13:08 +03:00)

Hygiene: `node --test tests/boosts.test.mjs` rejected both distant losses on the old algorithm. After the fix the distant pair survived until the next regular step.

Functional run: Chromium collected both pulses and Berserk through flags. The distant pair is an isolated simulation check. [Report](../testcases/reports/2026-12-28_110.md).
