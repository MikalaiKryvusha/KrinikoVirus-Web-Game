# Bug 67 — The Grandmaster drives its own Queen away from the swarm

**Status:** ✅ DONE, published in 3.0.0 on 2026-12-30 · **Severity:** S2 · **Version/build:** 2.2.0 (273), also in the published 2.2.0
**Fixing:** this session

[OWNER] 2026-12-29 22:31 +03:00, with a screenshot. «Очень странно себя вел один гройсмейстер, у него королева одна далеко от роя, и он её флагами гонит куда-то вдаль. Я не понял этой тактики, я думал, что королеву нужно беречь. Словно он не видел или не понимал, что этот вирус одинокий, который далеко от роя его флагами держится, - это королева» <!-- attribution-ok: current chat, 2026-12-29 22:31 +03:00 -->

[OWNER] 22:33. «И где несущий флаг в Capture The Flag он знает? "Видит" его? Его же тоже нужно беречь, верно?» <!-- attribution-ok: current chat, 2026-12-29 22:33 +03:00 -->

## Goal and acceptance

A strong computer player keeps its Queen and its flag carrier among guards, and plays no weaker for it. Scale: share of the time with 40 or more viruses in which fewer than 3 (or 5%) of them stand within 90 units of her. Meter: 24 Hunts of four Grandmasters. Target: under 1%, wins against the old brain 50% within the error.

## Reproduction

24 Hunts of four Grandmasters: the Queen was alone 3.9% of the time, 73 s in the worst match. Capture the Flag: the carrier 2.1%.

## Root cause and fix

INTENT: decide() gets the place of every Queen and uses it for a rival or an allied one only; the owner expects the own one to be guarded; GOAL.md asks strong levels to understand what each mode is about.

- The look-ahead in web/mind.js spread the role evenly over the colony and let the white flag travel with the largest group. A stray Queen now makes a group of her own, falls with her few companions, and her role is worth the points of the time that is left.
- New art `ward` in web/skills.js, 3% to 100% over the seven levels. The swarm and the stray meet between them. No pole outside the swarm that would pull her out of it. A large swarm that hunts with a stream plants one pole beside her on the inner side.

## Measured after the fix

| 24 matches | Queen alone, before | after | Carrier alone, before | after |
|---|---:|---:|---:|---:|
| four Grandmasters | 3.9% | 0.3% | 2.1% | 0.8% |
| two Grandmasters | 1.3% | 1.2% | 3.5% | 1.1% |

New brain against the old one, two colonies, 120 matches each: Hunt 52% ±9, Capture the Flag 48% ±9.

TWINS: searched every use of `queen` and `flag.player` in web/ai.js and web/mind.js — found 2 sites, the Queen and the carrier. Both go through wardOf(). An allied Queen or carrier already has an escort.

## Decisions made without the owner

none

## ✅ STATUS: DONE (2026-12-30 05:58 +03:00)

[Published and checked](../testcases/reports/2026-12-30_300_public.md).
