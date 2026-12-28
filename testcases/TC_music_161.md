# Startup and player · 1.6.1

[AI] Basis — [owner request at 22:15–22:17](../GOAL.md), [bug 44](../bugs/44_DONE_menu_start.md). Supersedes the order and autoplay cases of [1.6.0](TC_music_160.md).

| Case / technique | Action | Observable result |
| --- | --- | --- |
| 1 · cold start, time boundary | Hold the theme, then complete it | Loader only until all 3,270,358 correct bytes. High priority on first request and retries. Next request follows menu-ready. Peak one MP3. |
| 2 · fault injection | Interrupt the first download, resume a range, return corrupt bytes, restore the network | No menu or other song on a bad digest. Retry from zero on corruption. Recover without reloading. A progressing transfer can exceed a minute. Three minutes of inactivity trigger another attempt. |
| 3 · state transitions | Deny autoplay, tap fullscreen, force repeated seek waits, swipe and wait | No automatic card until playback. One card on start. Six seconds of inactivity or a left swipe dismiss it. Refills cannot recall it. |
| 4 · decision table | Save pause, zero volume or zero theme rating, then launch | Menu available after verification. No automatic card while silent. Manual controls remain usable. |
| 5 · recovery and cancellation | Hold battle and preview tracks, start a match or select a note twice | No new card while pending. First eligible download joins the running match. M followed by a swipe before completion keeps the card hidden. Cancellation prevents late playback. Six disabled battle songs keep play silent even after pause and shortcuts. |
| 6 · distribution partitions | Open both launch links, private library, disconnected HTML and served ZIP | Correct locale and version, playable match. Private catalogue has its own source. Offline game needs no network. |

Run in Chromium, including touch emulation and fullscreen. Physical audio hardware and real phones are outside this run.
