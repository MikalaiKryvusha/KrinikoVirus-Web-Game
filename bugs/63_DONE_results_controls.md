# Bug 63 — The results screen has its own scroll bar and hint

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 (217)
**Fixing:** this session · [Owner report](../plans/20_interface_light.md)

## Goal and acceptance

The events scroll on the rail used by Music and Help. The hint has the shape, arrow and fade of the music hint. No copy of either control remains.

## Symptom and reproduction

Finish a match, open Events on a tablet. A grey bar of the browser lies over the right edge of the cards. Tap the information button. A panel of another shape appears at once, without an arrow.

## Root cause and fix

INTENT: code has a second hint (#resultTip, toggled by `hidden`, which cannot fade) and plain `overflow:auto`; the owner expects the existing controls; the interface has them, bound to ids in web/music.js, web/main.js and #musicInfo styles.

Both controls moved to web/controls.js and one block of web/style.css, bound to classes. index.html marks the lists, the module attaches the rails. One delegated handler opens and closes every hint.

TWINS: searched `overflow:auto` and `scrollbar` in web/style.css — found the lesson text (thin native bar next to the rail), the boost description, the report table and the colony details. All use the shared rail now. Page containers (#home, #overlay, #library, #roomPanel) and the select popup keep the browser fallback and did not overflow in the checks.

Hygiene: `npm run build`, `npm test`.
Functional run: `node tests/shared-controls-browser.mjs` compares both hints and looks for native bars at 853×533, 568×320 and 390×844. [Report](../testcases/reports/2026-12-29_interface_light.md).

## ✅ STATUS: DONE · 2026-12-29 +03:00
