# Krinik-O-Virus — Current status

[AI] 2026-12-28 21:04 +03:00. [1.5.0 (113)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.5.0) is live. The [game](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/) and both downloads passed [public verification](testcases/reports/2026-12-28_150_public.md). [Release history](PROJECT_HISTORY.md) · [notes](releases/1.5.0.md) · [KUIPS](design/flow-map.html) · [copy review](homeworks/04_release_150_copy.md). Follow [the latest decisions](GOAL.md) on live flag attraction, compact player motion, music help and menu animation.

The existing public Sites room service now runs version 8 with supportsHunt and supportsObjectives, legacy support and ordered retries. The DB binding, migration and access are unchanged. Version 6 was never deployed. Use gh for GitHub operations.

## Review

[OWNER] 2026-12-28 20:48 +03:00. «Новую версию соберём и зарелизим после ревью и фиксов по находкам ревью» <!-- attribution-ok: current chat, 2026-12-28 20:48 +03:00 -->

[OWNER] 2026-12-28 20:19 +03:00. «Рестируй, запускай строгое ревью». «И если все окей будет по результатам тестов и ревью - выпускаем релиз» <!-- attribution-ok: current chat, 2026-12-28 20:19 +03:00 -->

[AI] Seven rounds completed. The final reviewer found no confirmed defects. The tag and both downloads point to the reviewed build. Strict independent review applies to subsequent code changes in this chat.

## Where to continue

Review decay and time spent playing after the last rival dies in [the two objective modes](testcases/reports/2026-12-28_objectives.md). Keep respawn changes for discussion. Physical device trials and author proofreading remain open.

KNOWLEDGE: The browser builds share web/version.js. The private music room reads dist/room.html. Use dist/Krinik-O-Virus.html for offline play. The private story downloads are in dist/instagram/ on this machine. Preserve that directory and its existing Tailscale Serve route. Public posters live in design/social/. See EXP-0014 in EXPERIENCE.md for the byte-exact release archive.
