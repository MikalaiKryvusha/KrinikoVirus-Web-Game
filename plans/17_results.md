# Plan 17 — Match results for 2.2.0

> **Created:** 2026-12-29
> **Parent:** [Interview 008, Q1](../interviews/interview_008_results.md) · [Research 16](../researches/16_match_results.md)
> **Status:** [Released in 2.2.0 (217)](../testcases/reports/2026-12-29_220_public.md) · 2026-12-29 16:44 +03:00
> **Outbound:** [Published notes](../releases/2.2.0.md) · [author proofreading](../homeworks/10_release_220_copy.md).

**Goal vector.** Show how the final standings came about. Keep play, pause, scoring and the room protocol unchanged.
**Acceptance.** B opens on the team table. A player leads to the first actual peak. An event leads to its actual score. On seed 4 at 0:45 the colonies show 147, 77, 12, 5 and the score is 15–21. The final score is 100–48. Check with `node tests/timeline-browser.mjs`.

INTENT: 2.1.0 показывает таблицу. По решению 008 в 2.2.0 к ней добавляются графики и события партии.
FORK: A | B | C · placement and touch area · interview 008 B. Per-frame vs per-tick recording · missed peaks and replay · research 16 and the KUIPS fixture.

- [x] Record local samples, peaks and events, including room replay. Compare against the fixture and all modes in tests/history.test.mjs.
- [x] Implement the three tabs, details and help from B on the existing overlay. Exercise the cases below and the existing results and pause checks.
- [x] Review the complete diff independently, verify findings and repeat to a clean round. Refresh KUIPS, README and release notes. Check the build, suites and both local packages.

## Cases and risks

| Priority | Scenario | Observation |
|---|---|---|
| Smoke | Finish the four-player KUIPS match, inspect the chart, event and peak | Numbers above, exact ticks, initial cursor at finish |
| High | Repeat with zero scores, tied finish, subsecond finish, survival and nonconsecutive teams | No duplicate team scores, finite chart, seconds for survival, draw has no crown |
| High | Rewind the same room, replay, rematch or leave | No stale samples or duplicate events, online rematch absent |
| High | Switch metrics, group allies, hide lines, open and dismiss help and details | Time retained, one line remains, keyboard and touch reach the controls |
| Medium | Rotate, use a small screen, change language including Arabic, use controller | No clipped controls across 15 locales. Player floats above a centred panel |
| High | Run the offline HTML and the extracted ZIP | 2.2.0 opens independently, results reachable |

[AI] Evidence in [the run report](../testcases/reports/2026-12-29_220.md). Device emulation excludes physical touch hardware. EXP-0014, 0016, 0022 and 0023 apply.

## Decisions made without the owner

[AI] Keep the report in memory only for the current match. Count losses from the initial population plus births minus survivors. Show the metric that determines the standings in each mode. Record first sole leads, changes of leader, ownership changes in objective modes, changes of Hunter and the final outcome. Back closes the current detail before leaving the results. On narrow screens the four values sit below their labels.
