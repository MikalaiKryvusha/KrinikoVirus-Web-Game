# Bug 76 — A lost controller can pause only one screen

**Status:** Open · **Severity:** S2 · **Fixing:** this session
**Build:** 324–325 · **Environment:** Local worker, Chromium, simulated controller · **Evidence:** [D5](../testcases/TC_display_input.md)

## Goal and acceptance

Keep the room clock authoritative. After one lost pause request and a successful poll while the pad remains absent, both clients must show the same tick. One press after reconnecting must resume the room.

## Steps to reproduce

1. Start a room with a controller on the host.
2. Disconnect the pad while the first pause request fails.
3. Reconnect and press Resume.

## Result and plan

INTENT: the host shows an unconfirmed pause while the guest keeps playing. Shared pause requires confirmation from the relay (EXP-0003).

- [ ] Keep local pause immediate. In a room send one request at a time, wait for the service and retry after connectivity returns if the pad is still missing.
- [ ] Exercise the two-client test and compare the paused state and resumed controls.
