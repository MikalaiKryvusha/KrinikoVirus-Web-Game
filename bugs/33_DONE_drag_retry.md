# Bug 33 — A retried move can overtake release

[AI] S2 · 2026-12-28 20:23 +03:00 · 1.5.0 (105) · Fixing this session.

## Repro and expected result

In a two-client Hunt drag the guest flag from x 600 through 500 to 400 on a 960 × 540 screen. Drop the intermediate request before it reaches the room and release during the delay. Expect the flag at world x 555.42. Chromium showed 694.27 on replay.

## Cause

The retry was queued behind the final move. The relay accepted both, but the client had no flag at the source of the final move at that tick. Retry the same order within its original queue position. Check loss of both a request and its response.

## DONE · 2026-12-28 20:39 +03:00

Hygiene: `node --test tests/rooms.test.mjs` replayed single and double loss of requests and replies plus HTTP 503. TWINS: all flag commands share web/network.js. The first fix still lost the second retry. A per-session queue now keeps unacknowledged orders ahead of dependent commands.

Functional run: `node .work/review150_1.mjs` dropped the first move and finished at world x 555.42, matching the control. The local room driver compared both clients and a reloaded guest.

## Decisions made without the owner

[AI] Retry transient errors once immediately using the same key. Resume delivery on the next poll or command. Abandon rejected orders on permanent errors.
