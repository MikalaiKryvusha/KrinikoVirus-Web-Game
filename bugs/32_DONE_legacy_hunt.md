# Bug 32 — Cached Hunt clients cannot start a room

[AI] S2 · 2026-12-28 20:23 +03:00 · Worker version 7 · Fixing this session.

## Repro and expected result

Open two copies of the 1.4.0 client. Select Hunt, invite the second client and start. Expect the existing timed rule on both clients. The relay returned HTTP 400 and the host stayed in setup. Confirmed in Chromium against the current worker and a local room fixture.

## Cause

The worker rejected the old mode identifier for every build. The current menu and API must continue to reject that rule. Match only previously shipped clients at the relay. Keep build isolation on join.

## DONE · 2026-12-28 20:39 +03:00

Hygiene: tests/rooms.test.mjs checks paired legacy clients with and without stamps, mixed builds and current-client rejection. TWINS: the other legacy client was 09ad48c, which sent no build stamp or custom time.

Functional run: `node .work/review150_1.mjs` ran two 1.4.0 clients against the local relay. Start returned 200 and opened the briefing. New clients still played Queen Hunt.

## Decisions made without the owner

[AI] Allow the historical identifier only for the published legacy stamps and unstamped, untimed-configuration pairs with a ready guest.
