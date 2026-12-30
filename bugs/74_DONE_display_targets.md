# Bug 74 — Taps miss a visible flag during the Push and a turn

**Status:** ✅ DONE · **Severity:** S2 · **Fixing:** this session
**Build:** 324 · **Environment:** Chromium 1264×790, fresh local game · **Evidence:** tests/display-input-browser.mjs

## Goal and acceptance

Preserve the visible target during animation. D1 and D2 of [the display cases](../testcases/TC_display_input.md) require the flag count to fall from one to zero, with the underlying match unchanged by drawing.

## Description

Pressing the cloth creates another flag while the Push bends the field. A turning flag can also miss a mouse click until it settles.

## Steps to reproduce

1. Plant a flag on the right of the field.
2. Click the cloth when a distant colony takes the Push.
3. In a separate attempt leave two neighbours facing apart. Remove the first and click the second as it turns.

## Expected result

The visible flag disappears (GOAL, 22:47).

## Actual result

The cloth moved from (1068,469) to (1138,510). A mouse click and a touch both left two flags. A mouse click on the turning cloth, RGB 59,217,201, also left two.

## Plan

INTENT: input uses a static field and the final flag direction. GOAL and the browser exercise require the cloth under the pointer to receive the command.

- [x] Use the last displayed transform and the lens displacement for pointer input. Keep gamepad commands in field coordinates.
- [x] Use the displayed cloth widths in both hit testing and the score overlay. Check mouse, touch and the stationary control.

Risk: two versions of the lens may drift. Exercise actual pixels without reading GPU memory during play.

## Decisions made without the owner

[AI] Use the current cloth width and map pointer pixels through the last rendered camera and the central sample of the lens. One list of effects now serves the jolt, drawing and input. The shader splits the red and blue rims, so the central channel represents the target.

## ✅ STATUS: DONE (2026-12-30 10:34 +03:00)

Hygiene: build and regression checks in [the release report](../testcases/reports/2026-12-30_301.md).

Functional run: Mouse and touch each removed the displaced flag. Clicking the turning cloth left zero flags. Chromium and WebKit.
