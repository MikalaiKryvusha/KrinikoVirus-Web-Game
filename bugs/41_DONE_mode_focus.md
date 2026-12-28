# Bug 41 — The mode list starts with a selection and can show two highlights

> **Created:** 2026-12-28 · **Severity:** S2 · **Status:** Fixed for 1.6.0

[AI] [Owner report and screenshot, 21:26](../GOAL.md). Open the mode list from Play. Last standing appears pressed before any input. A swipe or moving the mouse to Survival can light a second card. On return or reload expect no initial selection. Keep the saved duration for each mode and allow only the current touch, keyboard, mouse or gamepad target to be highlighted.

## Evidence and cause

The 1.5.0 public browser probe measured the active colour on both Last standing and Survival. The first came from aria-pressed on a saved or default mode. The second came from hover, which touch browsers can retain after a swipe. The controller also focused the stored mode as the list opened.

## DONE · 2026-12-28 21:47 +03:00

Hygiene: TWINS: removed both stored-mode activation styles and the initial controller focus. Review also caught a controller outline left on Back during mouse navigation. Focus now leaves that button with its outline.

Functional run: [Mode driver](../tests/mode-focus-browser.mjs) verified neutral entry, return, touch cancellation, focus handoff, saved seven-minute duration, and deliberate selection. [Report](../testcases/reports/2026-12-28_160.md).

## Decisions made without the owner

[AI] On entry the controller's first navigation or confirmation targets the first mode. A subsequent confirmation opens setup. Retain the saved time for each mode.

## Follow-up · 2026-12-28 22:06 +03:00

On 125 a fast horizontal swipe of 80 px on Survival followed by a tap on Hunt 140 ms later left the tap without a click. The 126 handler suppresses horizontal fling while retaining vertical scrolling. The browser then delivered the click and opened setup on the first tap.
