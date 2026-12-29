# Test run report — 60 fps trailer rehearsal

**Created:** 2026-12-29 13:38 +03:00 · **Version/build:** 2.1.0 (195)

## 1. Work

[Scenario 16](../../plans/16_trailer_realtime.md). The old Bloom shot compressed 23 seconds of play into 3.43 seconds. Check one step per frame, the event order, a simultaneous four-mode collage and exact RU and EN labels.

## 2. Contour

Windows, Node, Chromium, Edge phone emulation, FFmpeg and the existing private gallery. The two released minutes stayed intact. The proof covers complete-film frames 257 through 2005.

## 3. Runs

- 2026-12-29 13:26 +03:00 · `node design/trailer/rehearsal.mjs --stills` and an initial Russian proof.
- 2026-12-29 13:32 +03:00 · `node design/trailer/rehearsal.mjs --render` and `node design/trailer/rehearsal.mjs --render --en`.
- 2026-12-29 13:37 +03:00 · `node .work/next-film/test.cjs $url` and `ffprobe -show_streams` plus a decoded-frame check. Rechecked the shot list at 13:38.

## 4. Checks

Hygiene: 12 intervals with no gaps or overlaps cover 3,600 frames. RU and EN output each have 1,749 H.264 frames at 60 fps and an AAC track, 29.15 s. Frame timestamps matched i/60. The three live sections matched steps 548–959, 916–1275 and 699–1418 in order. The collage lasts 257 frames.

Functional run: viewed the encoded sequences and opened both proofs at a 390×844 viewport. Tapped all five scene links in each edition. Both MP4 downloads and the text matched the local files. The carrier scored three times, the Hunter changed, team 3 took zone A and earned a point, and the same match continued into AI play.

## 5. Found

- The first draft inserted new calls to action in place of mode names. Replaced these with web/text.js labels and checked the final copy against the published catalogue. Google Gemini reviewed both language lists. Direct Google search showed a verification challenge. Web search and published sources were available.

## 6. Traces

`.work/next-film/{ru,en}/ticks.json`, contact sheets, private copies of editorial feedback, and `dist/instagram/2.1.0/next/`.

## 7. Verdict

pass — the script and extracts meet the timing and wording checks. Perceived motion on the owner's screen remains the owner's call.
