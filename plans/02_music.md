# Plan 02 — Music player and private upload

[OWNER] 2026-12-28 13:58 +03:00 · «Загрузил три боевых трека». Follow [public play](03_public_play.md). Only the three new battle files alongside the three existing tracks are part of the distribution. Check all six recordings against the private library, launch offline, and test the first draw with equal ratings. Keep the menu theme.

[OWNER] 27 December 2026, 23:39–23:41. Adapt the Unliminium digital game's player to the top left (latest position, 23:57) and accept audio directly over Tailscale. Keep uploads private. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 6884, 6934, 8233 -->

Reference inspected locally at 11edf61. See Unliminium plan 65, S6, music flow map mus-card-small and mus-card-lth, MusicDirector, MusicSelector and the Godot playback adapter. The card master is approved there. Its implementation was still listed as S7. The new game has its own art, code and music.

- [x] Verify identity, loopback-only service, multi-file upload, byte limits, duplicate handling, malformed audio rejection, progress and seekable playback. Store original bytes outside Git. Keep private routes and machine identities out of public files.
- [x] Use a compact version of the full plate. A first touch opens it, hover expands it, inactivity collapses it. Show the spinning record, title, star rating and Next. Keep the game visible. Test on a rotated screen, on desktop, with long titles and in both languages.
- [x] Make music controls independent of sound effects. Provide pause, skip, remembered ratings 0–5, weighted shuffle, no immediate repeat when there are alternatives, volume, no-track behaviour, automatic advance and failure recovery.
- [x] Check the actual served build, offline edition, KUIPS and tests. Use silent audio fixtures for repeatable tests, then verify the private owner edition with supplied audio. Keep the game playable without a library.

[AI] Use the private music room as the library in the hosted game. The standalone edition can read local files chosen by the player. A record button restores the card after six seconds. No other game's recordings or artwork are part of the project.

[OWNER] 23:54. Three initial files. The menu plays glass_slide_skirmish. [OWNER] 23:56. Keep the player light and translucent against the swarm. The first draw of each battle includes this theme with equal base weight. A continuing copy keeps its position. Verify a return to the menu, pause and natural completion. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 7905, 8085 -->

[OWNER] 28 December, 00:00. Use one single-note icon for every song, anchored at the lower left of the record in all widget sizes. Keep play and pause functional. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 8460–8462 -->

[AI] [Check results and review](../reports/03_music.md).
