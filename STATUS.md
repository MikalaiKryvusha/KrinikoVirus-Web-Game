# Krinik-O-Virus — Current status

## 1.6.1 (130) · 2026-12-28

[AI] [Bug 44](bugs/44_DONE_menu_start.md) passed local checks and three rounds of independent review. The first theme now loads before the menu. The card waits for playback and respects dismissal. [Report](testcases/reports/2026-12-28_161.md) · [release notes](releases/1.6.1.md) · [handover from 1.6.0](PROJECT_HISTORY.md).

Publish the reviewed client and check the live site and both downloads per [the 22:17 request](GOAL.md). Keep the existing Sites 8 room service. Follow [the mandatory chat settings](HOUSE_RULES.md#opening-a-new-project-chat) for every new project chat.

## Where to continue

1. Owner ended work for 28 December. Resume only on a fresh request. Check the latest release first. The profile now links the game in both languages after Krinik Oblivion Mod Pack.
2. The generic KAIF hook counts 30 files including browser imports as outstanding. Verify through `npm test`, `npm run browser`, `node tests/music-queue-browser.mjs`, `node tests/home-player-browser.mjs` and the linked report. The tests used Chromium with simulated touch and gamepad. Keep hardware checks separate.

Review decay and time spent playing after the last rival dies in [the two objective modes](testcases/reports/2026-12-28_objectives.md). Keep respawn changes for discussion. Physical device trials and author proofreading remain open.

KNOWLEDGE: See PROJECT_ARCHITECTURE_INTERNAL_MAP.md for music recovery, player visibility and mode selection. The private music room reads dist/room.html. Use dist/Krinik-O-Virus.html for offline play. Preserve dist/instagram/ and its Tailscale Serve route. See EXP-0014 for the byte-exact archive. The final public passes and saved preferences are in the release report. At 90% context the handover was expedited. The post-release rebuild was not repeated. The reviewed build, 121 checks, browser and public acceptance had already passed.
