# Bug 08 — Held gamepad input stops guest simulation

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** 1.1.0 (33) · **Fixing:** this session

## Repro and evidence

Delay the guest confirmation by 350 ms and hold A for 500 ms. The frame loop tried to read tagName from an empty focus list. Build 33 threw TypeError. Guard the empty list before dispatch.

TWINS: the dialog keyboard loop already handles an empty list. The gamepad loop now does too.

## Decisions made without the owner

[AI] Ignore input while there are no actionable controls.

## ✅ STATUS: DONE (2026-12-28 13:33 +03:00)

Hygiene: game and worker checks passed.

Functional run: `node tests/online-browser.mjs --local --boosts` on build 34 continued after holding A. Both clients matched at tick 742. [Report](../testcases/reports/2026-12-28_110.md).
