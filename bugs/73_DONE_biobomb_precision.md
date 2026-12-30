# Bug 73 — Fire and spores depend on the fragment shader's integer precision

**Status:** ✅ DONE · **Severity:** S2 · **Fixing:** this session
**Build:** 3.0.0 (321) · **Environment:** Chromium, constrained integer sample · **Evidence:** [investigation](../researches/20_blast_shader.md)

## Goal and acceptance

Keep the procedural fire and spores across permitted integer widths. The browser must receive a 32-bit precision declaration in each shader using the same noise algorithm. The existing fire and halo checks must pass. [Cases](../testcases/TC_biobomb.md).

## Description

[AI] A narrow intermediate removes the burning cloud while the camera and wave still run. It also removes texture in the menu and dithering in the rays.

## Steps to reproduce

1. Start a game against the computer with boosts on.
2. Observe the first 0.2 seconds of a BioBomb on a renderer that stores the intermediate in 16 bits.

## Expected result

Torn flames and outward sparks accompany the front as in [plan 21](../plans/21_blast_effects.md).

## Actual result

With the final noise integer constrained to its low 16 bits, no fire samples remained at 0.2 s, compared with 63% in the desktop reference. This models one failure mode, not a physical GPU run.

## Plan · 2026-12-30 10:03 +03:00

- [x] Check the actual shaders sent to WebGL in tests/blast-browser.mjs.
- [x] Specify integer precision in both fragments, check fire, menu and rays.

Risk: a desktop renderer can silently supply 32 bits even with the missing declaration. Check the source reaching WebGL as well as pixels.

## Decisions made without the owner

[AI] Set the default for both fragment programs using the integer sample. Keep the existing algorithm and generated backgrounds.

## ✅ STATUS: DONE (2026-12-30 10:12 +03:00)

Hygiene: TWINS: searched for 1597334677u and 2246822519u. One other implementation in web/paint.js supplies both the menu and the rays. All three compiled fragments now request high precision.

Functional run: [Chromium and WebKit, actual submitted sources and field pixels](../testcases/reports/2026-12-30_biobomb.md). Hardware-specific behaviour remains unmeasured.
