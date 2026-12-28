# Bug 04 — Mirrored controls point in the wrong direction

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** 2026-12-28 · **Fixing:** this session

## Repro and evidence

Choose Arabic, open Harvest, turn on boosts and set the difficulty to 2. At 568×320 in build 21 the right-aligned thumb moved another 18 pixels to the right. The track gradient filled from the left at 25%.

## Fix and acceptance

Mirror the switch travel and gradient with the controls. Keep the playing field in its original orientation.

TWINS: All .level sliders share the fill direction including music volume. The switch is unique.

## Decisions made without the owner

[AI] Mirror the switch travel and gradient with the controls.

## ✅ STATUS: DONE (2026-12-28 13:06 +03:00)

Hygiene: reproduced on the earlier build and covered by [the regression check](../tests/locales-browser.mjs).

Functional run: `node tests/locales-browser.mjs --capture` on local Chromium. English travel was +18 and Arabic travel was −18. In Arabic the 25% fill starts at the right. [Report](../testcases/reports/2026-12-28_110.md).
