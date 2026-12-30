# Bug 69 — A Hunt room falls apart between Chrome and Safari

**Status:** ✅ DONE, published in 3.0.0 on 2026-12-30 · **Severity:** S1 · **Version/build:** since bf550f7, never published
**Fixing:** this session · **Found by:** the independent judge of round 3, 2026-12-30

[OWNER] 2026-12-30 00:47 +03:00. «Сетевые режимы наши нововведения не сломали?» <!-- attribution-ok: current chat, 2026-12-30 00:47 +03:00 -->

## Symptom and reproduction

Host and guest with different browser engines see different matches. Chromium against WebKit, four Grandmasters: 11 of 30 Hunts split, three with another winner. Four players of level 4: 1 of 20. The other six modes 0 of 72, version 2.2.0 0 of 37. `node .work/strict/rules3/engines.mjs hunt 36,301,303,313 7,7,7,7 1,2,3,4 300 ai,ai,ai,ai`.

## Root cause and fix

INTENT: the search for a place to step aside in web/ai.js takes the best of 24 headings; two headings can lie exactly alike; the engines round sines and roots differently in the last bit, so each took another one; botTurn() rounds goals to a thousandth, which cannot help once the choice differs.

even() rounds every score of such a search to a millionth, an even score keeps the first heading everywhere.

TWINS: searched every place in web/ai.js, mind.js, strategy.js, match.js and objectives.js that takes the best of several — found 3 loops over headings, stepping aside, the quiet place of Survival and the retreat, all with even() since build 301. Build 302 adds the two places for a decoy in split(), which lie equally far from a rival right behind, the open side for a flank, and the totals in routePlan(). Round 4 found one more, in Survival. There foresee() in web/mind.js compares plans with a line, time counts in half seconds, so a plan can lie exactly on it, and `**4` is rounded differently by each engine. An estimate of one split room in 80,000 matches, also in 2.2.0. Build 303 rounds both sides and multiplies instead of taking the power. The remaining places compare squares of coordinates or whole numbers, which every engine computes alike, or random places that never lie even.

The earlier checks missed it: tests/engines-browser.mjs played one Hunt of 45 seconds, and the rooms of tests/online-browser.mjs run Chromium on both sides.

Also closed from the same report: whoever overlooks a pickup blinking now ignores its remaining time from the start (before, nobody sailed to one with 5.2 seconds left and most did at 4.9), and the flag beside the own Queen no longer takes away a flag that stands within reach.

The decoy split nobody's match in the real engines so far. On build 301 the nudged Math moved it on map 1 of a Hunt for two, 274 seconds in.

Weak players and the blink: level 2 and level 4 of build 302 against build 300, 1400 matches each, 50 to 51% and 49 to 52% where even is 50%, so the change does not weaken them. The two unheard points of the judge's room script came from the script itself: a guest who joins again without the storage of a browser is another device, and a sleeping tab skips old pickups on purpose. Without either all 52 of 52 pickups in 24 rooms were heard.

Hygiene: tests/mind.test.mjs nudges the last bit of every sine, arctangent, root, exponent and logarithm in 4,589 turns of nine matches and demands the same goals. Red on build 300 at tick 5190 of map 3. A second case nudges forty decoys, red on build 301. tests/engines-browser.mjs now plays maps 301, 303 and 313 to the end, all three red on build 300.
Functional run: Chromium and WebKit on build 301, all 84 Hunts in which the judge had looked for a split, 24 with idle people, 30 with people who play, 30 of four Grandmasters, identical to the end. Build 302: 26,609 decisions of 61 matches in seven modes under nudged Math, no goal moved. The judge of round 4 played 36 more matches of all modes and 171 Survivals in both engines without a split. Build 303: his 19,200 variants of the moments on the line, 0 different values, 339 before.

## Decisions made without the owner

none

## ✅ STATUS: DONE (2026-12-30 05:58 +03:00)

[Published and checked](../testcases/reports/2026-12-30_300_public.md).
