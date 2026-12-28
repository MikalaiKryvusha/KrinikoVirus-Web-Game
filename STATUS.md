# Krinik-O-Virus — Current status

[AI] 2026-12-28 20:55 +03:00. Candidate 1.5.0 (113) includes the [review fixes](testcases/reports/2026-12-28_150_public.md). [Release scope and authorization](PROJECT_HISTORY.md) · [notes](releases/1.5.0.md) · [KUIPS](design/flow-map.html) · [copy review](homeworks/04_release_150_copy.md). The [latest owner instructions](GOAL.md) supersede earlier requirements for flag release and player placement.

The existing public Sites room service now runs version 8 with supportsHunt and supportsObjectives, legacy support and ordered retries. The DB binding, migration and access are unchanged. Version 6 was never deployed. Use gh for GitHub operations.

## Release checks

[OWNER] 2026-12-28 20:48 +03:00. «Новую версию соберём и зарелизим после ревью и фиксов по находкам ревью» <!-- attribution-ok: current chat, 2026-12-28 20:48 +03:00 -->

[OWNER] 2026-12-28 20:19 +03:00. «Рестируй, запускай строгое ревью». «И если все окей будет по результатам тестов и ревью - выпускаем релиз» <!-- attribution-ok: current chat, 2026-12-28 20:19 +03:00 -->

[AI] At the time of this instruction the tag and both branches had already been pushed. Hold the GitHub Release and downloads for the verification results. Strict independent review applies to subsequent code changes in this chat.

Publish the verified tag, web/ subtree and two downloads. Recheck the public Hunt, all seven lessons, the music tooltip, three two-client modes and both downloaded files. Record results in the [release report](testcases/reports/2026-12-28_150_public.md). Preserve earlier releases.

## Where to continue

Review decay and time spent playing after the last rival dies in [the two objective modes](testcases/reports/2026-12-28_objectives.md). Keep respawn changes for discussion. Physical device trials and author proofreading remain open.

KNOWLEDGE: The browser builds share web/version.js. The private music room reads dist/room.html. Use dist/Krinik-O-Virus.html for offline play. The private story downloads are in dist/instagram/ on this machine. Preserve that directory and its existing Tailscale Serve route. Public posters live in design/social/. See EXP-0014 in EXPERIENCE.md for the byte-exact release archive.
