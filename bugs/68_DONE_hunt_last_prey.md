# Bug 68 — The Grandmaster hunts the last prey down when it needs only a little more

**Status:** ✅ DONE, published in 3.0.0 on 2026-12-30 · **Severity:** S2 · **Version/build:** 2.2.0 (298)
**Fixing:** this session

[OWNER] 2026-12-30 00:02 +03:00. «Да, побеждает лидер по очкам, даже если его колонию разгромили. Это добавляет стратегической глубины. И я писал про это, что словно ИИ не понимал, что у другой разгромленной колонии очков больше, и ему сейчас не выгодно душить оставшихся соперников, если они не дадут ему достаточного числа очков до победы. Сильные ИИ должны оценивать примерно численность соперников, чтобы понимать, душить их сейчас, или дать им развиться, чтобы они дали ему больше очков.» <!-- attribution-ok: current chat, 2026-12-30 00:02 +03:00 -->

[OWNER] 00:38. «Различать отдельные команды и отдельных игроков - важно для ИИ, это может быть ценно при планировании.» <!-- attribution-ok: current chat, 2026-12-30 00:38 +03:00 -->

## Goal and acceptance

A strong player sees every team of a Hunt for itself: who leads on the board, also when that colony has died out, who is the largest, how much prey is left. It does not bet the match on prey that is worth too little, and it plays no weaker for it. Scale: share of the Hunts won by one new Grandmaster against two old ones. Meter: `node tools/ai-duel.mjs --modes hunt --players 3`. Target: not below the even 33% by more than the error.

## Reproduction

Three Grandmasters, map 4 of 1280×760, second 47. Scores 19, 27 and 30, the leader is dead. 58 viruses with the Queen against 7. The gap is 11 points, the prey is worth 7. The Grandmaster walks to the site of the prey and loses the match by two points five seconds later. Of twelve such maps five ended with the last kill, and the survivor lost four.

## Root cause

INTENT: value() in web/mind.js added all rivals up and gave an end decided by the board the full worth, however narrow; the owner expects a player that waits when the prey is not worth enough and tells the teams apart; bug 65 asks for the same.

The imagination let the prey grow from 7 to 13 on the way and saw a sure win by two points, worth 20. Every plan to wait was worth 2 or less.

## Tried and dropped

- Trusting a narrow win less, without a better worth for waiting. 42% ±13 on 55 matches, 25% ±7 on 160. It was worse than before.
- Waiting far away until the prey is worth 1, 1.5 or 2.5 times the gap. 123 endgames were played on from the same moment. 24% won as before, 22%, 26% and 22% with waiting.

The endgames explain it. When the leader is alive and small, it gains by dying, since the match ends and the board names it. Against such a leader the larger colony won 6%, behind a dead one 44%. The match is decided earlier.

## Fix

huntOdds() in web/mind.js judges an imagined end by the odds to win, fitted to 44,897 snapshots of 420 real Hunts of two to four strong players, teams included. On matches kept aside it names the winner in 84% of the snapshots, the sizes alone in 64%. A lead at the end has to stand out against the points that were only imagined. The skill `herding` blends it with the old judgement, so weak players go by the sizes.

| New Grandmaster against the old one | Matches | Wins | Even |
|---|---:|---:|---:|
| three colonies, three sets of maps | 499 | 35% ±4 | 33% |
| two colonies | 200 | 50% ±7 | 50% |

It is as strong as before and no longer throws away the match of map 4.

TWINS: searched the ends decided by the board in web/mind.js. Harvest and Survival end the same way, but there the own births and time also score, so nobody depends on the last prey.

Hygiene: tests/mind.test.mjs plays map 4, red on the mind before the fix.

## Decisions made without the owner

[AI] The rule that a small leader gains by dying stays, since the owner confirmed that the leader wins even when its colony is wiped out.

## ✅ STATUS: DONE (2026-12-30 05:58 +03:00)

[Published and checked](../testcases/reports/2026-12-30_300_public.md).
