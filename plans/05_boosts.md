# Plan 05 — Optional map boosts

## 1.2.0

[OWNER] 2026-12-28 15:20 +03:00 · «Вирусы двигаются под броуновским движением и тягой флагов!»

[AI] Remove all ordinary enemy attraction and the former rush toward a nearby opponent. Keep actual contact, Caffeine's drift multiplier and the explicit repulsion of Biophobia. Treat the older approach observations below as historical. Compare identical noise and flag paths with an opponent nearby and far away.

[OWNER] 2026-12-28 15:18 +03:00 · «Эффект бексерка ослабили? Чтобы не такими агрессивными вирусы становились»

[AI] Distinguish the survival roll, local engagement movement and the planner's decision to plant an attack flag. [Paired trials](../testcases/reports/2026-12-28_120_play.md) measure each separately.

[OWNER] 2026-12-28 14:24 +03:00 · «за 5 секунд до исчезновения - он должен начать плавно мерцать». «Действующие пусты внизу слева группировать построчно по цвету команды, и рисовать их меньше, чтобы не так много места занимали.»

- [x] Check the five-second warning boundary, the steady reduced-motion alternative, ring size, compact rows per colour, pause and simultaneous effects.

[OWNER] 2026-12-28 14:21–14:22 +03:00 · «Берсерк безумно сильный сейчас, сильно понерфить». «Нужно сферу синюю полупрозрачную рисовать, а не буквально Щит». «Вверху на худ остались кривые мечи. Исправить на наши новые!» «Бусты спавнить немного реже».

- [x] One 20% chance per virus per continuous Berserk activation. Verify both sides of the threshold, extensions, hunger and replay.
- [x] Check the protected colony and the icon against [the reference observations](../researches/08_immunity.md). Check every HUD blade against the Hunt path.
- [x] Preserve the opening and item lifetime. Check post-collection waits of 2–4 seconds and expiry waits of 14–22 seconds. Verify real repeat pickups.

> **Created:** 2026-12-28
> **Parent:** [Map boosts](../ideas/02_map_boosts.md) and the request to switch them on or off
> **Status:** Verified locally 2026-12-28 11:21 +03:00. [Run report](../testcases/reports/2026-12-28_boosts.md)
> **Outbound:** Published and verified on GitHub Pages with room service version 4. [Report](../testcases/reports/2026-12-28_110.md).

## Goal and acceptance

Offer a choice between the existing game and a race for a temporary item. The host chooses before the round. The guest sees that choice. With boosts off, the seeded simulation must match 067dea0.

INTENT: the old roster and room had no boost setting. The requested switch controls the pickups in idea 02.

- [x] Check the KUIPS proposal and place a persistent switch in setup. Test English and Russian, narrow screens, gamepad and a new round.
- [x] Resolve a single reachable pickup after normal combat. Verify spawn, expiry, retry, contested contact, speed, hunger, wave, AI and unchanged site sequence.
- [x] Show the pickup and remaining effect on the field. Check the portable build and the command interface.
- [x] Carry the host setting through the room and replay. Verify two clients, a late command, a disabled round and fallback for older rooms.

## Decisions made without the owner

Use the proposed colony-wide rush and food reserve, with a local wave. The setting is initially off and available in all modes. Try the suggested timings and keep movement, collision and score unchanged when it is off.

## Follow-up — controls and boost art

- [x] Move boost explanations to How to play and leave START in the rules dialog. Animate each boost in the guide, field and timer.
- [x] Give the team selector a downward chevron and a selectable list. Animate opening controls and panels. Respect reduced motion.
- [x] Reserve stable metric positions across digit boundaries on two and four-colony displays.

See [references](../researches/02_boost_guide.md) and [verification](../testcases/reports/2026-12-28_guide.md).

## 1.1.0

[AI] 2026-12-28 13:41 +03:00. Check active guest departure both before and after the host sees the seat, reusing the invitation in the same tab. Only an explicit host revocation or replacement cancels an open seat.

[OWNER] 2026-12-28 13:29 +03:00 · «Список бустов должно быть понятно, что его можно вниз скролить - справа нужен скролл бар». Keep it visible whenever there are more rows.

[OWNER] 2026-12-28 13:18 +03:00 · «В списке бустов в карточке буста: иконка слева, название справа».

[OWNER] 2026-12-28 13:17 +03:00 · «Можешь больше тем сделать, чтобы их отдельно описать, но не смешивать все вместе в описание одной темы.» [AI] Separate growth, hunger, rally points, attraction, combat, teams and gamepad controls.

[OWNER] 2026-12-28 13:13 +03:00 · «Не Ваши флаги, а Точка сбора». The controller illustration follows the [compact gamepad reference](../researches/05_gamepad.md).

[OWNER] 2026-12-28 13:10 +03:00 · «Рывок переименовать в Кофеин». Keep the existing command key `rush`.

