# Bug 62 — Gamepad ignored in room dialogs

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 candidate, 2026-12-29
**Fixing:** this session

## Goal and acceptance

B closes host and guest dialogs. The guest can select a device.

## Symptom and reproduction

While a room dialog was open, B and directional input did nothing. Reproduce on the pre-fix snapshot described in [the audit](../reports/KAIF_AUDIT/2026-12-29_game_rooms.md#f62--gamepad-ignored-in-room-dialogs).

## Root cause and fix

`web/main.js:1356` · `if(!$('roomPanel').hidden){if(!$('joinBox').hidden && !$('guestControl').disabled)guestDevices();return}`

Read button edges and traverse visible dialog actions. Keep the controls behind the dialog inert.

TWINS: [cross-checks and evidence](../testcases/reports/2026-12-29_rules220.md). EXP-0009 · controller. Plan 04.
Hygiene: source comparison and focused assertions.
Functional run: `node tests/room-start-browser.mjs` and the corresponding observed path in the linked report.

## Decisions made without the owner

[AI] Read button edges and traverse visible dialog actions. Keep the controls behind the dialog inert.

## ✅ STATUS: DONE (2026-12-29 16:15 +03:00)
