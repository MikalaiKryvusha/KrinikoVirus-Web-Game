# Gamepad focus after removing the results track rating

[AI] 2026-12-28 18:00 +03:00 · DONE · S1 · 1.4.0 candidate 77 · Windows 11, Chromium, simulated controller.

## Repro

Finish a local game. While Cold Logic of War plays, press Y to open the record, move right three times and press A to clear the current three-star rating. In the short-press probe hold each input for one animation frame.

## Expected, actual and cause

Focus should return to a visible action when the player collapses. Rating the only eligible track zero removed its stars immediately. The next focus call used the old list index and failed reading classList. The frame loop stopped. With longer presses, a frame between hits could move focus to the scoreboard while the player was still open.

## Fix and verification

Build 78 checks whether the player remains expanded after an action and reserves its focus across held inputs. If the stars disappear, use the visible rematch or menu button on results.

- Hygiene · 88 checks passed and the build stamp matched.
- Functional run · `node tests/results-browser.mjs` failed on 77 and passed on 78. Checked one and two frames per input and a fresh briefing. Independent repeat with five frames and a five-star rating reached the next game. See [the report](../testcases/reports/2026-12-28_140.md).
