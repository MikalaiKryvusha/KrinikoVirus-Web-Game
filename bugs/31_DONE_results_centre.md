# Bug 31 — Results displaced by a music overlay

[AI] S2 · 2026-12-28 19:57 +03:00 · 1.5.0 (99). [Request](../GOAL.md).

Finish a match near 854 × 533 and compare the panel centre with the screen centre. Results reserve unequal padding for the player below 611 pixels. The music preview also adjusts the volume row and heading. Expect panels, headings and controls to keep fixed positions across compact, expanded and hidden player states. Keep the four-player table and both actions within the viewport.

## DONE · 2026-12-28 20:12 +03:00

Hygiene: 106 checks passed on build 104. TWINS: searched web/style.css for player-dependent siblings and ancestors. Removed the results padding and both library adjustments.

Functional run: `node tests/results-browser.mjs` measured a 59 px vertical offset at 854 × 533 on 99. On 104 both axes were centred across five configurations. `node tests/music-settings-browser.mjs` caught the temporary 165 px change in the slider position and passed once the layout stayed fixed.

## Decisions made without the owner

[AI] Retain the short-screen table layout, keyed to the table itself.
