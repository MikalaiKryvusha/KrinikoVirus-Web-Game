# Plan 02 — Music player and private upload

## New battle recordings

[OWNER] 2026-12-29 11:28 +03:00. «Два новых боевых трека загружу» <!-- attribution-ok: current chat, 2026-12-29 11:28 +03:00 -->

[OWNER] 2026-12-29 11:40 +03:00. «Хорошо, делаем версию игры 2.1.0, с новой музыкой и изменениям по флагам, и по фонам» <!-- attribution-ok: current chat, 2026-12-29 11:40 +03:00 -->

[AI] Verified 2026-12-29 11:40 +03:00. The private library grew from eight to ten recordings. Colony Under Glass (174.79 s) and Pathogen Protocol (177.19 s) both decoded completely. Include both originals as battle tracks in 2.1.0. Keep menu and results exclusive. [Visual scope](01_foundation.md#battle-backgrounds-and-flags--2026-12-29).

## Original Gemini prompts

[AI] The ten prompts from 2026-12-27 23:36 +03:00, from «Вселенная в капле» to «До следующей орбиты», are archived locally in ignored `.work/music.html`. The original private phone page is `krinikovirus_music.html`. Use the link from the founding chat and verify its bytes against this archive. Keep the private host out of Git.

## 1.6.1 · Menu theme first

[AI] [Owner instructions at 22:15–22:17](../GOAL.md) supersede the 1.6.0 startup order. [Run these cases](../testcases/TC_music_161.md).

- [x] Load and verify Glass Slide Skirmish at high priority on the initial screen. Keep the range and retry rules. Queue the other seven recordings after the menu opens.
- [x] Show the player automatically when music starts. Preserve fullscreen unlock, manual controls, idle dismissal and swipe across refills. Keep all six excluded battle tracks silent.

## 1.6.0 · Ready tracks and startup

[AI] [Owner request at 21:19](../GOAL.md) · [browser delivery](../researches/07_music_fades.md) · [startup defect](../bugs/40_DONE_home_player.md). Let players start immediately and hear an available recording even when the network is slow.

- [x] Start the public soundtrack after the menu is ready. Finish one transfer before starting the next. Keep all eight tracks for replay, including tracks with zero stars.
- [x] Choose battle music from completed, eligible tracks. Before the first one finishes, allow play and give the needed track priority. Keep menu and results themes separate. Prevent stale downloads from interrupting a new scene or resuming paused music.
- [x] Verify delayed fullscreen startup and repeat playback without renewing the idle timer, network loss and recovery, selection before completion and left swipe. See [acceptance cases](../testcases/TC_music_160.md) and [the release run](../testcases/reports/2026-12-28_160.md) for downloaded offline play and both links.

## 2026-12-28 · Screen transitions

[OWNER] 14:16 +03:00 · «В настройках музыки убрать кнопку "С устройства"». Remove the visible control and controller stop from the library. Keep the private upload link on the hosted edition.

[OWNER] 14:14 +03:00 · «Cold logic of war - трек для результатов боя. Смотри, чтобы переходы между треками были с фейдом. И чтобы после боя на экране результатов начинался трек результатов, а в меню начинался трек меню, а в бою игра выбирала и начинала боевой трек.» This replaces the earlier shared pool.

- [x] Use Glass Slide Skirmish for the menu, Cold Logic of War for all four outcomes and six battle tracks including Containment Protocol for combat. Match the private upload titles and both exported games.
- [x] Crossfade track changes. Observe intermediate levels and the end points. Check pause, volume, disabled tracks, rapid skips, natural end, failed sources and return from the music library.
- [x] Play a full round and rematch. Exercise the hosted game and standalone file. Verify the public copy and retain the six original recordings byte for byte.

[AI] Use one second for the overlap. Keep the active track through a pause and the pre-match briefing until the player starts. A zero rating still excludes the recording. See [playback notes](../researches/07_music_fades.md).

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

## Одиннадцатый трек

[OWNER] 2026-12-29 23:24 +03:00. «Дай ссылку на страницу заливки музыки. Будет еще трек один у нас боевой» <!-- attribution-ok: current chat, 2026-12-29 23:24 +03:00 -->

- [x] Николай загрузил Last Colony Standing 2026-12-29 23:31 +03:00, «Трек новый залился, добавляем в 3.0.0» (23:32). Закрытая страница музыки, порт 50996 того же адреса Tailscale. Файлы лежат в %LOCALAPPDATA%/KrinikoVirus/Music.
- [x] Трек стоит в web/music/ и web/soundtrack.js как боевой, название взято из имени файла. Число треков 10 сменилось на 11 в README на двух языках, в tools/README.md, в ролике (design/trailer/studio.js) и заметках к 3.0.0.
