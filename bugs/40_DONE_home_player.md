# Bug 40 — Menu record stays on screen after fullscreen

> **Created:** 2026-12-28 · **Severity:** S2 · **Status:** Fixed for 1.6.0

[OWNER] 2026-12-28 21:14 +03:00, received 21:16. «И сразу со старта баг: виджет плеера поверх главного меню открывается и не закрывается вечность». 21:16. «Я запустил игру и раскрыл на полный экран». <!-- attribution-ok: current chat, 2026-12-28 21:14 and 21:16 +03:00 -->

## Repro and expectation

Open the Russian game and immediately tap fullscreen. Remain on Home without touching the record. The screenshot shows the compact Glass Slide Skirmish card. The [player contract](../README.md) specifies six idle seconds. The record should leave horizontally and stay offscreen while playback continues. Check the [music cases](../testcases/TC_music_settings.md) and preserve explicit expansion, pause, skip and unrelated controls.

## Evidence and cause

[AI] 2026-12-28 21:19 +03:00. Chromium, public and local build 113. Ordinary fullscreen entry hid the card by 6.97 s. A late playback event after an audio seek reopened the hidden card on both editions. The full-screen local cases also stayed visible after a 3.8 s media delay, an autoplay rejection followed by tapping fullscreen, and repeated native waiting/playing events. The emulator initially tried to resize the host fullscreen window. Changing the emulated screen metrics kept the real fullscreen API active.

The card was announced when the track was selected, on each playing event in Home and on retry after an autoplay rejection. Only a new track selection or explicit player interaction should start a fresh interval. The owner's device timing is unknown.

## DONE · 2026-12-28 21:47 +03:00

Hygiene: TWINS: checked every announce and arm call, the fullscreen handler and blocked-play retry. The playing callback updates controls only. Continuing the selected track keeps the existing deadline.

Functional run: [Home driver](../tests/home-player-browser.mjs) and [report](../testcases/reports/2026-12-28_160.md). After the slide, the right edge measured −22 px. Late playback did not bring the card back. A tap still renewed the timer.

## Decisions made without the owner

[AI] Keep the documented six-second interval and the 460 ms slide. Reproduce the delay with controlled transport and seek events. No physical device trace was available.
