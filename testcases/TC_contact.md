# Test cases — Enemy contact

**Created:** 2026-12-28 · **Under test:** combat in web/match.js · **Baseline:** 2fe0740
**Test basis:** [GOAL](../GOAL.md), the 28 December request for mutual death on collision, [plan 04](../plans/04_roster.md) for alliance immunity.

## Goal and acceptance

Avoid enemies swimming through one another. When two opponents touch, the match shall remove both that step and credit one kill to each colony. Maintain friendly immunity. A virus shall count in at most one pair.

## Cases

| Case | Steps and expected observation | Technique | Status |
|---|---|---|---|
| C1 smoke | Play Hunt in Chromium. Send two swarms towards each other with flags. Read equal positive kill counts and observe the front. | User path | pass, 38 kills each on pause |
| C2 | Advance an isolated pair from just outside contact to exactly 8.5 units. Check both losses, credit, effects, draw and frozen result. | Boundary, transition | pass, 2 alive at 8.51 and 0 at 8.5 |
| C3 | Overlap one with two, then several pairs. No survivor has an enemy in contact. Each death counts once. | Density | pass, 1 survivor then 0 |
| C4 | Overlap allies and enemies in four colonies. Only the enemies die. | Team partitions | pass, counts 1/1/0/0 |
| C5 | Open Help in Russian and English. Read the contact rule. | Localisation | pass, both languages specify immediate mutual death |
| C6 | Repeat ten pilot matches, compare time to contact and loss. | Seed variation | pass, first combat rings and kills coincide |

Control for C1–C4: run the same encounters on the old probabilistic rule. C2 also checks separation. Browser emulation does not cover phone hardware.

## Implementation checklist

- [x] Reproduce the mixed front in Hunt and run C2–C4 against the old combat rule.
- [x] Resolve each enemy collision as one immediate mutual kill. Keep allies safe.
- [x] Check the HUD, match duration, both help texts and the portable build. [Run report](reports/2026-12-28_contact.md)

INTENT: the code and previous GOAL.md allowed enemies to survive a touch. The new rule requires both to die on first contact.
FORK: immediate or probabilistic mutual loss · risk of sustained interpenetration · the 28 December request specifies mutual kills on collision. Plan 04 preserves alliance immunity.
