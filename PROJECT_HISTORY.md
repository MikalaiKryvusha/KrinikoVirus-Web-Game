# Krinik-O-Virus — Project History (the chronicle)

### 2026-12-30 · Krinik-O-Virus 3.0.0

[OWNER] 02:40 +03:00. «Работай автономно до успешного релиза 3.0.0 и снятия рекламных роликов» <!-- attribution-ok: current chat, 2026-12-30 02:40 +03:00 -->

[AI] [3.0.0 (321)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v3.0.0) published at 05:55 Minsk. Blasts, carried boosts, nine sounds, the swarm in one command, an AI that notices blinking. Four chats, five judges on the last night, 22 findings, all fixed. Both trailers filmed at 60 frames a second.

#### Moved from STATUS.md at the release

[AI] 2026-12-29 16:44 +03:00. Опубликована [Krinik-O-Virus 2.2.0 (217)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.2.0). [Играть](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Что изменилось](releases/2.2.0.md#russian) · [Проверка публикации](testcases/reports/2026-12-29_220_public.md) · [Полное независимое ревью](reports/KAIF_AUDIT/2026-12-29_game_SUMMARY.md).

Тег v2.2.0 указывает на 42173ca, Pages на 9292d4b. Состав web/ совпадает. Служба комнат Sites обновлена до версии 9, поддерживает supportsTargets, supportsHunt и supportsObjectives. Доступ, база D1 и миграция сохранены. Обе загрузки сверены после публикации. Проверено 209 случаев Node и пользовательские сценарии. [Итоги](plans/17_results.md) · [Частота кадров](plans/18_render_rate.md) · [Охота и цели](plans/19_hunt_dna.md) · [Названия режимов](researches/18_deathmatch.md).

Для GitHub использовать gh. При обновлении комнат сначала сравнить rooms/worker.mjs с опубликованным источником. Локальная копия службы в .work/rooms-site. В Windows для site-workflow.mjs работает tty с явным C:/Windows/System32/cmd.exe. Сохранять существующий маршрут Tailscale для dist/instagram/, в том числе 2.2.0/. Библиотека музыки использует dist/room.html, автономная игра — dist/Krinik-O-Virus.html.

[AI] 2026-12-29 21:57 +03:00. В main лежит работа для 3.0.0, сборка 271. На GitHub не отправлена, номер версии прежний.

**Где стоим 2026-12-30 03:27 +03:00.** Сборка 303 в main, на GitHub не отправлена. Все просьбы Николая с отметками в [плане 25](plans/25_release_300.md), начинать с него. Порядок назвал он сам: доделать, проверить, ревью, полировка, ролики, выпуск. Промежуточные сборки ему не выкладывать.

**Автономная работа.** [OWNER] 2026-12-30 02:40 +03:00. «Работай автономно до успешного релиза 3.0.0 и снятия рекламных роликов» <!-- attribution-ok: current chat, 2026-12-30 02:40 +03:00 --> Выпуск разрешён этими словами, отдельного вопроса не нужно.

**Дальше по порядку.** Один судья за раз, правило в HOUSE_RULES.md. Копия для судей: `bash .work/strict/freeze.sh <раунд>`, общее задание .work/strict/COMMON.md, номер сборки и раунда в нём поправить.

1. Правила, ИИ и комнаты готовы. Раунд 3 нашёл расхождение «Охоты» между Chrome и Safari, раунд 4 на сборке 302 подтвердил исправления и нашёл одну очень редкую S3, она закрыта в сборке 303, [баг 69](bugs/69_DONE_hunt_room_split.md).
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

### 2026-12-29 · Krinik-O-Virus 2.2.0

[OWNER] 2026-12-29 16:40 +03:00. «Выпускаем релиз, обновляем сопроводительную документацию» <!-- attribution-ok: current chat -->

[AI] 2026-12-29 16:44 +03:00. [Выпуск 2.2.0 (217)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.2.0) · [проверка после публикации](testcases/reports/2026-12-29_220_public.md). Тег 42173ca, Pages 9292d4b, Sites 9. Сводка, графики и события партии, автоматическая частота отрисовки или ручные 30, 60 и 120 FPS, ДНК в «Охоте», выбор от 50 до 300 очков, название «Смертельный матч». Независимое чтение 42 файлов завершилось повторным чистым раундом. [Отчёт](reports/KAIF_AUDIT/2026-12-29_game_SUMMARY.md).

#### Previous release record

[AI] 2026-12-29 12:36 +03:00. [2.1.0 (195)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.1.0) is live. [Six backgrounds and flag changes](plans/01_foundation.md#battle-backgrounds-and-flags--2026-12-29), [two new battle tracks](plans/02_music.md#new-battle-recordings), [vertical videos](plans/15_promo_210.md). The [first ten Gemini prompts](plans/02_music.md#original-gemini-prompts) remain available.

## Public release · 2026-12-29 12:31 +03:00

[AI] Tag 43abb07 and Pages 4acb51b have identical web trees. Both downloaded packages, both README launch buttons, 28 image elements, ten recordings, the install window and a public Capture the Flag room passed. [Report](testcases/reports/2026-12-29_210.md) · [notes](releases/2.1.0.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

### 2026-12-29 · Krinik-O-Virus 2.1.0

[OWNER] 12:10 +03:00. «И продолжаем делать, тестировать и релизить игру 2.1.0» <!-- attribution-ok: current chat, 2026-12-29 12:10 +03:00 -->

[AI] [2.1.0 (195)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.1.0) published at 12:31 Minsk, Pages at 12:32. Six fields, opaque attraction flags, a white flag with a short visual lag that turns at the right edge, Colony Under Glass and Pathogen Protocol. New gameplay GIF, gallery and installation images. [Verification](testcases/reports/2026-12-29_210.md) · [two private 60-second trailers](plans/15_promo_210.md).

### 2026-12-29 · Krinik-O-Virus 2.0.0

[OWNER] 02:35 +03:00. «Работай автономно в этом чате до переполнения контекста, или до успешного релиза 2.0.0 с выполнением ритуала мягкого закрытия чата в любом из этих двух исходов. С релизом не гоню,делаем качественно с режимом строгого ревью.» <!-- attribution-ok: GOAL.md, 2026-12-29 02:35 +03:00 -->

[AI] GitHub published [2.0.0 (189)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.0.0) at 06:10 Minsk. Two chats, six review rounds, 66 findings. Zones taken in five seconds with a ring, the last team wins Capture the Flag, calm crowds, a results table with a crown, soft light, the install window. Every skill of the computer players grows smoothly over seven levels and every level plays its options ahead. The average rating rises from −204 to 171, a Grandmaster wins 56–90% against the one of 1.6.1. [Report](testcases/reports/2026-12-29_200.md) · [Plan 14](plans/14_epic12_phases.md) · [Bug 52](bugs/52_DONE_ai_doom.md).

[AI] Moved from STATUS.md at the close.

## Public release · 2026-12-28 22:44 +03:00

[AI] [1.6.1 (130)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.6.1) is live. Tag f4686a8 and Pages 10358ac have identical web trees. [Bug 44](bugs/44_DONE_menu_start.md) is closed. Three independent review rounds, two fixes and a clean final round. The downloaded HTML and ZIP matched their uploads and ran in Chromium. Both README play links and the public room passed. [Report](testcases/reports/2026-12-28_161.md) · [notes](releases/1.6.1.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

### 2026-12-28 · Krinik-O-Virus 1.6.1

[OWNER] 22:44 +03:00. «Выпускаем релиз 1.6.1» <!-- attribution-ok: current chat, 2026-12-28 22:44 +03:00 -->

[AI] GitHub published [1.6.1 (130)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.6.1) at 22:44:27 Minsk. Commit f4686a8 and Pages 10358ac share the same web tree. The menu waits for the first recording and the player waits for playback. [Release checks](testcases/reports/2026-12-28_161.md) · [Bug 44](bugs/44_DONE_menu_start.md). The [new chat rule](HOUSE_RULES.md#opening-a-new-project-chat) was recorded in fdf1063.

## First task in the new chat · 2026-12-28 22:18 +03:00

[OWNER] «Открывай новый чат! Чини там это и выпускай 1.6.1 с фиксом!» [Exact startup instructions](GOAL.md). <!-- attribution-ok: current chat, 2026-12-28 22:17 +03:00 -->

[AI] The new chat owns [bug 44](bugs/44_DONE_menu_start.md) and the authorized 1.6.1 release. No 1.6.1 game code has been written. The current public menu starts before the first track arrives. Fix the two coupled conditions before the next release.

1. Keep the loader up until Glass Slide Skirmish is fully downloaded and verified. Give the first file high priority. Only after the menu is available start the other seven in sequence. Preserve the three-minute idle timeout, automatic retries, range continuation, disabled battle music and the inline and private editions.
2. Show the compact player only when playback starts. Keep it hidden while waiting, muted or denied autoplay. First user interaction should unlock playback. A resumed stream must not renew an old notification. Test delays, fullscreen and swipes. Update superseded expectations in tests/home-player-browser.mjs, tests/music-queue-browser.mjs, tests/music-swipe-browser.mjs and tests/scenes-browser.mjs.
3. Use strict independent review before final packaging. Run npm run build, npm test and npm run browser plus affected paths. Publish v1.6.1 with gh, Pages and both downloads. Follow EXP-0014. Recheck the live site and both fresh downloads. No room deployment is needed for a client-only change. The release checks for 1.6.0 are in the report below.

[AI] 2026-12-28 22:14 +03:00. [1.6.0 (126)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.6.0) is live. Tag 3ea19ad and Pages 418ec4e share the same web tree. Both fresh downloads passed digest checks. [Review and tests](testcases/reports/2026-12-28_160.md) · [history](PROJECT_HISTORY.md) · [notes](releases/1.6.0.md) · [KUIPS](design/flow-map.html) · [copy review](homeworks/05_release_160_copy.md).

The existing public Sites room service now runs version 8 with supportsHunt and supportsObjectives, legacy support and ordered retries. The DB binding, migration and access are unchanged. Version 6 was never deployed. Use gh for GitHub operations.

### 2026-12-28 · Profile and 1.6.0

[AI] 22:02 +03:00. Added three-minute inactivity timeouts and automatic retries for the packaged soundtrack. Partial downloads resume within the current page. The mode list starts neutral. Both sizes of the music player dismiss on a left swipe.

[OWNER] 21:44 +03:00. «Чини, суди, выпускаем релиз, и мягко закрывай чат по ритуалу. На сегодня будет все, конец работ.» <!-- attribution-ok: current chat, 2026-12-28 21:44 +03:00 -->

[OWNER] 2026-12-28 21:20 +03:00. «Чини эти баги по музыке и выпускай 1.5.1 версию» <!-- attribution-ok: current chat, 2026-12-28 21:20 +03:00 -->

[OWNER] 2026-12-28 21:33 +03:00. «Делаем версию 1.6.0, все же много фичей собиралось, и выпускаем 1.6.0» <!-- attribution-ok: current chat, 2026-12-28 21:33 +03:00 -->

[AI] 1.6.0 superseded 1.5.1 before publication. [New music, retry, swipe and mode-selection decisions](GOAL.md). [Report](testcases/reports/2026-12-28_160.md).

[OWNER] 21:22 +03:00. «И добавь проект Krinik-O-Virus в мой личный README в список проектов, которыми горжусь, ниже сразу за сборкой Krinik Oblivion Mod Pack» <!-- attribution-ok: current chat, 2026-12-28 21:22 +03:00 -->

[AI] 21:26 +03:00. Verified [the two profile entries](https://github.com/MikalaiKryvusha/MikalaiKryvusha/commit/010fd7aa193a40a569a4052bfa80f2288fe9bd3f) between Krinik Oblivion Mod Pack and KCCP. Both play links opened the corresponding language. GitHub accepted the direct profile push with a pull-request rule warning. Use the pull-request workflow for future profile changes.

### 2026-12-28 · 1.5.0

[AI] 2026-12-28 21:04 +03:00. [1.5.0 (113)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.5.0) is live. The [game](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/) and both downloads passed [public verification](testcases/reports/2026-12-28_150_public.md). [Release history](PROJECT_HISTORY.md) · [notes](releases/1.5.0.md) · [KUIPS](design/flow-map.html) · [copy review](homeworks/04_release_150_copy.md). Follow [the latest decisions](GOAL.md) on live flag attraction, compact player motion, music help and menu animation.

[OWNER] 2026-12-28 20:48 +03:00. «Новую версию соберём и зарелизим после ревью и фиксов по находкам ревью» <!-- attribution-ok: current chat, 2026-12-28 20:48 +03:00 -->

[OWNER] 2026-12-28 20:19 +03:00. «Рестируй, запускай строгое ревью». «И если все окей будет по результатам тестов и ревью - выпускаем релиз» <!-- attribution-ok: current chat, 2026-12-28 20:19 +03:00 -->

[AI] Seven rounds completed. The final reviewer found no confirmed defects. The tag and both downloads point to the reviewed build. Strict independent review applies to subsequent code changes in this chat.

[AI] 2026-12-28 21:04 +03:00. Published [Krinik-O-Virus 1.5](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.5.0) after seven independent review rounds. The preliminary tag advanced from 26d30ac to d7357ac before the release. Build 113 includes the compact horizontal record, circular hint highlight, animated menu background and fixes for room retries, long histories and old invitations. The room service runs version 8. [Public verification](testcases/reports/2026-12-28_150_public.md) covers the Pages tree, both assets, saved preferences, three network modes and the bilingual README.

[AI] 2026-12-28 20:17 +03:00. [Build 105](testcases/reports/2026-12-28_150_public.md) includes the smaller Queen with fine golden rays, seven illustrated lessons, live flag attraction during drags, centred results, a timed player overlay, an anchored music hint, English track titles, equal menu buttons and a compact language selector. The [19:39–20:14 corrections](GOAL.md) supersede the earlier descriptions. Saved version 7 of the room service was deployed before the game.

[OWNER] 19:14 +03:00. «Релизим 1.5.0». «Обновляем сопроводительную документацию». <!-- attribution-ok: current chat, 2026-12-28 19:14 +03:00 -->

[AI] [Release notes](releases/1.5.0.md). The release title is Krinik-O-Virus 1.5. No codename was requested. Seven playable modes include Domination, Capture the Flag and Queen Hunt. The owner clarified at 19:21 that Hunt belongs in the game and at 19:29 that the in-game guide must include new modes. The 19:35 direction keeps the Queen large with a light shimmering gold aura.

### 2026-12-28 · Repository topics and local objective modes

[AI] At 18:24 +03:00, applied the [eight proposed Topics](testcases/reports/2026-12-28_readme.md) using gh repo edit. Verified the full set via gh api and gh repo view. The [new local build](testcases/reports/2026-12-28_objectives.md) has not replaced the public 1.4.0 release.

### 2026-12-28 19:44 +03:00 · Pre-1.5.0 handover archive

[AI] 2026-12-28 18:04 +03:00. [Play 1.4.0 (78)](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Release and downloads](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.4.0) · [Verification](testcases/reports/2026-12-28_140.md) · [Copy review](homeworks/03_release_140_copy.md).

Public tag 9c6c9e2, Pages 38633db, room service unchanged. The music widget stays on the results screen. The corner controls are 28 pixels across in both fullscreen states. [Gamepad rating removal](bugs/28_DONE_results_rating.md) was fixed before publication.

[AI] [Balance discussion, full matrix and post-release play](testcases/reports/2026-12-28_130_balance.md). First discuss two-team Hunt, early growth and Immunity under pursuit. No rules changed. The warning pilot used only the visible cue. The new user-interface checks are `node tests/results-browser.mjs`, `node tests/music-browser.mjs` and `npm run browser`. The two-client smoke is `node tests/online-browser.mjs --local --boosts`.

## 1.3.0

[AI] 2026-12-28 17:34 +03:00. [Play 1.3.0 (74)](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Release and downloads](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.3.0) · [Verification](testcases/reports/2026-12-28_130.md) · [Owner copy review](homeworks/02_release_130_copy.md).

The tag points to fe0b06f. GitHub Pages serves the exact web/ tree at 3d1dea3. The existing room service is unchanged. Flags and growth sites show above dense swarms. During the final five seconds each growth site pulses or gets a white outline with reduced motion. The renderer alone uses the lifetime for this purpose. AI and command observations still hide it. All game rules match 1.2.0. Continue the balance study after publication and leave decisions to the owner.

## Previous release

[AI] 2026-12-28 16:55 +03:00. [Play 1.2.0 (71)](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Release](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.2.0) · [Production verification](testcases/reports/2026-12-28_120_public.md) · [Local trials](testcases/reports/2026-12-28_120.md) · [AI matrix and play log](testcases/reports/2026-12-28_120_play.md) · [Balance](testcases/reports/2026-12-28_120_duels.md) · [KUIPS](design/flow-map.html).

[AI] The [epic](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/1) and [milestone](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/milestone/1) are closed. All 16 issues have results. Game source bca6ba3, tag v1.2.0 at d789183, Pages 62f0943, public room service version 5, verification a598d11. [History](PROJECT_HISTORY.md) contains the delivery instructions. No active bug files or pending deployment.

## Public game at build 78

- [Build and controls](tools/README.md) · [Goal](GOAL.md) · [File map](PROJECT_STRUCTURE_EXTERNAL_MAP.md) · [Rules](HOUSE_RULES.md).
- Timed modes allow 1–10 minutes, default 5. The host chooses. Room state, replay, CLI, MCP and JS share the limit. Last standing has no deadline.
- Brownian motion and flag attraction. Nearby enemies do not pull viruses toward them. Actual contact still costs each unprotected side one virus. A continuous Berserk activation gives each virus one 20% roll. Biophobia is the explicit repulsion effect.
- Seven AI levels, five temperaments. Strong bots can anticipate movements, remember observed appearances, plan three destinations ahead and split a colony with two flags. No access to hidden site lifetimes or future spawns. See [the updated control requirements](plans/04_roster.md).
- Eight selected recordings. Separate menu and results themes, six battle tracks. Never include the private library. The public website consists of web/ alone. Service code is in rooms/worker.mjs.

## Prior balance baseline at build 71

[OWNER] 2026-12-28 15:24 +03:00 · «Погоняй плейтесты, поищи имбаланс». «Обсудим».

1. Start with `git status --short --branch` and the [balance findings](testcases/reports/2026-12-28_120_duels.md). Discuss which question to tackle first. In a two-team Hunt without boosts, kills tie and survivor count decides the result. Inspect the first-growth advantage and Immunity in concentrated clashes separately. Preserve the current rules until the owner decides.
2. To reproduce, run `node tests/duels-120.mjs kills 24` and `node tests/duels-120.mjs pickup 12`. For the complete AI matrix use `node tests/ai-study.mjs 10`. Keep [Survival](interviews/interview_004_survival.md) and [boost scope](interviews/interview_006_boosts.md) provisional. [Copy proofreading](homeworks/01_release_120_copy.md) remains open.
3. For a new game build run `npm run build`, `npm test`, `npm run browser`, then `node tests/online-browser.mjs --local --boosts`. The KAIF hook counts files named on the command line and may still list imported modules. Use the linked run reports. Keep physical devices, cross-engine sync and real remote latency distinct from local emulation.

### 2026-12-28 · 1.4.0

[OWNER] 17:52 +03:00. «1.4.0 с локальными правками релизим». <!-- attribution-ok: current chat, 2026-12-28 17:52 +03:00 -->

[AI] [Release notes](releases/1.4.0.md). The neutral release title is Krinik-O-Virus 1.4. No codename was requested. Build 77 includes the results player and matching corner controls from 42397ef. [Build 78](testcases/reports/2026-12-28_140.md) restores gamepad focus after clearing the results track rating. The [balance study](testcases/reports/2026-12-28_130_balance.md) added tests and observations only.

### 2026-12-28 · 1.3.0

[OWNER] 17:23 +03:00. «Те изменения, что я прошу - делаем и релизим 1.3.0». «Баланс будешь дальше тестировать после релиза 1.3.0». <!-- attribution-ok: current chat, 2026-12-28 17:23 +03:00 -->

[AI] [Owner decisions](GOAL.md) cover marker visibility and the expiry warning. The release uses the factual title Krinik-O-Virus 1.3. No codename was requested. [Release notes](releases/1.3.0.md) · [Local checks](testcases/reports/2026-12-28_130.md).

### 2026-12-28 16:55 +03:00 · Release handover

[AI] The [milestone](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/milestone/1) closed after all 15 feature issues and the parent epic received results. GitHub confirmed 16 closed and zero open. The public verification commit is a598d11. The source branch and the deployed game agree on build 71.

[OWNER] 2026-12-28 16:21 +03:00 · «Комит, пуш». «Все делаем по релизу 1.2.0 на публику». 16:40 · «Да, делаем релиз». [AI] [Release notes](releases/1.2.0.md). Tag v1.2.0 is d789183, Pages is 62f0943 and room service version 5 is live. Both public downloads launched successfully.

[AI] 2026-12-28 16:32 +03:00. [README review and Topics proposal](testcases/reports/2026-12-28_readme.md). The approved task levels and Game Design Integrity live in AGENT_GUIDE.md. The entry recitation happens once per session. After the permission change, an exclusive write probe at .git/index.lock and git add --dry-run succeeded. The probe removed its own lock on close and the index remained byte-identical. Both remote branches were reachable.

[OWNER] 2026-12-28 16:13 +03:00 · «И запускай строгое ревью в этом чате». Apply /strict-code-review throughout the current thread. A fresh reviewer checks each completed change and the exact code diff before a commit. Repeat after confirmed fixes until a clean round. This order applies to this chat only.

[OWNER] 2026-12-28 14:31 +03:00 · «по фичам заводи issues в гитхаб на версию 1.2.0, и в новом чате реализуем и тестируем это всё, и "полируем" плейтестами твоими для версии 1.2.0». The prior review order covered this thread. The transfer to the new Full Auto chat was explicitly requested.

### 2026-12-28 16:46 +03:00 · Public release 1.2.0 (71)

[OWNER] 16:21 and 16:40 +03:00 · «Все делаем по релизу 1.2.0 на публику». «Да, делаем релиз».

[AI] Public service version 5, Pages 62f0943, [v1.2.0](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.2.0) at d789183. [Production tests and downloads](testcases/reports/2026-12-28_120_public.md). Two story posters, [Russian](design/social/krinik-o-virus-ru.jpg) and [English](design/social/krinik-o-virus-en.jpg), accompany the release. The owner requested a private download page, matching Instagram captions and 30-second videos with the supplied title theme. Access stays separate from the public game.

### 2026-12-28 16:12 +03:00 · Documentation and workflow

[AI] [Bilingual README review](testcases/reports/2026-12-28_readme.md). Updated both introductions, tags, feature grids, localized game galleries, gameplay recording and launch checks. Consolidated the entry instructions and applied the owner's approved cadence and proportional verification. Game build unchanged at 1.2.0 (71).

### 2026-12-28 15:50 +03:00 · Seven intelligence levels and contact-only movement

[AI] Local build 71. The owner removed automatic enemy attraction and clarified the limits on AI knowledge. Levels 1–7 differ in reaction intervals, planning depth, memory of observed appearances and ability to split via flags. The team chooser, mode card, seven-stop slider, smaller corner buttons and browser Back handling passed local checks. See [the full 35-setting study](testcases/reports/2026-12-28_120_play.md) and [the balance discussion](testcases/reports/2026-12-28_120_duels.md). Public 1.1.0 remains online.

### 2026-12-28 15:19 +03:00 · Local 1.2.0

[AI] Eight recordings, scene fades, four adjustable timers, boost balance and art, AI planning, simplified setup, adaptive pickers, Back gestures and a smaller fullscreen exit. [Verification](testcases/reports/2026-12-28_120.md) and [20 games and AI matrix](testcases/reports/2026-12-28_120_play.md). No public deployment or tag.

### 2026-12-28 14:36 +03:00 · Planning handoff

The public baseline is 1.1.0 (42). The owner moved 1.2.0 development, testing and playtests to a new RemoteLLM chat. [Epic 07](plans/07_EPIC_120.md) and [GitHub milestone 1.2.0](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/milestone/1) track the work. The unfinished prototype remains in the same working tree.

[OWNER] 2026-12-28 13:19 +03:00. «Запускай режис строгого ревью в этом чате,  как кода игры, так и механик, дизайна, локализации, понятности и красивости текстов, инфраструктуры, оформления сопроводительного README в гитхаб - всего». This thread only.

[OWNER] 2026-12-28 12:39 +03:00. «Включай режим строгого ревью. Суди код на качество и завершённость задуманного и доделывай игру до 1.1.0». Strict review applies to this chat. [Acceptance checklist](plans/05_boosts.md#110).

> The APPEND-ONLY chronicle of how this project lived and grew: closed sessions, shipped phases,
> releases, big decisions in the order they happened. This is where `STATUS.md` sheds its past —
> STATUS stays a short live summary of NOW; everything finished moves HERE (the "bonsai trim" step
> of `/end-chat-soft`).
>
> **Not required reading.** This file is NOT part of `/resume`'s canon set and not in the
> before-every-task minimum — open it only when you actually need the archaeology: how a decision
> came to be, what an old phase contained, when something shipped.
>
> **Chronicle rules (ADR discipline):**
> - **Append-only, newest on top.** A recorded entry is never edited to say something else —
>   history that can be rewritten is not history. Corrections come as NEW entries that reference
>   and supersede the old one.
> - An entry moves here VERBATIM from `STATUS.md` when its work closes — move, don't rewrite;
>   the entry already carries its dates, counters and file pointers.
> - Entries mention versions and dates freely — a chronicle legitimately speaks of old versions,
>   and the update machinery's stale-claims scan knows to leave this file alone.
> - When the file grows unwieldy, split by era: keep the newest era here, move older ones to
>   `PROJECT_HISTORY_<era>.md` files, and leave a one-line index at the top of this file
>   (the pattern large changelogs use).
>
> Living document — never DONE-tagged.

---

## Entries (newest first)

### 2026-12-28 · Earlier project status before the timed closure

28 December 2026. Playable browser prototype in the public repository. See the checklist in [plan 01](plans/01_foundation.md). See [brief](GOAL.md), [roadmap](MASTER_PLAN.md) and [working agreements](HOUSE_RULES.md).

#### Where to continue

Start here in Krinik-O-Virus, independently of KUMM. [Decision 001](interviews/interview_001_flags.md) requires all flags to exert gravitational pull. Review the first KUIPS proposal with Nikolai. The latest owner adjustments supersede earlier drafts. See GOAL.md. Review the probability of migration to a second flag and the advantage of spawning near the first site. The playable prototype is published on GitHub Pages. Balance and network play are in development. See [music](plans/02_music.md) and [the verification report](reports/03_music.md). The public and offline editions include the three songs. The separate private music room manages incoming files. See [public play](plans/03_public_play.md).

#### Verification

See [the first play report](reports/01_foundation.md). To play from an agent use [API, CLI and MCP](tools/README.md). The initial clone passed 15 tests. The 23:29 changes pass 17 tests, the portable build, browser checks and KUIPS. See the [tempo and input report](reports/02_controls_and_pace.md). The working implementation is in web/. The CLI and MCP advance independent matches on demand.

#### Public launch and field balance

[Plan 03](plans/03_public_play.md) and [report 04](reports/04_public_play.md). The public game and offline build include the owner-supplied soundtrack. The newest field balance uses velocity-independent weights, 40–75 second sites and stochastic arrivals. The record leaves with the card. Redeploy the web/ subtree after public game changes.

#### Match roster

See [plan 04](plans/04_roster.md). The web client, CLI and MCP share colony and team rules. The guest room uses the public service. The private music library remains independent.

#### Five modes

Play opens a separate mode choice, then the roster. See [measurements](reports/05_roster.md). Survival uses a provisional best stretch rule, pending interview 004. Run node tests/roster-browser.mjs for the roster and npm test for the full mode suite.


### 2026-12-27 — Foundation

[OWNER] A new independent browser game. Working title KrinikoVirus, public repository KrinikoVirus-Web-Game, its own RemoteLLM entry. See GOAL.md and plans/01_foundation.md. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 2, 346, 451 -->

[OWNER] 22:24 +03:00. Continue game development in the original conversation for now. Keep the independent project and prepare RemoteLLM access. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 720 -->

[OWNER] 22:26–23:04. Two opponent scales, a landscape interface with an unobtrusive overlay, scarce delayed sites, smaller and slower units, and a persistent random walk biased by flags. [AI] The earlier explicit destination experiment was removed. See the [movement tests](tests/rules.test.mjs).

[OWNER] 23:21–23:29. Fullscreen toggle, slower motion and combat, larger touch target, hold and drag a flag to move it on release. [AI] Applied in the browser, portable edition and command interfaces. See reports/02_controls_and_pace.md.

[OWNER] 27 December 23:39 to 28 December 00:00. Adapt the Unliminium music card, private phone upload, three supplied songs, Glass Slide Skirmish as the menu theme and equal eligibility in battle. Latest placement is top left. Show a single note at the lower left of the record and one per composition. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 6884, 6934, 7905, 8085, 8233, 8460–8462 -->

[OWNER] 28 December 00:06–00:10. Publish all three uploaded songs with a bilingual play link. Krinik-O-Virus replaces the working title KrinikoVirus. [AI] Keep the repository slug, private links, saves and storage paths stable.

[OWNER] 00:14–00:20. Both sections open with matching descriptive headers. Distance takes precedence over past heading. The player leaves the field completely. Longer-lived sites should occasionally coexist or briefly vanish. [AI] See report 04.

[OWNER] 00:31–01:11. Two to four independent colonies, colours, alliances, devices, all-AI lineups and invited players. Decision 002 permits watching an ally after elimination, 003 authorizes the public Sites service. Upper centre counters, a fixed top-left music card and relief from long dry spells on growth sites. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 11028–11680, 12947–13611 -->

[OWNER] 01:15. Choose a mode on a separate screen before selecting opponents. Added Hunt, Bloom and Survival to elimination and the timed score match. [AI] Survival is a trial while interview 004 is open.

[OWNER] 01:29. Each match opens on its rule with one confirmation button. No field tips. [AI] A network match waits for each device to confirm before advancing.

### 28 December 2026 · Timed closure

The session started 27 December in KUMM and worked on the separate game project. Timed autonomous finish 01:30:55–01:45:55 +03:00. The launch dialog and guest confirmation change are in 47facc9, the live smoke test is in 41df616. See [report 06](reports/06_confirmation.md).

### 2026-12-28 12:36 +03:00 · Local handover

The previous session handed over 1.0.0 (21) as uncommitted changes with 52 passing checks. Its public baseline was 09ad48c. The new session reconstructed the 42 owner messages including queued requests 474 and 485. The target changed to 1.1.0. The earlier smoke and guest checks remain in [report 06](reports/06_confirmation.md). The [candidate report](testcases/reports/2026-12-28_110.md) tracks the new checks.

### 2026-12-28 14:07 +03:00 · Public build 1.1.0 (42)

The [game](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/) now includes active fronts, Harvest, nine boosts, seven illustrated lessons, 15 languages, the Author card, a layered menu and six supplied tracks. The 12 review rounds covered combat, UI, translations, network retries, music and both README sections. Service version 4 precedes Pages d8bd343. See [production verification](testcases/reports/2026-12-28_110.md).