[OWNER] 2026-12-28 13:10 +03:00 · «Волна переисеновать в Толчок». Keep the existing command key `wave`.

[OWNER] 2026-12-28 13:11 +03:00 · «Запас переименовать в Аутофагия». Keep the existing command key `reserve`.

[OWNER] 2026-12-28 13:07 +03:00 · «А экран с механиками игры - горизонтальный список слева с темами, справа от списка - поле с текстом и картинками пояснения выбранной темы».

- [x] Check the left topic list and right illustration with matching text in each locale. Return from the boost grid, change topics, verify focus, open and exit the guide with the controller.

[OWNER] 2026-12-28 13:06 +03:00 · «Экран бустов нужно делать сеткой скролящегося списка».

[OWNER] 2026-12-28 13:15 +03:00 · «Бусты списком-сеткой иконок и названием, а внизу описание выбранного».

- [x] Keep each name and animated icon in a scrollable grid. Keep the selected description below it. Check the first and last cards, wheel and finger scrolling, keyboard, controller, RTL, fixed tabs and close action.

[OWNER] 2026-12-28 12:57–12:59 +03:00 · «Делаем бусты на 20 секунд, но слабее силу». «Имунитет не должен от голода защищать, только неуязвимость для врага». «Волна и БиоБомба без изменений». This supersedes the durations below. [AI] Keep one Berserk save per virus across extensions and Reserve as hunger protection. Reduce Rush and Stimulant to +25%, halve the Budding rate and reduce the retreat impulse. A second timed pickup adds 1200 steps without multiplying strength.

[OWNER] 2026-12-28 12:48 +03:00 · «На 10 секунд скорость движения колонии выше на 50%». [AI] Apply Caffeine to drift with or without flags. Leave knockback and separation unchanged.

[OWNER] 2026-12-28 12:39 +03:00 · target 1.1.0 and strict independent review, following the two pending requests in RemoteLLM messages 474 and 485. Keep pickups optional. Preserve ordinary allied safety, the existing controls and all five modes.

[OWNER] 2026-12-28 12:50 +03:00 · «Делаем буст, который на 10 секунд повышает плодовитость колонии у точек роста». At 12:52 +03:00 the owner named it «Стимулятор». [AI] Trial increase of 50% in birth chance per tick. The two-second safety net and population cap remain in place.

[OWNER] 2026-12-28 12:53 +03:00 · «Делаем буст Почкование - 10 секунд вирусы получают свойство случайно разделиться на два даже вне точек роста». [AI] An uninterrupted ten seconds gives each surviving virus a 25% chance of at least one division, subject to the cap. A parent produces one offspring per successful division. The colony still loses viruses to hunger and combat.

[OWNER] 2026-12-28 12:55 +03:00 · «Поднятые бусты должны отображаться списком внизу слева с кольцами истечения их времени вокруг иконки буста. Поднятие нескольких однотипных бустов приплюсовывает время жизни буста, и он длится дольше».

[OWNER] 2026-12-28 12:56 +03:00 · «Делаем буст Биофобия - вирусы врага броуновским движением отскакивают от приближающихся вирусов колонии. Они словно бояться таких вирусов и их отталкивает против их воли.»

- [x] Check Biophobia with an opposing flag, a closer third-party virus, allies and a second simulation of the same seed. Repulsion ends at expiry.

- [x] One bottom-left ring per colony and kind. Preserve the remaining ticks on extension, freeze on pause, clear on expiry, elimination and rematch. Check overlap of independent effects, separate owners and an actual repeat via flag input.

- [x] Rebuild and independently review the inherited combat, menu, version and language changes. Reproduce findings and repeat review after fixes.
- [x] Strengthen contact under Berserk. Check several opponents in one tick, a second activation, hunger, expiry and ordinary combat with boosts off.
- [x] BioBomb kills part of the nearby enemy force and pushes survivors away. Check the boundary, score, dead units, allies and the collecting colony, including collisions during knockback.
- [x] Check the seventh boost on both sides of the growth radius, during and after 1200 steps, with allies and at capacity.
- [x] Check Budding inside and outside sites. Count a division as one birth, exclude dead parents and prevent exceeding the cap.
- [x] Exercise nine animated icons in the KUIPS guide, game and timer. Check both HTML exports, fifteen languages, keyboard, touch, RTL and reduced motion.
- [x] Verify replay, versions, disabled boosts, failed invitations and retry. Review the delivery diff, publish the compatible room service and web tree, then read the live author card, both links and host/guest state.

INTENT: the inherited pool had four pickups. The published pool has nine. [AI] Berserk saves each virus once per continuous activation. BioBomb rounds one third of the nearby unshielded enemies to the nearest whole number. Longer timed boosts follow the 12:57 decision above.
