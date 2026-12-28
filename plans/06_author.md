# Plan 06 — Author and game version
> **Created:** 2026-12-28
> **Parent:** [Reference](../researches/03_author.md)
> **Status:** Verified locally 2026-12-28 12:29 +03:00. [Report](../testcases/reports/2026-12-28_author.md)
> **Outbound:** Updated playable GitHub Pages link requested 2026-12-28 12:34 +03:00. Verified 1.1.0 (42) at 14:07 +03:00 through both [README launch buttons](../testcases/reports/2026-12-28_110.md).

## Goal and acceptance

Identify the running build and make both GitHub destinations accessible from the menu.

- [x] Follow the launcher information order with the game's own modal styling. Check KUIPS, both languages, mobile, keyboard, controller and returning to play.
- [x] Display x.y.z (build) on the website, in the private room and offline. Increment once per changed game source snapshot. Keep the number for identical builds, documentation and tests.
- [x] Check the two live destinations and verify that the portable edition needs no connection to read the version.
- [x] Offer the same [15 languages](../researches/04_game_languages.md) in both selectors with English and Russian first. Verify RTL, viewport rotation, persistence and regional language tags.

[OWNER] 28 December 2026 12:32 +03:00. Display version 1.0.0 dated 28 December 2026. <!-- attribution-ok: current RemoteLLM entry 1317 -->

## Decisions made without the owner

The provisional 0.1.0 was superseded by the requested version. Count the fourteen existing game code revisions. A single build can contain several file edits. Keep the version stamp in the published tree so archive builds work without Git.
