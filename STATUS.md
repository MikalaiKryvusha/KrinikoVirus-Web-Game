# Krinik-O-Virus — Current status

## Public release · 2026-12-28 22:44 +03:00

[AI] [1.6.1 (130)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.6.1) is live. Tag f4686a8 and Pages 10358ac have identical web trees. [Bug 44](bugs/44_DONE_menu_start.md) is closed. Three independent review rounds, two fixes and a clean final round. The downloaded HTML and ZIP matched their uploads and ran in Chromium. Both README play links and the public room passed. [Report](testcases/reports/2026-12-28_161.md) · [notes](releases/1.6.1.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

Use gh for GitHub operations. The existing public Sites room service remains on version 8 with supportsHunt and supportsObjectives. The database, migration and access are unchanged. Preserve dist/instagram/ and its Tailscale Serve route. The private music library uses dist/room.html. Use dist/Krinik-O-Virus.html for local offline play.

## Where to continue

1. Work for 28 December is complete. Resume on a fresh request. Check the latest release first. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat).
2. Keep hardware trials separate from Chromium touch and gamepad emulation. [Author proofreading](homeworks/06_release_161_copy.md) remains open. Review decay and time spent playing after the last rival dies in [two objective modes](testcases/reports/2026-12-28_objectives.md) when requested. Discuss respawn changes first.
3. The generic KAIF hook counts imported files as pending even after browser execution. See the [run report](testcases/reports/2026-12-28_161.md) and rerun `npm run build`, `npm test`, `npm run browser`, `node tests/music-queue-browser.mjs`, `node tests/home-player-browser.mjs` and `node tests/music-swipe-browser.mjs` for changes to startup.

KNOWLEDGE: [Architecture](PROJECT_ARCHITECTURE_INTERNAL_MAP.md) covers separate download and playback conditions. EXP-0019 covers dismissal during a pending transfer, EXP-0014 the byte-exact archive. [Tests](testcases/TC_music_161.md) supersede the 1.6.0 startup order.
