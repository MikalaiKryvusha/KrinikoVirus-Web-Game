# Bug 52 — Computer players took their own extinction for the better end

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.0.0 (182), never published · **When/context:** 2026-12-29 02:26 +03:00, the previous chat walked a match against a Grandmaster and saw a move the player itself expected to be deadly

## Symptom

Second 4 of a match To victory, 105 against 103. The Grandmaster chose a growth site and foretold 52 : 0 against itself. The match went 136 : 75.

## Repro

`node --test --test-name-pattern "own end|two swarms" tests/mind.test.mjs` on build 182.

## Root cause

Two independent faults in web/mind.js.

1. The end of a match was worth −4 when the own colony died out, while a living minority was worth about −6 on the scale of logarithms used for sizes. An outnumbered colony therefore preferred to die.
2. Two swarms that meet lose viruses along the front only. Measured on 850 moments of real matches and on head-on meetings, the rate is 0.3 of the smaller group a second. The model used 0.7. A shielded swarm runs through the crowd and kills at 0.9.

## Fix

Extinction and a win now stand beyond any difference in size. In Harvest, Hunt and Survival the board names the winner. The rates follow the measurement. On held-back moments the typical error over 20 seconds went from x1.38 to x1.37 and lost its bias, head-on meetings stay within x1.7.

`TWINS: searched constant ends in value() — found the wins of Capture the Flag and To victory, both use the same rule now.`

**Hygiene:** both tests fail on the old numbers, see the mutations ownend and oldfight in [the report](../testcases/reports/2026-12-29_200.md). **Functional run:** 432 matches between the brains before and after the fix, 49.5% ±4.7, so strength did not change, only the suicidal moves went away.

## Second half, found by the fourth review round

With three or four teams the board does not decide when one colony dies, the match goes on. The model gave a win to a dead colony that was ahead on points. In matches of four Grandmasters in Hunt the corrected ones took 64–65% where 50% is even. Now the board decides only when a single team is left, and a race also ends on its target of 100 points. Guards: "with two rivals left the dead never win", "a race near its target outweighs the food".

## Decisions made without the owner

The rates were fitted by measurement. Nothing else changed.
