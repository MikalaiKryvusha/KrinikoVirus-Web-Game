# Plan 04 — Match roster

## 1.2.0 · Controls and AI

[OWNER] 2026-12-28 15:39 +03:00 · «Игрок нужно центрировать заголовок колонки»

[AI] Centre the actual text within the first column in both reading directions and verify against the role cell bounds.

[OWNER] 2026-12-28 15:30 +03:00 · «Чем ниже интеллект, тем слабее все эти способности, некоторые вообще практически перестает использовать менее интеллектуальный ИИ, снижается мудрость, склонности к предугадыванию, стратегическому и тактическому планированию, скорость реакции»

[OWNER] 2026-12-28 15:32–15:33 +03:00 · «На самом низком уровне интелекта ИИ должен быть откровенно глуп, непредусмотрителен, не мудр, с низкой скоростью реакции и низкой интенсивности и тягой к победе, глупышка». «Делаем 7 уровней интеллекта. 3 глупых слева ,средний, и три умных справа . Плавная градация способностей ИИ по всей этой шкале от самого глупого слева до самого умного справа»

[AI] Seven levels and five temperaments supersede the 5 × 5 target. Preserve names on migration, use 4 as the default. Test 35 pairs, seven stops, keyboard, touch, room, CLI and saved preferences. Keep objectives and balance numbers unchanged while discussing [trials](../testcases/reports/2026-12-28_120_play.md).

[AI] 2026-12-28 15:31 +03:00 · The [15:28–15:30 instruction](../GOAL.md) supersedes the earlier prohibition on remembering appearances. No AI can read hidden site lifetimes, future coordinates, generation schedules or random streams. Record only publicly observed appearance times. Compare routes across up to three successive objectives. Use observed hostile movement and flags to predict contests. At high levels try a second ordinary flag to hold a producing site and send a stream toward a second goal. Lower levels shorten the horizon, ignore some signals, split less or never and take longer to react. Verify equal public views, forecast errors, split and regroup movement, matched 5×5 profiles, mirrored skill trials and replay. No balance changes to player rules pending discussion.

[OWNER] 2026-12-28 15:19 +03:00 · «Кнопку паузы меньше, и дальше в угол, к кнопке полного экрана»

[AI] Use 28px for Pause with a 4px gap to Fullscreen in both states. Check the actual tap areas, pause and resume.

[OWNER] 2026-12-28 15:16 +03:00 · «Кнопка "выйти из полноэкранного режима" - модно сделать её в два раза мельче и чуть более прозрачной, чтобы не так сильно отвлекала.» «И область делаем меньше»

[AI] Entry stays at 44px. In fullscreen the exit control and its hit area measure 22px, with an 11px glyph and 78% opacity. Verify a flag tap in the released area and the return to 44px.

[OWNER] 2026-12-28 15:02 +03:00 · «Смотри, чтобы выпадайки были "Умными" и не вылазили за пределы экрана, чтобы могли менять направление открытия, чтобы помещаться на экране»

[AI] [Picker bounds](../researches/12_picker_bounds.md). Check both ends of each menu, opening direction, touch selection and Escape in landscape and rotated layouts.

[OWNER] 2026-12-28 14:59 +03:00 · «Свайп "назад" и переход "назад" в браузере должен уметь закрывать диалог как и кнопка [<]»

[AI] [Navigation checks](../researches/11_dialog_navigation.md) cover the menu, nested dialogs and avoiding accidental match confirmation.

[OWNER] 2026-12-28 14:58 +03:00 · «Даже делаем по другому. Настройки бустов и времени - перемещаем вниз слева от кнопки начала партии. А карточка с названием и описанием режима - вверху диалога размещаем»

[AI] This supersedes the earlier bottom description proposal. The top card combines the existing mode icon, title and short win condition. Keep the roster warning visible when play is blocked.

[OWNER] 2026-12-28 14:57 +03:00 · «Добавить ИИ - не нужна эта кнопка, есть выбор в выпадайке "Игрок"»

[AI] All seats, including vacant seats, use one role selector. Exercise the same interaction in KUIPS, gamepad navigation and browser tests.

[OWNER] 2026-12-28 14:56 +03:00 · «Выпадайки команда модно сильно компактнее делать по ширине»

[AI] Narrow team pickers to a single digit and chevron. Keep touch height, keyboard, controller and RTL support.

[OWNER] 2026-12-28 14:55 +03:00 · «Не "Колония", а "Игрок". Опция не "Игрок", а "Человек"»

[AI] Use the player label for seat headings, accessible names and the score table. Human is a role alongside AI and Guest. Keep the colony terminology in the rules.

[OWNER] 2026-12-28 14:42 +03:00 · «На шкалах, имеющих фиксированные позиции, рисуем их отсечками, и края шкал нужно закруглить»

[OWNER] 2026-12-28 14:54 +03:00 · «Ну делай не полосочками а точечками». After build 52 · «Вот, красота, можно чуть-чуть уже по высоте».

[AI] [Slider reference](../researches/10_discrete_sliders.md). Round the tracks, including volume. Use seven dots for intelligence and five for temperament. Reduce visible height by 2px from build 52 while preserving the original tap area. Check all stops using pointer and keyboard in both directions. Keep the 0–100 volume track continuous.

[OWNER] 2026-12-28 14:41 +03:00 · «ИИ ее должен видеть время жизни точек роста»

