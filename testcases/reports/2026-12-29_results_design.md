# Test run report — KUIPS results proposals

**Created:** 2026-12-29 13:54 +03:00 · **Run by:** Codex · **Version/build:** 2.1.0 (195) design fixture

## 1. Work

[Results research](../../researches/16_match_results.md) and [three proposals](../../interviews/interview_008_results.md). Verify the common game data, touch navigation, charts and visual comparison. Production was not changed.

## 2. Contour

Windows, Node 24, KUIPS 1.3.1, Chromium and WebKit. Same 2 vs 2 Domination game as the earlier KUIPS results frame. The HTML prototype uses final rows and history from the same simulation. Its menu and rematch actions show design previews.

## 3. Runs

- 2026-12-29 13:47 +03:00 · `node design/results/data.mjs` and `node .work/results-shots.cjs`. Rechecked at 13:48 after layout fixes.
- 2026-12-29 13:50 +03:00 · `node design/results/data.mjs` and `node design/results/sheet.mjs` generated the separate KUIPS comparison.
- 2026-12-29 13:51 +03:00 · `node design/results/check.mjs $url` against the private copy. Corrected the expected sum and repeated through 13:52.

## 4. Checks

Hygiene: KUIPS checked nine screens, six components, five links and three rows, zero defects. Replayed to tick 6328. Final sizes 525, 211, 0, 0, kills 56, 79, 56, 79, points 100–48 match the earlier game capture.

Functional run: opened both HTTPS files and compared them with the local output. In each engine visited all three options in both languages on 568×320, 390×844 and 1280×800. Tapped the chart, inspected the popup, used Escape, opened a player, visited its maximum, switched to teams and points, and jumped to an event at tick 4918. At 0:45 team sizes were 224 and 17, scores 15 and 21. The first colony reached 720. Home and End reached the real endpoints.

## 5. Found

- Fixed a missing player header and a short viewport where the footer covered the legend. No detected overflow after the fix. The first check expected 198 losses. The correct value is 220 + 137 + 66 − 224 = 199.

## 6. Traces

Local screenshots under .work/results-* and .work/kuips-results-*. Raw samples in dist/results/match.json. The two private files are separate from the public game.

## 7. Verdict

pass — browser emulation and design sheet only. The owner chooses the interface. No production telemetry or physical-device claim.
