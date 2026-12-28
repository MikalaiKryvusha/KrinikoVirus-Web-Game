# Colour selector intercepted team taps

[AI] 2026-12-28 15:11 +03:00 · DONE · Severity S2 · Local 1.2.0 during development, Windows 11 and Chromium.

## Repro

Tap team 2 at 568 × 320 after narrowing the picker.

## Expected, actual and cause

The number list should open. A transparent native colour label received taps outside its rectangle.

## Fix and verification

Clip the hidden select hit area to the swatch container. No change to owner decisions.

- Hygiene · npm test and npm run build
- Functional run · node tests/interface-browser.mjs --capture. Team 3 and then 2 selected successfully.
- [Acceptance and limits](../testcases/reports/2026-12-28_120.md)
