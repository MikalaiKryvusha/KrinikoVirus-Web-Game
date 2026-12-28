# Bug 01 — Living opponents slip through gaps in the swarm

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** c58a11a, 2026-12-28

## Goal and acceptance

Prevent free passage through a defended front. A narrow, stronger group must be able to break through at a one-for-one cost. Preserve allied immunity. Test head-on and converging routes, crowded and boosted movement, and a quiet control.

## Repro and evidence

On a 1280 × 720 field send each side to the opposite start. Use seeds 1–40 and sample every six ticks from 450 through 1200. Count unique viruses with an enemy within 32 units in each of four quadrants at once. At c58a11a, 310 viruses were surrounded. The stricter previous touch test still passed.

## Root cause and plan

INTENT: enemy contact was lethal at 8.5 units, but flags could pull a virus past a nearby defender. The requested behaviour includes active engagement and paid breakthroughs. The earlier guard only checked a pair already touching.

- [x] Check that a lone attacker dies on the first rank and superior numbers can pass after equal losses.
- [x] Measure active approach, movement away from battle, contact boundaries, and crowd cost. Recheck all boosts and replay.

## Decisions made without the owner

Selected a 44-unit range, 75 units per second of local approach and 12-unit mutual contact after comparing several settings. Keep the 16-unit contact grid and the existing scoring rule. See [measurements](../testcases/reports/2026-12-28_front.md).

## ✅ STATUS: DONE (2026-12-28 12:31 +03:00)

Hygiene: four front checks failed on the old algorithm and passed after the change. The latest full suite passed 52 cases.

Functional run: identical Chromium inputs produced 17 kills per side before and 37 after at 14 seconds. A narrow column cleared two defenders with equal losses in the controlled simulation.

TWINS: the only opponent resolution is in web/match.js. Waves still use the same contact test at each knockback substep and do not multiply melee movement. The previous report records the original distance.
