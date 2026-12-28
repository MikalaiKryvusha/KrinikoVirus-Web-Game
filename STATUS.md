# Krinik-O-Virus — Current status

## First task in the new chat · 2026-12-28 22:18 +03:00

[OWNER] «Открывай новый чат! Чини там это и выпускай 1.6.1 с фиксом!» [Exact startup instructions](GOAL.md). <!-- attribution-ok: current chat, 2026-12-28 22:17 +03:00 -->

[AI] The new chat owns [bug 44](bugs/44_menu_start.md) and the authorized 1.6.1 release. No 1.6.1 game code has been written. The current public menu starts before the first track arrives. Fix the two coupled conditions before the next release.

1. Keep the loader up until Glass Slide Skirmish is fully downloaded and verified. Give the first file high priority. Only after the menu is available start the other seven in sequence. Preserve the three-minute idle timeout, automatic retries, range continuation, disabled battle music and the inline and private editions.
2. Show the compact player only when playback starts. Keep it hidden while waiting, muted or denied autoplay. First user interaction should unlock playback. A resumed stream must not renew an old notification. Test delays, fullscreen and swipes. Update superseded expectations in tests/home-player-browser.mjs, tests/music-queue-browser.mjs, tests/music-swipe-browser.mjs and tests/scenes-browser.mjs.
3. Use strict independent review before final packaging. Run npm run build, npm test and npm run browser plus affected paths. Publish v1.6.1 with gh, Pages and both downloads. Follow EXP-0014. Recheck the live site and both fresh downloads. No room deployment is needed for a client-only change. The release checks for 1.6.0 are in the report below.

[AI] 2026-12-28 22:14 +03:00. [1.6.0 (126)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.6.0) is live. Tag 3ea19ad and Pages 418ec4e share the same web tree. Both fresh downloads passed digest checks. [Review and tests](testcases/reports/2026-12-28_160.md) · [history](PROJECT_HISTORY.md) · [notes](releases/1.6.0.md) · [KUIPS](design/flow-map.html) · [copy review](homeworks/05_release_160_copy.md).

The existing public Sites room service now runs version 8 with supportsHunt and supportsObjectives, legacy support and ordered retries. The DB binding, migration and access are unchanged. Version 6 was never deployed. Use gh for GitHub operations.

## Where to continue

1. Owner ended work for 28 December. Resume only on a fresh request. Check the latest release first. The profile now links the game in both languages after Krinik Oblivion Mod Pack.
2. The generic KAIF hook counts 30 files including browser imports as outstanding. Verify through `npm test`, `npm run browser`, `node tests/music-queue-browser.mjs`, `node tests/home-player-browser.mjs` and the linked report. The tests used Chromium with simulated touch and gamepad. Keep hardware checks separate.

Review decay and time spent playing after the last rival dies in [the two objective modes](testcases/reports/2026-12-28_objectives.md). Keep respawn changes for discussion. Physical device trials and author proofreading remain open.

KNOWLEDGE: See PROJECT_ARCHITECTURE_INTERNAL_MAP.md for music recovery, player visibility and mode selection. The private music room reads dist/room.html. Use dist/Krinik-O-Virus.html for offline play. Preserve dist/instagram/ and its Tailscale Serve route. See EXP-0014 for the byte-exact archive. The final public passes and saved preferences are in the release report. At 90% context the handover was expedited. The post-release rebuild was not repeated. The reviewed build, 121 checks, browser and public acceptance had already passed.
