# Bug 76 — A lost controller can pause only one screen

**Status:** ✅ DONE · **Severity:** S2 · **Fixing:** this session
**Build:** 324–325 · **Environment:** Local worker, Chromium, simulated controller · **Evidence:** [D5](../testcases/TC_display_input.md)

## Goal and acceptance

Keep the room clock authoritative. After one lost pause request and a successful poll while the pad remains absent, both clients must show the same tick. One press after reconnecting must resume the room.

## Steps to reproduce

1. Start a room with a controller on the host.
2. Disconnect the pad while the first pause request fails.
3. Reconnect and press Resume.

## Result and plan

INTENT: the host shows an unconfirmed pause while the guest keeps playing. Shared pause requires confirmation from the relay (EXP-0003).

- [x] Keep local pause immediate. In a room send one request at a time, wait for the service and retry after connectivity returns if the pad is still missing.
- [x] Exercise the two-client test and compare the paused state and resumed controls.

## Decisions made without the owner

[AI] The server confirms a shared pause. Ignore duplicate automatic requests while one is pending or the room is offline. Retry on recovery only if the device remains disconnected.

## ✅ STATUS: DONE (2026-12-30 10:34 +03:00)

Hygiene: build and regression checks in [the release report](../testcases/reports/2026-12-30_301.md).

Functional run: A dropped request and a retry stopped both clients at tick 462. One press resumed both.
