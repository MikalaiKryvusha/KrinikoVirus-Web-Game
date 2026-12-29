# Plan 19 — Hunt starts at the DNA

> **Created:** 2026-12-29
> **Parent:** [Queen Hunt](../ideas/04_mutant.md) · [2.2.0 release condition](18_render_rate.md#release-condition)
> **Status:** [Released in 2.2.0 (217)](../testcases/reports/2026-12-29_220_public.md) · 2026-12-29 16:44 +03:00
> **Outbound:** [Published notes](../releases/2.2.0.md) · [author proofreading](../homeworks/10_release_220_copy.md).

[OWNER] 2026-12-29 15:35 +03:00. «В режиме Охота, давай сделаем вначале, что не случайная команда получает Королеву. А в центре карты находится поднимаеный предмет - спираль днк, с тремя вращающимися вокруг неё электронамми. Тот, что первый её коснётся из вирусов - тот становится Королевой.» <!-- attribution-ok: current chat -->

[OWNER] 2026-12-29 15:36 +03:00, received 15:37. «А потом уже мутация Королевы передаётся по старым правилам - команда, убившая Королеву, в ней получает Королеву» <!-- attribution-ok: current chat -->

[OWNER] 2026-12-29 15:37 +03:00. «Причем давай сделаем что не случайный вирус получает Королеву, а какой-то случайный из тех, кто находится вблизи к месту, где убивают предыдущую Королеву. То есть, мутация Королевы не куда-то случайно передается, а именно где-то рядом с местом убийства Королевы» <!-- attribution-ok: current chat -->

**Goal.** Make the first Hunter a contest for the centre. Keep succession local to the fight and consistent across clients.

**Acceptance.** The field begins with one DNA helix and three orbiting electrons at the centre, no crown. The first virus to collect it becomes the Queen itself. A subsequent kill transfers the role to a surviving virus on the killer's team near the victim. No second pickup. The existing Hunter score, alliance totals, starvation fallback, timer and movement streams remain intact.

INTENT: 206 chooses the first Queen at random. The owner orders a central pickup followed by nearby succession on the killing team.
FORK: random initial draw | contested pickup · fairness and replay · owner at 15:35 and 15:37. Existing boost resolution and flag pickup in web/match.js and web/objectives.js resolve the closest survivor after contact.

- [x] Inspect a KUIPS preview. Show the helix, three distinct electrons, motion and reduced motion.
- [x] Implement the rules, AI goal, command view and event. Check first contact, simultaneity, ally, kill, no nearby candidate, extinction, hunger, immunity, bomb, rematch and deterministic replay in tests/hunt.test.mjs and tests/history.test.mjs.
- [x] Update all 15 languages, lesson, briefing, public copy, gallery and KUIPS. Test games offline and online and inspect actual frames.
- [x] Independently review all affected code and repeat the release checks.

## White flag

[OWNER] 2026-12-29 15:39 +03:00. «И как-то сейчас цифра номера команды в белом флаге Capture The Flag некрасиво дёргается внутри белого полотнища флага... Можно как-то более совершенно сделать логику отображения номера команды в флаге? Более плавно, более синхронно с движением флага» <!-- attribution-ok: current chat -->

INTENT: the team number follows the pole at a fixed height. The owner asks for the number to follow the waving fabric.

- [x] Use the actual cloth wave and its centre for the optical centre of the digit. Exercise 30/60/120, a reversal at the rim, all four numbers, still mode, handoff and drop. Preserve the existing flag size and carrier rule.

## Mode descriptions and score targets

[OWNER] 2026-12-29 15:52 +03:00. «Режимам на очки делаем выбор, до скольки очков идет игра с шагом 50, от 50 до 300, по умолчанию 100» <!-- attribution-ok: current chat -->

INTENT: the two score races use 100. Make 50, 100, 150, 200, 250 and 300 selectable in Domination and Capture the Flag, retaining 100 by default. Keep timed modes timed.

- [x] Check the six values and invalid input, separate remembered preferences, pre-match rule, rematch, room authority, replay, AI, meter, last standing and early victory. Keep defaults for earlier clients.
- [x] Apply reviewed wording for the seven modes in all 15 languages. Test legibility, actions and actual scoring.

[OWNER] 2026-12-29 15:47 +03:00. «Тут некрасивая стрелка пересекается со штриховым путем» (снимок «Как играть» → «Основы» → «Точка сбора»). <!-- attribution-ok: current chat -->

[OWNER] 2026-12-29 15:48 +03:00. «Пепепроверь описания режимов. У жатвы выживания и других - очень глупое описание, короткоея непонятное. Спрашивай у гугл Gemini, как написать простой красивый понятный текст на всех локалях. Не технические особенности режима нужно пояснять, а смысл и правила игрового режима для игрока.» <!-- attribution-ok: current chat -->

[AI] Finish the path with one tangent arrowhead. Verify the gap and both flag poles in the rendered lesson. The [Deathmatch labels and calmer setup panel](../researches/18_deathmatch.md) also belong to this candidate.

## Decisions made without the owner

[AI] Use the ordinary pickup radius of 24 world units, after movement and combat. On the first eligible tick choose the closest survivor, using the separate seeded Hunt stream on exact ties. For a kill use the existing growth radius of 82 world units around the victim, falling back to the nearest surviving teammate. If the killing team died or the Queen starved, retain the old choice of a surviving rival colony and prefer its nearby viruses. The DNA exists independently of boosts.
