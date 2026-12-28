# Bug 44 — The menu and player appear before theme playback

[AI] S2 · 2026-12-28 22:16 +03:00 · 1.6.0 (126). Fixing in the new 1.6.1 chat per the [22:17 instructions](../GOAL.md).

Delay the menu MP3 response, deny autoplay and try fullscreen as the first gesture. Expect the initial loader until the complete verified theme is available, then a usable menu. The automatic card requires actual playback. Muted, pending or denied playback cannot show it. Rebuffering must not renew its idle interval. Keep the remaining seven transfers sequential and keep the offline file self-contained.

## Starting points

Current code calls home() at the end of web/main.js, queues preload from web/music.js in an animation frame and removes the loader in web/index.html. In web/music.js, play() calls announce() before the pending and muted guards. The library and show() have additional presentation paths. The current 1.6.0 browser tests expect a card before playback in several cases. The new instruction supersedes those assertions. Reproduce on 126, then verify timing on real media and a controlled blocked first play. Check tools/portable.mjs when changing the module entry.
