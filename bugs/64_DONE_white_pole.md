# Bug 64 — Poles stand on the pole of the white flag

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 (217)
**Fixing:** this session · [Owner report](../plans/20_interface_light.md) · follows [bug 50](50_DONE_hidden_flags.md)

## Goal and acceptance

A pole planted, dragged or set by a bot at a free white flag stands beside it. A white flag dropped at a pole lands beside that pole. Replays agree.

## Symptom and reproduction

Start Capture the Flag with bots. They aim at the exact centre of the white flag. In twelve games of a minute a pole shared its place in 8111 of 9947 ticks, and 36 of 140 drops landed on a pole.

## Root cause and fix

INTENT: freeSpot() compares only the flags of the players; the owner expects two poles never to share a pixel; bug 50 states «No two poles share a coordinate» without an exception.

freeSpot() counts the white flag while nobody carries it. step() applies the same rule when its carrier dies. After the fix: 0 of 9896 ticks, 0 of 147 drops.

TWINS: searched objects drawn with a pole — found the player flags and the white flag only. A carried white flag follows its virus and can pass a pole for a moment.

Hygiene: three cases in tests/poles.test.mjs fail with the published web/match.js and pass now.
Functional run: a match of four sides at 853×533, four poles visible side by side. [Report](../testcases/reports/2026-12-29_interface_light.md).

## ✅ STATUS: DONE · 2026-12-29 +03:00
