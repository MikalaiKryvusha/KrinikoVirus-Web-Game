# Plan 13 — Epic 12, phase A: room to move

> **Created:** 2026-12-28
> **Parent:** [Epic 12](12_EPIC_ai_freedom.md)
> **Status:** [AI] closed 2026-12-29 02:05 +03:00, numbers in testcases/reports/2026-12-29_200.md
> **Outbound:** —

Anchor: «Отход по числу доступных путей, скольжение вдоль края, ожидание вдали от стен».

**Goal.** A colony under attack keeps as many ways out as its level can see. Acceptance is items 1–3 of the epic.

- [x] Reproduce the trap with a pursuer that follows the swarm like a person. Record 1.6.1.
- [x] Compare 24 headings by clearance, reachable water and the price of a corner. Offer the rim to pinned swarms from level 5.
- [x] Compare weights on seeds 201–224, which the first draft never saw.
- [x] Rewrite tests/edge-retreat.test.mjs. Four walls and four corners at seven levels, a blocked lane, an incoming rival flag, open water, exact replay, the rim slide and a survival floor against the 1.6.1 numbers.
- [x] Measure the decision time with four full colonies.
- [x] Re-run the personality, strategy and Hunt tests and explain every changed expectation.

Risks: weights tuned to one stand, so the final numbers use other seeds. Longer decisions on phones, so measure the worst case. The test's old fixture put 110 rivals on one point beside the swarm, which no escape survives.
