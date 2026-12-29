# Plan 19 — Hunt starts at the DNA

> **Created:** 2026-12-29
> **Parent:** [Queen Hunt](../ideas/04_mutant.md) · [2.2.0 release condition](18_render_rate.md#release-condition)
> **Status:** 2026-12-29 15:39 +03:00 · implementation
> **Outbound:** Independent review before publication.

[OWNER] 2026-12-29 15:35 +03:00. «В режиме Охота, давай сделаем вначале, что не случайная команда получает Королеву. А в центре карты находится поднимаеный предмет - спираль днк, с тремя вращающимися вокруг неё электронамми. Тот, что первый её коснётся из вирусов - тот становится Королевой.» <!-- attribution-ok: current chat -->

[OWNER] 2026-12-29 15:36 +03:00, received 15:37. «А потом уже мутация Королевы передаётся по старым правилам - команда, убившая Королеву, в ней получает Королеву» <!-- attribution-ok: current chat -->

[OWNER] 2026-12-29 15:37 +03:00. «Причем давай сделаем что не случайный вирус получает Королеву, а какой-то случайный из тех, кто находится вблизи к месту, где убивают предыдущую Королеву. То есть, мутация Королевы не куда-то случайно передается, а именно где-то рядом с местом убийства Королевы» <!-- attribution-ok: current chat -->

**Goal.** Make the first Hunter a contest for the centre. Keep succession local to the fight and consistent across clients.

**Acceptance.** The field begins with one DNA helix and three orbiting electrons at the centre, no crown. The first virus to collect it becomes the Queen itself. A subsequent kill transfers the role to a surviving virus on the killer's team near the victim. No second pickup. The existing Hunter score, alliance totals, starvation fallback, timer and movement streams remain intact.

INTENT: 206 chooses the first Queen at random. The owner orders a central pickup followed by nearby succession on the killing team.
FORK: random initial draw | contested pickup · fairness and replay · owner at 15:35 and 15:37. Existing boost resolution and flag pickup in web/match.js and web/objectives.js resolve the closest survivor after contact.

- [ ] Inspect a KUIPS preview. Show the helix, three distinct electrons, motion and reduced motion.
- [ ] Implement the rules, AI goal, command view and event. Check first contact, simultaneity, ally, kill, no nearby candidate, extinction, hunger, immunity, bomb, rematch and deterministic replay in tests/hunt.test.mjs and tests/history.test.mjs.
- [ ] Update all 15 languages, lesson, briefing, public copy, gallery and KUIPS. Test games offline and online and inspect actual frames.
- [ ] Independently review all affected code and repeat the release checks.

## White flag

[OWNER] 2026-12-29 15:39 +03:00. «И как-то сейчас цифра номера команды в белом флаге Capture The Flag некрасиво дёргается внутри белого полотнища флага... Можно как-то более совершенно сделать логику отображения номера команды в флаге? Более плавно, более синхронно с движением флага» <!-- attribution-ok: current chat -->

INTENT: the team number follows the pole at a fixed height. The owner asks for the number to follow the waving fabric.

- [ ] Use the actual cloth wave and its centre for the optical centre of the digit. Exercise 30/60/120, a reversal at the rim, all four numbers, still mode, handoff and drop. Preserve the existing flag size and carrier rule.

## Decisions made without the owner

[AI] Use the ordinary pickup radius of 24 world units, after movement and combat. On the first eligible tick choose the closest survivor, using the separate seeded Hunt stream on exact ties. For a kill use the existing growth radius of 82 world units around the victim, falling back to the nearest surviving teammate. If the killing team died or the Queen starved, retain the old choice of a surviving rival colony and prefer its nearby viruses. The DNA exists independently of boosts.
