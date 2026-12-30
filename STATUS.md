# Krinik-O-Virus — Current status

[AI] 2026-12-29 16:44 +03:00. Опубликована [Krinik-O-Virus 2.2.0 (217)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.2.0). [Играть](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Что изменилось](releases/2.2.0.md#russian) · [Проверка публикации](testcases/reports/2026-12-29_220_public.md) · [Полное независимое ревью](reports/KAIF_AUDIT/2026-12-29_game_SUMMARY.md).

Тег v2.2.0 указывает на 42173ca, Pages на 9292d4b. Состав web/ совпадает. Служба комнат Sites обновлена до версии 9, поддерживает supportsTargets, supportsHunt и supportsObjectives. Доступ, база D1 и миграция сохранены. Обе загрузки сверены после публикации. Проверено 209 случаев Node и пользовательские сценарии. [Итоги](plans/17_results.md) · [Частота кадров](plans/18_render_rate.md) · [Охота и цели](plans/19_hunt_dna.md) · [Названия режимов](researches/18_deathmatch.md).

Для GitHub использовать gh. При обновлении комнат сначала сравнить rooms/worker.mjs с опубликованным источником. Локальная копия службы в .work/rooms-site. В Windows для site-workflow.mjs работает tty с явным C:/Windows/System32/cmd.exe. Сохранять существующий маршрут Tailscale для dist/instagram/, в том числе 2.2.0/. Библиотека музыки использует dist/room.html, автономная игра — dist/Krinik-O-Virus.html.

## Where to continue

Открыты проверка на реальных устройствах и авторская вычитка. Дальнейшие изменения игры относятся к следующей версии.

[AI] 2026-12-29 21:57 +03:00. В main лежит работа для 3.0.0, сборка 271. На GitHub не отправлена, номер версии прежний.

**Где стоим 2026-12-30 03:27 +03:00.** Сборка 303 в main, на GitHub не отправлена. Все просьбы Николая с отметками в [плане 25](plans/25_release_300.md), начинать с него. Порядок назвал он сам: доделать, проверить, ревью, полировка, ролики, выпуск. Промежуточные сборки ему не выкладывать.

**Автономная работа.** [OWNER] 2026-12-30 02:40 +03:00. «Работай автономно до успешного релиза 3.0.0 и снятия рекламных роликов» <!-- attribution-ok: current chat, 2026-12-30 02:40 +03:00 --> Выпуск разрешён этими словами, отдельного вопроса не нужно.

**Дальше по порядку.** Один судья за раз, правило в HOUSE_RULES.md. Копия для судей: `bash .work/strict/freeze.sh <раунд>`, общее задание .work/strict/COMMON.md, номер сборки и раунда в нём поправить.

1. Правила, ИИ и комнаты готовы. Раунд 3 нашёл расхождение «Охоты» между Chrome и Safari, раунд 4 на сборке 302 подтвердил исправления и нашёл одну очень редкую S3, она закрыта в сборке 303, [баг 69](bugs/69_hunt_room_split.md).
2. Раунд 5, отрисовка, сборка 303: отчёт .work/strict/render5/report.md. Потом экраны и тексты, задание .work/strict/ui3-brief.md. Последним короткий судья всей сборки-кандидата.
3. Полный прогон: npm test, .work/suites.sh 6 имена, online-browser.mjs --local отдельно. На сборке 302 всё зелёное, 235 тестов, 42 набора и четыре сценария комнат, на 303 прошли 237 тестов.
4. Чистовая съёмка роликов, сценарий утверждён, надписи написал Николай, [план 23](plans/23_trailer_300.md): `node design/trailer/moments.mjs 1 260`, `render.mjs --stills`, storyboard.mjs, `render.mjs`, `python design/trailer/verify.py`, page.mjs, check-page.mjs. Черновой прогон всего пути прошёл, съёмка около шести минут. Закрытая страница dist/instagram/3.0.0/, сценарий там же в scenario/.
5. Взрывы уже стоят в README, переснять всю галерею `node tools/gallery.mjs` после поиска моментов. Полная пересъёмка листов KUIPS, порядок в design/README.md, описания уже обновлены.
6. Номер 3.0.0 и ключи загрузки, npm run site, [заметки](releases/3.0.0.md), показ Николаю, выпуск через gh. Призывов разместить игру у себя нигде не писать. rooms/worker.mjs не менялся с 2.2.0, обновлять службу не нужно.

[AI] Тексты для Николая: идея и цель, что даёт победу, чем мешают соперники. Без механики, красивостей и воды.

**Сейчас выпускаем 3.0.0.** Все виды и звуки утверждены. Слово владельца, 29.12.2026, 21:56: «И поднимай новый чат оус 5.6 АВТО ОЧЕНЬ ВЫСОКИЕ УСИЛИЯ, для выпуска 3.0.0 версии игры». <!-- attribution-ok: current chat, 2026-12-29 21:56 +03:00 -->

Что нового после 2.2.0:

- Взрывы: БиоБомба убивает в радиусе 180 (75% в центре, 25% у края), сильно трясёт экран, Толчок достаёт на 792 и разбрасывает врагов. ИИ учитывает взрывы по уровню мастерства. [План 21](plans/21_blast_effects.md) · [Проверка](testcases/reports/2026-12-29_bomb.md).
- Виды всех носимых бустов и девять звуков подбора: БиоБомба 11, Толчок 1, 2, 4, 5 случайно, Берсерк 6, Кофеин 13, Аутофагия 5, Стимулятор 9, Почкование 4, Иммунитет 19, Биофобия 17.
- Рой рисуется одной командой WebGL 2, кадр дешевле в 9–18 раз. [План 22](plans/22_gpu_swarm.md) · [Проверка](testcases/reports/2026-12-29_swarm.md).
- Рельса прокрутки, цвета режимов, мягкий золотой свет, [план 20](plans/20_interface_light.md). Исправления [64](bugs/64_DONE_white_pole.md), [65](bugs/65_DONE_hunt_strangle.md), [66](bugs/66_DONE_fullscreen_field.md).

**Порядок выпуска**

1. Прочитать .work/review-2026-12-29.md, находки независимого ревью изменений fbafb6b..5424638. Каждую проверить, подтверждённые исправить. Файла нет или он пуст — провести ревью заново.
2. Попросить владельца проверить на планшете (Headwolf Titan 1, Mali-G615) плавность большого роя и звуки прямо в партии. Новая отрисовка сверена только на компьютере.
3. Навык release: номер 3.0.0 в package.json и ключах загрузки web/index.html, npm run build, npm run site, заметки, README на двух языках, галерея и анимации из настоящей игры, листы KUIPS, новая съёмка взрывов (design/blasts/find.mjs, затем record.mjs).
4. Служба комнат: сравнить rooms/worker.mjs с опубликованным источником, проверить комнату между двумя браузерами (online-browser.mjs --local, запускать отдельно). Игроки с 2.2.0 и 3.0.0 в одной комнате не сойдутся: правила бомбы другие.
5. Полный набор проверок, сборка релиза, показать владельцу, затем выпуск через gh: тег, GitHub Release, Pages. Проверка опубликованного.
6. Рекламные ролики RU и EN для 3.0.0 по обновлённому сценарию: 1080p, 7 Мбит/с, 60 кадров/с, с новыми эффектами, звуками и замечаниями к прошлому ролику. Слово владельца от 21:59 в [плане 23](plans/23_trailer_300.md). Снимать после ревью кода.

Строгое ревью включено до конца чата выпуска, слово владельца от 22:05. Особое внимание отрисовке, [план 22](plans/22_gpu_swarm.md#ревью-и-полировка-перед-300).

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
