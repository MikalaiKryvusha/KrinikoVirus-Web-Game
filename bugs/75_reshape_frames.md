# Bug 75 — The swarm jumps back on the first frame after resize

**Status:** Open · **Severity:** S2 · **Fixing:** this session
**Build:** 324 · **Environment:** Windows, Chromium · **Evidence:** tests/display-input-browser.mjs

## Goal and acceptance

Keep the first interpolated sprite within one unit of its position on the resized field on the resize tick. [D3–4](../testcases/TC_display_input.md).

## Description

The first full frame fits. The following interpolated frame reuses the old positions.

## Steps to reproduce

1. Start a local match at 1264×790, with display set to 120 FPS.
2. Change the window to 1371×729 during play.

## Expected result

The swarm stays on the newly fitted field from the first frame onwards ([bug 66](66_DONE_fullscreen_field.md)).

## Actual result

In the browser the first sprite missed by 5.50 units. A separate resize probe showed errors up to 90.39 units across the swarm.

## Plan

INTENT: the cached positions belong to the old shape. The display cases require interpolation in the new coordinates.

- [ ] Discard the previous poses on a change of field dimensions. Keep normal interpolation, frame pacing and the shared dimensions in rooms.
- [ ] Check the first fractional frame, regular movement and rotation in the browser.
