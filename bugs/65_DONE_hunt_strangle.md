# Bug 65 — The Grandmaster ends a lost Hunt by killing its prey

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 (217)
**Fixing:** this session

[OWNER] 2026-12-29 18:01 +03:00. «Немного странно ведет себя Гройсмейстер ИИ в ОХОТЕ. У него королева, но у него не хватает отчков для победы, у него большая колония, и он не дает развиться сопернику, чтобы очков заработать на убийстве его вирусов - это его единственный способ очков заработать и попвтаться выиграть - а он агресивно душит остатки колонии врага.» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 18:18. «Королева от голода не должна умирать, пока есть хоть один простой вирус в её колонии» · «Только если она одна остаётся - она может умереть от голода и уронить ДНК на игровое поле» <!-- attribution-ok: current chat, 2026-12-29 -->

## Goal and acceptance

Behind on points with a large swarm, the Grandmaster stands back while too few rivals are left, then harvests. Ahead on points it still finishes them. The Queen starves only as the last of her colony and leaves the DNA on the field.

## Symptom and reproduction

200 viruses with the Queen against 25, score 30 : 80. The match ends with the last rival and the board names the winner, so each such kill loses the match. Against another Grandmaster 2.2.0 lost 12 of 12 within 16 seconds.

## Root cause and fix

INTENT: value() in web/mind.js treats every rival as a threat and decide() has no option to stand back; the owner expects play for the win; GOAL.md asks for an opponent that wants to win.

- preyShortage() tells how many more viruses are needed for the gap on the board. While they are short, their growth is worth something, attack and the pasture next to them lose value, a new option leads aside. When there are enough, attack gains value at once.
- The skill `herding` grows over the seven levels, 2% to 100%.
- Hunger skips the Queen while her colony has another virus. The last Queen drops the DNA at her place. Before, hunger handed the role to a rival and broke the Hunter's plan.

48 scenes against a rival that flees and feeds: 33 wins, 18 before. The ladder of levels in Hunt stayed within its error (7:4 63% ±19, 7:1 71% ±18).

TWINS: searched the ends decided by the board in web/mind.js. Harvest (time) and Survival end the same way, but there the own births and time also score, so waiting is not needed.

Hygiene: tests/mind.test.mjs (fails on 2.2.0), tests/skills.test.mjs, tests/hunt.test.mjs.
Functional run: `node tests/hunt-browser.mjs`, `node tests/guide-modes-browser.mjs`, 48 simulated scenes read second by second.

## Decisions made without the owner

[AI] A kill by a team that dies out in the same exchange still passes the role to a surviving rival. The leader of a Hunt can win by losing its last viruses, since the board decides. This rule is unchanged and stands as a question for the owner.

## ✅ STATUS: DONE · 2026-12-29 +03:00
