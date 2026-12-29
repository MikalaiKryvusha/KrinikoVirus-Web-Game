# Krinik-O-Virus — Current status

[AI] 2026-12-29 16:44 +03:00. Опубликована [Krinik-O-Virus 2.2.0 (217)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.2.0). [Играть](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Что изменилось](releases/2.2.0.md#russian) · [Проверка публикации](testcases/reports/2026-12-29_220_public.md) · [Полное независимое ревью](reports/KAIF_AUDIT/2026-12-29_game_SUMMARY.md).

Тег v2.2.0 указывает на 42173ca, Pages на 9292d4b. Состав web/ совпадает. Служба комнат Sites обновлена до версии 9, поддерживает supportsTargets, supportsHunt и supportsObjectives. Доступ, база D1 и миграция сохранены. Обе загрузки сверены после публикации. Проверено 209 случаев Node и пользовательские сценарии. [Итоги](plans/17_results.md) · [Частота кадров](plans/18_render_rate.md) · [Охота и цели](plans/19_hunt_dna.md) · [Названия режимов](researches/18_deathmatch.md).

Для GitHub использовать gh. При обновлении комнат сначала сравнить rooms/worker.mjs с опубликованным источником. Локальная копия службы в .work/rooms-site. В Windows для site-workflow.mjs работает tty с явным C:/Windows/System32/cmd.exe. Сохранять существующий маршрут Tailscale для dist/instagram/, в том числе 2.2.0/. Библиотека музыки использует dist/room.html, автономная игра — dist/Krinik-O-Virus.html.

## Where to continue

Открыты проверка на реальных устройствах и авторская вычитка. Дальнейшие изменения игры относятся к следующей версии.

[AI] 2026-12-29 19:55 +03:00. В main лежит работа для следующей версии, сборка 265. Она не опубликована, номер версии прежний.

- Общие рельса прокрутки и подсказка, цвета режимов, скруглённые шкалы, мягкий золотой свет. [План 20](plans/20_interface_light.md).
- Древки не совпадают с белым флагом ([64](bugs/64_DONE_white_pole.md)), «Охота» и голод Королевы ([65](bugs/65_DONE_hunt_strangle.md)), поле на весь экран посреди партии ([66](bugs/66_DONE_fullscreen_field.md)).
- Взрывы с полётом вирусов, гибель от БиоБомбы по расстоянию (75% в центре, 25% у края облака, радиус 180), Толчок на всё поле, расчёт взрывов у ИИ, эффекты носимых бустов. [План 21](plans/21_blast_effects.md) · [Проверка](testcases/reports/2026-12-29_bomb.md).

**Следующий релиз — 3.0.0** (слово владельца, 20:57). Сначала он утверждает все эффекты и звуки, потом начинается работа над сборкой: номер версии и ключи загрузки, заметки, README, галерея, листы KUIPS, независимое ревью.

**Ждёт выбора владельца.** Звуки на странице sounds/ личного адреса (порт из tailscale serve status, папка dist/instagram). Утверждены и звучат в игре: Толчок (пять, случайно), Берсерк 6, Аутофагия 5. Почкование 4 понравилось, стоит в игре после чистки от хрипа. БиоБомба 15 стоит предварительно. На выбор: БиоБомба 15–17, Иммунитет 12–15 (сфера и голоса, щиты закрыты навсегда), Кофеин 8–11 (быстрый взлёт оборотов), Стимулятор 9–11, Биофобия 12–16 (мелодии на двух последних звуках номера 10). Выбранный номер добавить в pickupSounds (web/sounds.js) и выполнить node design/sounds/build.mjs --game, одобренные файлы он не трогает. Вкус по звукам записан в плане 21 и в памяти проекта (owner-sound-taste).

**Рой на GPU.** Готов на компьютере, вид прежний, кадр в 10–20 раз дешевле. [План 22](plans/22_gpu_swarm.md) · [Проверка](testcases/reports/2026-12-29_swarm.md). Ждёт взгляда на планшете.

Свежую игру для владельца выкладывать командой node tools/preview.mjs (отдельные файлы, меню за секунды). Файл dist/Krinik-O-Virus.html весит 52 МБ и по медленной связи висит на экране загрузки. Перед параллельным запуском тестов выполнить npm run build. После правок ИИ моменты для видео меняются, сначала запустить design/blasts/find.mjs. online-browser.mjs запускать отдельно, под нагрузкой ему не хватает времени.

⚠️ Долг первого /end-chat-soft после срочного закрытия 19:18: судья, README витрины, листы KUIPS и подрезка STATUS. KNOWLEDGE: стоимость рисования и shader-правила в PROJECT_ARCHITECTURE_INTERNAL_MAP.md, EXP-0034 и EXP-0035.

Ждут владельца: частые пары «потеряла флаг» и «подняла флаг» в событиях и вопрос о победе в «Охоте» через гибель последних своих вирусов. Перед выпуском: версия и ключи загрузки, заметки, галерея, листы KUIPS, частота кадров взрыва на планшете.

The revised 60 fps trailer scenario and 29.15 s RU/EN proofs are at 2.1.0/next/ on the same route. Keep the approved labels from web/text.js. Follow HOUSE_RULES.md for promotional text review. The previous pair remains available. No full reshoot requested yet.

For future promo footage, start with [scenario 16](plans/16_trailer_realtime.md). The owner reviewed the first pair on 2026-12-29 13:19 +03:00. Use native 60 fps and real time. Original deliverables stay in place.

1. The owner picked six fields. The battle now uses the approved pictures, including the 1.6.1 pattern, without evaluating the old shader. [Issue #37](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/37) remains open pending tablet confirmation.
2. Not verified: physical phones and tablets, iOS volume, a room between two people, the time of a turn on his phone.
3. Author proofreading of [2.2.0](homeworks/10_release_220_copy.md), [2.1.0](homeworks/09_release_210_copy.md), [2.0.0](homeworks/07_release_200_copy.md) and [1.6.1](homeworks/06_release_161_copy.md) stays open.
4. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat). The recipe is in the project memory of Claude, open-remotellm-chat.
5. Tune the computer players only in web/skills.js and measure with tools/ai-ladder.mjs, see [tools](tools/README.md). The branch work-2.0.0 was a backup and equals the tag up to the closing notes.
6. npm run build refuses README, GOAL.md or the flow map written more than an hour after the last load of the writing portrait. Load and read it first, then edit.

KNOWLEDGE: See the internal map for DNA, targets, zone income and grudge attribution. EXP-0027 covers video speed. EXP-0028 through EXP-0030 cover results, touch navigation and long values. Starting in 2.2.0, MatchHistory records the current match in memory, including the first peak of each colony. A room rewind resets the history. See the [map](PROJECT_ARCHITECTURE_INTERNAL_MAP.md).
