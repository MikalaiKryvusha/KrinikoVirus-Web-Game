# Bug 05 — Fullscreen overlaps the boost tab

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** 2026-12-28 · **Fixing:** this session

## Repro and evidence

Use a 390×844 portrait viewport. Tap Help then Boosts. Compare the two button rectangles. Build 26 failed the overlap check on the rotated stage. The wider nine-icon guide occupied the fullscreen corner.

## Fix and acceptance

Keep the navigation inset through the full compact layout width.

TWINS: Both tabs share the same inset. The fullscreen button remains available on every screen.

## Decisions made without the owner

[AI] Keep the navigation inset through the full compact layout width..

## ✅ STATUS: DONE (2026-12-28 13:06 +03:00)

Hygiene: reproduced on the earlier build and covered by [the regression check](../tests/interface-browser.mjs).

Functional run: `node tests/interface-browser.mjs` on local Chromium. Both tabs cleared fullscreen in four viewports including 390×844 and 568×320. [Report](../testcases/reports/2026-12-28_110.md).
