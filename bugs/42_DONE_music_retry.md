# Bug 42 — Interrupted music downloads left playback behind

[AI] S2 · 2026-12-28 21:47 +03:00 · Fixed for 1.6.0. [Cases](../testcases/TC_music_160.md).

## Repro and expected result

Fail all transfers, enter a match, restore the network and fail only the first battle recording again. Expect the next eligible recording to start. On 118 the game stayed silent at 4:59 with seven complete files. In the library, retry a failed recording and tap its note again before the response arrives. On 119 it started playing despite the second tap.

## DONE · 2026-12-28 21:47 +03:00

Hygiene: TWINS: checked the unavailable marker in automatic selection, manual retry and rating changes. A completed eligible alternative can replace a pending battle request. A manual request stays cancellable throughout its retry.

Functional run: `node tests/music-queue-browser.mjs` verified both recovery paths, cancellation, priority and the disabled choice on 120. [Report](../testcases/reports/2026-12-28_160.md).

## Decisions made without the owner

[AI] Keep completed files until the page closes. Retry missing recordings with a three-second initial delay, doubling to one minute, and on network restoration. Keep the private upload library separate.

## Follow-up · 2026-12-28 21:58 +03:00

The original absolute one-minute deadline repeatedly discarded progress on slow transfers. A throttled 3,270,358-byte track took 68,218 ms and completed after the inactivity fix. The [21:51 and 21:55 decisions](../GOAL.md) set a three-minute inactivity timeout and require resumption. The range regression resumed at offsets 12,345 and 45,678, retried the latter after a connection loss and played the complete recording.

On 123, with all battle ratings at zero, opening the empty player while the first recording was still downloading caused automatic playback on arrival. On 124 the player distinguishes a title shown for rating from a pending playback request. A delayed song stayed paused until explicit playback in the same [queue driver](../tests/music-queue-browser.mjs).
