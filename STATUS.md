# Krinik-O-Virus — Current status

[AI] 2026-12-28 22:09 +03:00. Release candidate 1.6.0 (126) passed seven rounds of [strict review and targeted checks](testcases/reports/2026-12-28_160.md). [Release history and owner instructions](PROJECT_HISTORY.md) · [notes](releases/1.6.0.md) · [KUIPS](design/flow-map.html) · [copy review](homeworks/05_release_160_copy.md). The previous release is [1.5.0 (113)](testcases/reports/2026-12-28_150_public.md).

The existing public Sites room service now runs version 8 with supportsHunt and supportsObjectives, legacy support and ordered retries. The DB binding, migration and access are unchanged. Version 6 was never deployed. Use gh for GitHub operations.

## Where to continue

Review decay and time spent playing after the last rival dies in [the two objective modes](testcases/reports/2026-12-28_objectives.md). Keep respawn changes for discussion. Physical device trials and author proofreading remain open.

KNOWLEDGE: The browser builds share web/version.js. The private music room reads dist/room.html. Use dist/Krinik-O-Virus.html for offline play. The private story downloads are in dist/instagram/ on this machine. Preserve that directory and its existing Tailscale Serve route. Public posters live in design/social/. See EXP-0014 in EXPERIENCE.md for the byte-exact release archive.
