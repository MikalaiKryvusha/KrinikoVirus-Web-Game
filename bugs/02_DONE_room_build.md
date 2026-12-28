# Bug 02 — Incompatible simulations in one room

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** 2026-12-28 · **Fixing:** this session

## Repro and evidence

Create a two-player room with one build and use the invitation from another. Try a new seat and re-entry with boosts off. Build 21 accepted the guest. The opening time could be 5:00 for the host and 1:30 for the guest. The new rejection check failed on the old relay.

## Fix and acceptance

The boost capability covered only one setting. Compare the game source stamp saved at creation with the guest stamp before claiming a seat. Unstamped clients can still play together.

TWINS: The join and re-entry paths share one check. The new guest receives HTTP 412 and can reload without consuming the invitation.

## Decisions made without the owner

[AI] The boost capability covered only one setting.

## ✅ STATUS: DONE (2026-12-28 13:06 +03:00)

Hygiene: reproduced on the earlier build and covered by [the regression check](../tests/rooms.test.mjs).

Functional run: `node tests/online-browser.mjs --local --boosts` on local Chromium. The mismatched guest saw the version warning. After reload, both players matched at tick 743. [Report](../testcases/reports/2026-12-28_110.md).