[OWNER] 2026-12-28 14:45 +03:00 · «ИИ не видит время жизни точек» · «Не помнит и не знает динамики их появления»

[AI] Superseded at 15:28 for public spawn times only. Hide site lifetime and the generation schedule. Test the same choices with shuffled, fresh and expiring sites and observe the next decision after disappearance.

## 1.2.0 · Timed games

[OWNER] 2026-12-28 14:27–14:28 +03:00 · «Ии умные теперь должны "знать" о бустах, и учитывать их в своей стратегии, тактике и операции.» «Глупые ИИ знают тоже, но слабо и плохо это планируют и учитывают».

- [x] Give every level the same visible information. Compare the nine pickup types, deadline and route, opposing and own timers and the reaction to an effect change. Let better planners discount unproductive trips and avoid protected enemies.

[OWNER] 2026-12-28 14:23 +03:00 · «Переправерить все комбинации Характер-Интеллект ИИ, чтобы они работали согласованно и действительно меняли ощутимо поведение компьютерного ИИ.»

- [x] Run all 35 pairs against shared situations and a fixed set of ten seeded matches per pair. Compare decisions, attacks, sites, holding, actual losses and reaction times.

[OWNER] 2026-12-28 14:18 +03:00 · «В режимах на время делаем настройку длительности матча от 1 минуты до 10 минут с шагом минута, по умолчанию у всех 5 минут.»

- [x] Use a whole-minute selector in setup. Remember per-mode choices on the host. Show the selected time in mode choice, rules and HUD. Keep elimination untimed.
- [x] Check 1, 5 and 10 minutes, every integer option, non-integer and out-of-range values, the last tick, rematch, local and network replay and the command interface.
- [x] Follow the KUIPS settings and help layouts. Use one right-side scrollbar outside the content of all three lists. Verify drag, wheel, rotation, RTL, focus and dynamic music rows.

[OWNER] 2026-12-28 14:18 +03:00 · «Сделать скрол бары однотипными, как в списке бустов.» The owner screenshots show overlap on the tutorial and music screens.
> 28 December 2026 00:32 +03:00 · Codex

[OWNER] A skirmish setup like a party strategy game. Up to four colonies on the map. Each AI has independent intelligence, colour and team. Preserve the existing personality and rule controls.

- [x] KUIPS. Show four seats including the player. Add or remove bots. Use separate colours and teams, five skill and personality values, a saved roster and a clear disabled start if there is no opposing team.
- [x] Simulation. Handle 2–4 owner IDs separately from alliances. Each bot acts independently, targets only enemies, receives its own kill count and moves its own flags. No damage between allies. Finish on last alliance or score at timeout. Clarify the elimination case in interview 002.
- [x] Display the selected colours, teams, living counts, timed points and results in both languages. Support gamepad, mouse and rotated touch. Extend API, CLI and MCP.
- [x] Test free-for-all, uneven teams, 2v2, elimination, score ties, invalid configuration and retry. Observe four-colony frame times, public page and private build.

[OWNER] 00:33. All-AI games are an ordinary lineup with no human seat. No separate spectator mode. [Decision 002](../interviews/interview_002_team.md) keeps the match running after the human goes out. Let the human watch the result or leave through pause. A surviving ally can win for the team. [AI] Use combined team scores for timed play and keep per-colony totals.

[OWNER] 00:38–00:39. Multiple human seats, choose only detected keyboards with mouse, touch and numbered gamepads. One player per input source. Guest seats use an invitation link. Verify a separate guest browser and keep the private upload room separate.

[OWNER] 00:43. [Decision 003](../interviews/interview_003_invite.md). Public Sites room service. Only temporary room state and flag inputs. No upload or device access.

[OWNER] 01:03–01:05. Address long birth droughts, show cumulative kills, announce menu music and remove the browser tap highlight. [AI] Bound the wait to two seconds per occupied site and colony, subject to the capacity limit. Check entry, interruption, contact, independent sites, scoring and native focus.

[OWNER] 01:11. Centre the HUD and keep the player anchored at top left at every width, including expanded. Overlap is permitted. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 13544, 13557, 13611 -->

[OWNER] 01:15. Select the win condition before setting up colonies. Include the original kill, colony size and survival ideas. See interview 004. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 13787, 13797 -->

[AI] Trial criteria for the additional modes: two minutes each. Hunt counts mutual enemy kills and breaks ties by surviving population. Bloom counts living viruses at finish. Survival starts with 12 and counts the best continuous 1–20 interval among allied colonies. Interview 004 is pending.

[OWNER] 28 December 2026. Set the birth-and-kill scoring round to five minutes. <!-- attribution-ok: RemoteLLM request for five minutes after f05a815 -->

- [x] Check the title, rules and countdown at 5:00 in both languages.
- [x] Keep a contested round open at 90 seconds and score it at 300 seconds. Preserve early finishes and the other four modes. [Verification](../testcases/reports/2026-12-28_timed.md)

[OWNER] 01:29. Remove field tips and wait for confirmation on a modal before each game, including rematches. [AI] Each connected device confirms once before the synchronized clock starts. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 14750 -->

[OWNER] 28 December 2026 01:30:55 +03:00. Timed autonomous finish until 01:45:55 +03:00, then soft closure. Complete the confirmation flow and deployment, verify published play, then hand over the project. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 14884 -->
