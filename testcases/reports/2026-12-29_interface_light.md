# Test run report — Shared controls, white flag, golden light

**Created:** 2026-12-29 18:05 +03:00 · **Run by:** Claude · **Version/build:** 2.2.0 (229), unpublished

## 1. Work

[Plan 20](../../plans/20_interface_light.md), [bug 63](../../bugs/63_DONE_results_controls.md), [bug 64](../../bugs/64_DONE_white_pole.md).

## 2. Contour

Windows 11, Node 24, headless Chromium and WebKit with software WebGL. 853×533 matches the owner's tablet, plus 568×320, 1280×800 and 390×844 turned. No physical device.

## 3. Checks

Functional run: `node tests/shared-controls-browser.mjs` (also `--webkit`) plays the staged match, opens both hints, drags the rail to the last event and walks the menus. No native bar on any screen, the rail stands beside every row, both hints have equal computed styles and fade in and out. 105 hint texts (15 languages, 7 modes) fit without scrolling. Mode colours agree in the list, on the setup screen and in the briefing. Score plates are as wide as the team card.

`node tests/looks-browser.mjs` reads the light. The last step to darkness is spread over 3.0 units, 1.5 in 2.2.0. The largest change in a quarter of a second is 5 of 255, the loop has no seam. The owner chose the softness from rendered variants.

White flag, twelve four-bot games of a minute: a shared place in 0 of 9896 ticks (8111 of 9947 before), 0 of 147 drops on a pole (36 of 140 before).

Hygiene: `npm test` 212 cases. One case expected a pole exactly on the white flag and now checks the place beside it. `tests/poles.test.mjs` gained three cases, all three fail with the published web/match.js. Suites passed: controls, music-settings, timeline (also WebKit), results, menu, navigation, interface, brief, guide-modes, overlap, objectives, hunt, centre, battle-art, viewport, scenes, locales, boost, drag, effects, browser, pickers, mode-focus, online `--local --results`.

## 4. Found on the way

- WebKit reported an observer loop when the gutter appeared. The rail now answers in the next frame.
- In 2.2.0 a two-line mode description made the setup screen two pixels taller than 568×320. Fixed.

## 5. Not covered

Physical tablet and phone, frame time of the new light on them. The light costs the same two image draws as before.
