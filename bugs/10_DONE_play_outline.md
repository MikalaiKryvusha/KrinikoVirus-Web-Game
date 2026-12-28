# Bug 10 — Uneven launch button rim

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** origin/main · **Fixing:** this session

## Repro and evidence

The owner's GitHub screenshot at 2026-12-28 13:27 +03:00 showed an offset PLAY button. Rasterize the SVG and measure all four insets. At natural width they were 4/4/3/8 px. Centre the face, clip path, icon and label.

TWINS: both design/play-en.svg and design/play-ru.svg used the same offset. Check both.

## Decisions made without the owner

[AI] Preserve the outer dimensions. Allow one pixel of rounding for resized assets.

## ✅ STATUS: DONE (2026-12-28 13:32 +03:00)

Hygiene: the bilingual header check passed.

Functional run: `node tests/readme-browser.mjs --capture` returned 4/4/4/4 at 520 and 460 px, 2/2/2/3 at 328 px. [Report](../testcases/reports/2026-12-28_110.md).
