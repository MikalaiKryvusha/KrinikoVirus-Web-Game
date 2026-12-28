# Bug 03 — Guest cannot see the host boost setting

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** 2026-12-28 · **Fixing:** this session

## Repro and evidence

Start an online game with boosts enabled. Read the guest rules before pressing START. Repeat with boosts disabled. Build 21 only wrote data-boosts. The visible text was identical. A text assertion failed on this build.

## Fix and acceptance

Expose the host setting beside the time in the existing guest rules. Leave the boost tutorial in Help.

TWINS: The same opening handles all modes and uses the language selected by the guest.

## Decisions made without the owner

[AI] Expose the host setting beside the time in the existing guest rules.

## ✅ STATUS: DONE (2026-12-28 13:06 +03:00)

Hygiene: reproduced on the earlier build and covered by [the regression check](../tests/online-browser.mjs).

Functional run: `node tests/online-browser.mjs --local` on local Chromium. The guest saw Boosts ×. With --boosts the guest saw Boosts ✓ before START. [Report](../testcases/reports/2026-12-28_110.md).
