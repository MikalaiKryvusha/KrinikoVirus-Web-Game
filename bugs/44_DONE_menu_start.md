# Bug 44 — The menu and player appear before theme playback

[AI] S2 · 2026-12-28 22:16 +03:00 · 1.6.0 (126). Fixed in 1.6.1 (130) per the [22:17 instructions](../GOAL.md).

Delay the menu MP3 response, deny autoplay and try fullscreen as the first gesture. Expect the initial loader until the complete verified theme is available, then a usable menu. The automatic card requires actual playback. Muted, pending or denied playback cannot show it. Rebuffering must not renew its idle interval. Keep the remaining seven transfers sequential and keep the offline file self-contained.

## Cause on build 126

The loader disappeared after main.js finished, while every MP3 waited for a later animation frame. play() announced the selection before its pending and muted checks. Library and scene changes could also display it. Holding the response and then denying autoplay left a visible card at media time zero in both cases.

## Fix and checks

The initial document awaits the verified theme. The remaining queue starts on the next frame after the menu. Both portable shells omit the public request. A playing event, positive gain and the current channel permit a single notification. Closing the card records dismissal even when its song changes during a pending transfer. An explicit library preview can request a new presentation.

See [startup tests](../testcases/TC_music_161.md) and [the run report](../testcases/reports/2026-12-28_161.md). The public loading screen remains until the first transfer succeeds, including when playback is disabled. A browser that denies autoplay can still show the menu once the file is ready.
