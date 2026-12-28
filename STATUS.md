# Krinik-O-Virus — Current status

[AI] 2026-12-28 20:17 +03:00. Release 1.5.0 (105) passed the [local checks](testcases/reports/2026-12-28_150_public.md). [Release scope and authorization](PROJECT_HISTORY.md) · [notes](releases/1.5.0.md) · [KUIPS](design/flow-map.html) · [copy review](homeworks/04_release_150_copy.md). The [latest owner instructions](GOAL.md) supersede earlier requirements for flag release and player placement.

The existing public Sites room service now runs version 7 with supportsHunt and supportsObjectives. The DB binding, migration and access are unchanged. Keep version 6 unpublished. Use gh for GitHub operations.

## Release checks

Publish the verified tag, web/ subtree and two downloads. Recheck the public Hunt, all seven lessons, the music tooltip, three two-client modes and both downloaded files. Record results in the [release report](testcases/reports/2026-12-28_150_public.md). Preserve earlier releases.

## Where to continue

Review decay and time spent playing after the last rival dies in [the two objective modes](testcases/reports/2026-12-28_objectives.md). Keep respawn changes for discussion. Physical device trials and author proofreading remain open.

KNOWLEDGE: The browser builds share web/version.js. The private music room reads dist/room.html. Use dist/Krinik-O-Virus.html for offline play. The private story downloads are in dist/instagram/ on this machine. Preserve that directory and its existing Tailscale Serve route. Public posters live in design/social/. See EXP-0014 in EXPERIENCE.md for the byte-exact release archive.
