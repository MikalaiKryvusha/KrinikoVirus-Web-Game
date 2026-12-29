# Krinik-O-Virus — Current status

[AI] 2026-12-29 16:44 +03:00. Опубликована [Krinik-O-Virus 2.2.0 (217)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.2.0). [Играть](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Что изменилось](releases/2.2.0.md#russian) · [Проверка публикации](testcases/reports/2026-12-29_220_public.md) · [Полное независимое ревью](reports/KAIF_AUDIT/2026-12-29_game_SUMMARY.md).

Тег v2.2.0 указывает на 42173ca, Pages на 9292d4b. Состав web/ совпадает. Служба комнат Sites обновлена до версии 9, поддерживает supportsTargets, supportsHunt и supportsObjectives. Доступ, база D1 и миграция сохранены. Обе загрузки сверены после публикации. Проверено 209 случаев Node и пользовательские сценарии. [Итоги](plans/17_results.md) · [Частота кадров](plans/18_render_rate.md) · [Охота и цели](plans/19_hunt_dna.md) · [Названия режимов](researches/18_deathmatch.md).

Для GitHub использовать gh. При обновлении комнат сначала сравнить rooms/worker.mjs с опубликованным источником. Локальная копия службы в .work/rooms-site. В Windows для site-workflow.mjs работает tty с явным C:/Windows/System32/cmd.exe. Сохранять существующий маршрут Tailscale для dist/instagram/, в том числе 2.2.0/. Библиотека музыки использует dist/room.html, автономная игра — dist/Krinik-O-Virus.html.

## Where to continue

Открыты проверка на реальных устройствах и авторская вычитка. Дальнейшие изменения игры относятся к следующей версии.

[AI] 2026-12-29 21:52 +03:00. В main лежит работа для следующей версии, сборка 270. На GitHub не отправлена, номер версии прежний.

**Следующий релиз — 3.0.0** (слово владельца, 20:57). Сначала он утверждает все эффекты и звуки, потом начинается работа над сборкой.

- Рельса прокрутки, цвета режимов, мягкий золотой свет, [план 20](plans/20_interface_light.md). Исправления [64](bugs/64_DONE_white_pole.md), [65](bugs/65_DONE_hunt_strangle.md), [66](bugs/66_DONE_fullscreen_field.md).
- Взрывы: БиоБомба убивает в радиусе 180 (75% в центре, 25% у края) и сильно трясёт экран, Толчок достаёт на 792. ИИ считает их по уровню мастерства. Виды всех носимых бустов утверждены. [План 21](plans/21_blast_effects.md) · [Проверка](testcases/reports/2026-12-29_bomb.md).
- Рой рисуется одной командой WebGL 2, кадр дешевле в 9–18 раз. [План 22](plans/22_gpu_swarm.md) · [Проверка](testcases/reports/2026-12-29_swarm.md).
- Звуки бустов. Утверждены и в игре: БиоБомба 11, Толчок 1–5 случайно, Берсерк 6, Кофеин 13, Аутофагия 5, Стимулятор 9, Почкование 4. Предварительно Иммунитет 19.

**Эстафета, 21:52 +03:00.** Чат закрыт по слову владельца: «Закрывай твой чат, дай на прощание послушать звуки, и в новом чате продолжим». <!-- attribution-ok: current chat, 2026-12-29 21:52 +03:00 -->

1. Спросить владельца о звуках, которых ещё ждём: Иммунитет 19 или 20 (12 прежний), Биофобия 10, 12, 17–20, не хрипит ли Почкование 4. Страница sounds/ личного адреса, порт в tailscale serve status.
2. Утвердил номер: вписать его в pickupSounds (web/sounds.js), в design/sounds/sounds.js удалить остальные варианты этого буста, выполнить node design/sounds/build.mjs --game, затем node design/sounds/build.mjs, node tests/sounds-browser.mjs и node tools/preview.mjs. Одобренные файлы в web/sounds/ сборка не трогает. Менять только то, что владелец назвал.
3. Спросить, как идёт большой рой на планшете (Headwolf Titan 1, Mali-G615). Вид на GPU сверен только на компьютере.
4. Прочитать .work/review-2026-12-29.md, находки независимого ревью изменений fbafb6b..5424638. Каждую проверить, подтверждённые исправить. Файла нет — провести ревью заново.
5. Когда все эффекты утверждены, собирать 3.0.0: номер версии и ключи загрузки, заметки, README, галерея, листы KUIPS, новая съёмка взрывов с сильной тряской (design/blasts/find.mjs, record.mjs), релиз и отправка на GitHub только по слову владельца.

Ждут ответа владельца: в «Захвате флага» скрывать ли пары «потеряла флаг» и «подняла флаг», если флаг остался у той же команды (предложено скрыть), и оставлять ли в «Охоте» победу лидеру, который просто потерял последних вирусов.

Свежую игру для владельца выкладывать командой node tools/preview.mjs. Файл dist/Krinik-O-Virus.html весит 52 МБ и по медленной связи висит на экране загрузки. Перед параллельным запуском тестов выполнить npm run build, online-browser.mjs запускать отдельно. После правок ИИ моменты для видео меняются. Реестр хука test-after-code показывает старые файлы web/, их запускают браузерные наборы.

Долг перед релизом: README витрины и листы KUIPS не обновлены под новые эффекты. KNOWLEDGE: рой и правила рисования в PROJECT_ARCHITECTURE_INTERNAL_MAP.md, одна команда на рой в HOUSE_RULES.md, уроки EXP-0036–EXP-0040, вкус по звукам в плане 21 и памяти owner-sound-taste.

The revised 60 fps trailer scenario and 29.15 s RU/EN proofs are at 2.1.0/next/ on the same route. Keep the approved labels from web/text.js. Follow HOUSE_RULES.md for promotional text review. The previous pair remains available. No full reshoot requested yet.

For future promo footage, start with [scenario 16](plans/16_trailer_realtime.md). The owner reviewed the first pair on 2026-12-29 13:19 +03:00. Use native 60 fps and real time. Original deliverables stay in place.

1. The owner picked six fields. The battle now uses the approved pictures, including the 1.6.1 pattern, without evaluating the old shader. [Issue #37](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/37) remains open pending tablet confirmation.
2. Not verified: physical phones and tablets, iOS volume, a room between two people, the time of a turn on his phone.
3. Author proofreading of [2.2.0](homeworks/10_release_220_copy.md), [2.1.0](homeworks/09_release_210_copy.md), [2.0.0](homeworks/07_release_200_copy.md) and [1.6.1](homeworks/06_release_161_copy.md) stays open.
4. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat). The recipe is in the project memory of Claude, open-remotellm-chat.
5. Tune the computer players only in web/skills.js and measure with tools/ai-ladder.mjs, see [tools](tools/README.md). The branch work-2.0.0 was a backup and equals the tag up to the closing notes.
6. npm run build refuses README, GOAL.md or the flow map written more than an hour after the last load of the writing portrait. Load and read it first, then edit.

KNOWLEDGE: See the internal map for DNA, targets, zone income and grudge attribution. EXP-0027 covers video speed. EXP-0028 through EXP-0030 cover results, touch navigation and long values. Starting in 2.2.0, MatchHistory records the current match in memory, including the first peak of each colony. A room rewind resets the history. See the [map](PROJECT_ARCHITECTURE_INTERNAL_MAP.md).
