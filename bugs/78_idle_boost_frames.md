# Bug 78 — The briefing rehearses disabled boosts

**Status:** Open · **Severity:** S2 · **Fixing:** this session
**Build:** 325 · **Environment:** Chromium · **Evidence:** [D7](../testcases/TC_display_input.md)

## Goal and acceptance

In a two-colony game without boosts, prepare each colour once. Keep both growth marker states and all nine preparations when boosts are enabled.

## Result and plan

INTENT: start a match without boosts. Nine synthetic scenes cost 18 field draws. After the last colony they add no resources ([bug 70](70_DONE_first_use_stutter.md)).

- [ ] Limit the synthetic scenes to the colony count without boosts.
- [ ] Count them in the briefing. Confirm first-use and graphics recovery with boosts.
