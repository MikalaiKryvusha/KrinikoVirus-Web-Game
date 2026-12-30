# Bug 78 — The briefing rehearses disabled boosts

**Status:** ✅ DONE · **Severity:** S2 · **Fixing:** this session
**Build:** 325 · **Environment:** Chromium · **Evidence:** [D7](../testcases/TC_display_input.md)

## Goal and acceptance

In a two-colony game without boosts, prepare each colour once. Keep both growth marker states and all nine preparations when boosts are enabled.

## Result and plan

INTENT: start a match without boosts. Nine synthetic scenes cost 18 field draws. After the last colony they add no resources ([bug 70](70_DONE_first_use_stutter.md)).

- [x] Limit the synthetic scenes to the colony count without boosts.
- [x] Count them in the briefing. Confirm first-use and graphics recovery with boosts.

## Decisions made without the owner

[AI] Keep one preparation scene for each colony when boosts are off. Both growth site lifetimes appear among the first two.

## ✅ STATUS: DONE (2026-12-30 10:34 +03:00)

Hygiene: build and regression checks in [the release report](../testcases/reports/2026-12-30_301.md).

Functional run: Two colonies took two preparation scenes instead of nine, four draws instead of eighteen. Normal boost startup needed no late uploads.
