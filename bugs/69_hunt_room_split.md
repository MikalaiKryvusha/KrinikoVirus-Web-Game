# Bug 69 — A Hunt room falls apart between Chrome and Safari

**Status:** 🔧 fixed in build 301, waits for the next review round · **Severity:** S1 · **Version/build:** since bf550f7, never published
**Fixing:** this session · **Found by:** the independent judge of round 3, 2026-12-30

[OWNER] 2026-12-30 00:47 +03:00. «Сетевые режимы наши нововведения не сломали?» <!-- attribution-ok: current chat, 2026-12-30 00:47 +03:00 -->

## Symptom and reproduction

Host and guest with different browser engines see different matches. Chromium against WebKit, four Grandmasters: 11 of 30 Hunts split, three with another winner. Four players of level 4: 1 of 20. The other six modes 0 of 72, version 2.2.0 0 of 37. `node .work/strict/rules3/engines.mjs hunt 36,301,303,313 7,7,7,7 1,2,3,4 300 ai,ai,ai,ai`.

## Root cause and fix

INTENT: the search for a place to step aside in web/ai.js takes the best of 24 headings; two headings can lie exactly alike; the engines round sines and roots differently in the last bit, so each took another one; botTurn() rounds goals to a thousandth, which cannot help once the choice differs.

even() rounds every score of such a search to a millionth, an even score keeps the first heading everywhere.

TWINS: searched every loop in web/ai.js that takes the best of several headings — found 3, stepping aside, the quiet place of Survival and the retreat. All three use even().

The earlier checks missed it: tests/engines-browser.mjs plays one Hunt of 45 seconds, and the rooms of tests/online-browser.mjs run Chromium on both sides.

Also closed from the same report: whoever overlooks a pickup blinking now ignores its remaining time from the start (before, nobody sailed to one with 5.2 seconds left and most did at 4.9), and the flag beside the own Queen no longer takes away a flag that stands within reach.

Hygiene: tests/mind.test.mjs nudges the last bit of every sine, arctangent, root, exponent and logarithm in 4,589 turns of nine matches and demands the same goals. Red on build 300 at tick 5190 of map 3.
Functional run: Chromium and WebKit on the four maps that had split, 3,431 decisions, identical to the end.

## Decisions made without the owner

none
