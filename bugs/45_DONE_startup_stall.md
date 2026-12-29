# Bug 45 — A failed menu track can hold the loader forever

Severity: S2 · 2026-12-28 22:54 +03:00 · 1.6.1 (130) · Fixing this session.

[OWNER] «Я не понимаю, что происходит, но я не могу загрузить игру с гитхаба, и я подозреваю именну музыку!» <!-- attribution-ok: current chat, 2026-12-28 22:54 +03:00 -->

## Repro and expected behaviour

[AI] Open the public Russian launch link in a new browser profile. Compare normal network, successive failed menu MP3 requests, a stalled first response, a 1.6.0 music module served to a 1.6.1 page and denied autoplay. Separate the loader, retry control, first usable menu, first sound and player visibility. Try launching a match with the theme still held, and then restore delivery.

## Hypothesis

The startup promise waits for the first valid file with no overall exit. Three minutes of inactivity abort one attempt. Network and digest failures silently retry. The new page also expects a function absent from the previous module. A mixed cache and a blocked MP3 have different symptoms. Compare with [bug 44](44_DONE_menu_start.md) and [the startup cases](../testcases/TC_music_161.md).

## Public observations · 22:55 Minsk

On the public 1.6.1 page in Chromium a normal load reached the menu at 1.60 s and started a match. Holding only the MP3 for 14 seconds left the loader up without a retry button at 10 s. Menu-ready moved to 15.10 s. Aborting that URL left the same loader after four attempts. Serving the 1.6.0 music module to the 1.6.1 document instead showed an error and retry control. The owner's network was not observed directly.

## Acceptance · [22:55–22:57](../GOAL.md)

Start the theme early and at high priority. Spend at most three seconds of loader time on music. Release as soon as the track is ready. Never restart this deadline for a retry. With the request held indefinitely, enter the menu, start a match and watch the clock. Release the theme on the home screen and during play in separate runs. Require immediate eligible playback at home and no stale switch during battle. Test pause, autoplay denial, failed and corrupt transfers, mixed cache, idle deadline and both exports.

## ✅ STATUS: DONE · 2026-12-29 06:03 +03:00

Released in 2.0.0. **Hygiene:** `npm test`. **Functional run:** tests/home-player-browser.mjs, tests/music-queue-browser.mjs, the menu opens after three seconds with the music held back. [Report](../testcases/reports/2026-12-29_200.md).

## Decisions made without the owner

None beyond the numbers named above.
