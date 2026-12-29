# Test cases — one walk through the next build

Test basis: [plan 20](../plans/20_interface_light.md), [plan 21](../plans/21_blast_effects.md), bugs [63](../bugs/63_DONE_results_controls.md), [64](../bugs/64_DONE_white_pole.md), [65](../bugs/65_DONE_hunt_strangle.md), [66](../bugs/66_DONE_fullscreen_field.md). Run `node tests/next-walk-browser.mjs [address]`. Without an address it opens dist/Krinik-O-Virus.html, the file a player downloads. Dimensions: screen shape, mode, language, open and closed hint. Left out: physical devices.

| # | Path of the player | Expected |
|---|---|---|
| 1 | Open the game at 853×452, pick Capture the Flag | The symbol on the setup screen has the colour of the mode list |
| 2 | Four computer players, boosts on, START, fullscreen shape 853×533 after a while | The backdrop and the field reach every edge, one scale on both axes |
| 3 | Watch the score | Score plates are round and as wide as the team cards |
| 4 | Play to the end | The report opens with the winner and a table |
| 5 | Open the information button, tap outside | The hint of the music library, fades in, closes |
| 6 | Open Events, drag the rail down | No row under the rail, the last event is in view |
| 7 | Help → Modes → Hunt in Russian, English and Japanese | The tip says that the Queen starves only alone and drops the DNA |
