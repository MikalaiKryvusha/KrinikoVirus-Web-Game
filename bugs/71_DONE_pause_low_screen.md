# Bug 71 — The pause table is squeezed on low phones, a controller turns the sounds down one percent a press

**Status:** ✅ DONE, published in 3.0.0 on 2026-12-30 · **Severity:** S2 · **Version/build:** both new in 3.0.0, never published
**Fixing:** this session · **Found by:** the independent judge of round 6, 2026-12-30

## Symptom and reproduction

1. A phone up to 365 pixels high, a match for four, pause. The table stood beside the button, 292 pixels wide where 2.2.0 gave it 461, four of five headings were cut, «В меню» hung below.
2. Settings → Audio with a controller. 80 presses switched the sounds off, 2.2.0 needed one. Holding did nothing, the chosen level was not heard, in Arabic the knob ran the other way.

`node tests/pause-browser.mjs`, red on build 313 for both.

## Root cause and fix

INTENT: the table of the pause takes the whole width of the grid on low screens; since plan 20 it stands inside a .scrollPane, and the rule named the table, which is no child of the grid any more.

The rules name the pane. TWINS: searched web/style.css for child and sibling rules that name a list inside a pane, #stats, #analysis, #lesson, #topics, #boostChoices, #musicList — found 1 other site, the margin of «В меню» at 440 pixels, fixed too.

A slider on a controller has twenty steps at most, runs on while held, plays the chosen level when the button comes up and follows the direction of the text. That serves the two volumes and the scales of intelligence and temper.

## The other findings of round 6

- README and release notes said four things that this build does not do. Corrected in both languages.
- The Japanese hint of Domination said that nobody scores while a zone is contested. It speaks of that zone again.
- tools/hooks/ai-follows-rules.mjs works out the files of a commit from the command. Fourteen ways to write a commit are in tests/hooks.test.mjs.

Hygiene: 237 of 237 Node cases, 43 browser suites on build 317.
Functional run: the pause in Russian, German, Arabic, English and Japanese at five sizes in Chromium and WebKit, read by eye at 568×320 and 640×360.

Round 7 found two faults in the new slider code, both fixed in build 321: the rest of an earlier hold made a slider run as soon as the focus arrived, and an idle second controller ended the turn of the first one at every step. Now only the press that began on a slider turns it, and its own controller ends it.

## Decisions made without the owner

[AI] Twenty steps from silent to loud, holding for 0.4 seconds starts the run.

## ✅ STATUS: DONE (2026-12-30 05:58 +03:00)

[Published and checked](../testcases/reports/2026-12-30_300_public.md).
