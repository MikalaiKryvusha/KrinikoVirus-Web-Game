# Fullscreen, flag movement and combat tempo

27 December 2026. Node 24, Chromium 149 on Windows. The desktop and emulated mobile runs used the browser and the served portable game. Physical device behaviour remains unverified.

- A single button in the top right enters and leaves native fullscreen. Verified the button in both locales, exiting through the browser, permission denial and retry. A flag near the controls remains visible. The browser test restores windowed mode before resizing the emulated viewport.
- Touch radius at the base is 36 CSS pixels, with an additional hit area for the cloth. Holding 330 ms shows a preview. Releasing places the existing flag. An interrupted drag or blocked placement preserves it. Observed the old and new pole during the drag, after release and after a tap 34 pixels away. Checked overlapping touch areas and a full set of ten flags.
- Programmatic move is shared by JS, CLI and MCP. All 17 tests, the build and browser suite passed. Browser frame interval median and 95th percentile were 16.7 and 16.8 ms in the desktop run. KUIPS checked eight screens and the seven-component library.
- The owner asked for slower movement and longer combat. Trial parameters are 30 world units per second of directed movement, random impulse scale 48, reproduction rate 0.095 per second at a site, 38 s half-life outside sites. Continuous contact has 50% mutual loss probability over three seconds. The survival odds for a brief encounter remain high. A unit rolls at most once per step. The 90-second limit is unchanged. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 5524, 5574, 5772 -->
- The travel test now measures 380 units over 16 seconds, consistent with the new speed. Of 400 trials, 398 reached the site. Mean two-second progress fell from 84.8 to 57.7. The near-flag test kept 13–22 crossings per 110 in 12 seconds. All eight distant trials had zero crossings.

## Match lengths

Run node tests/pace.mjs 10. The pilot follows the nearest growth site against a balanced level-three opponent. Same ten initial seeds, subsequent random events may diverge. The baseline median was 25.35 seconds with eight matches under 30 seconds. Motion alone raised the median to 35.53. The combined trial produced 144, 572, 166, 164, 82, 78, 123, 154, 86 and 133 seconds, median 138.31 seconds. The default 360-second observation stopped seed 2 with three versus 39 survivors. Extending observation to 900 seconds confirmed that seed 2 ended after 572.22 seconds. Durations depend on player choices. No minimum time or forced winner was added.

The later 23:33 change removes the placement hint in both languages. The served game returned an empty status after placement. The separate help page and ten-flag limit warning remain. Regenerated the arena and mobile KUIPS captures.
