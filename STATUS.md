# Krinik-O-Virus — Current status

[AI] 2026-12-29 12:36 +03:00. [2.1.0 (195)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.1.0) is live. [Six backgrounds and flag changes](plans/01_foundation.md#battle-backgrounds-and-flags--2026-12-29), [two new battle tracks](plans/02_music.md#new-battle-recordings), [vertical videos](plans/15_promo_210.md). The [first ten Gemini prompts](plans/02_music.md#original-gemini-prompts) remain available.

## Public release · 2026-12-29 12:31 +03:00

[AI] Tag 43abb07 and Pages 4acb51b have identical web trees. Both downloaded packages, both README launch buttons, 28 image elements, ten recordings, the install window and a public Capture the Flag room passed. [Report](testcases/reports/2026-12-29_210.md) · [notes](releases/2.1.0.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

Use gh for GitHub operations. The existing public Sites room service remains on version 8 with supportsHunt and supportsObjectives. The database, migration and access are unchanged. Preserve dist/instagram/ and its Tailscale Serve route. The private music library uses dist/room.html. Use dist/Krinik-O-Virus.html for local offline play.

## Where to continue

[AI] 2026-12-29 16:31 +03:00. Чистый независимый раунд по сборке 217, код eddf5c5. Следующий шаг — публичный выпуск после подтверждения Николая. [Обзор проверки](reports/KAIF_AUDIT/2026-12-29_game_SUMMARY.md). Проверка 217 прошла, 209/209, оба пакета сыграны до результатов, HTTPS-копии совпали. В журнале хука test-after-code остаются 31 записи, включая уже выполненные прогоны из отчётов. Публичные .work/released220.mjs и .work/downloaded220.py запускать после публикации. Проверку физического планшета не закрывать. Автоматический порог контекста требует передачи работы.

[AI] 2026-12-29 16:26 +03:00. Проверки релизного кандидата — [отчёт](testcases/reports/2026-12-29_rules220.md) и [полное независимое ревью](reports/KAIF_AUDIT/2026-12-29_game_SUMMARY.md). Сборка 217. В проверку включено 209 проверок Node. Для проверки пакетов после коммита — `python .work/check220.py HEAD verify`, `node .work/accept-fps220.mjs`. Служба комнат в .work/rooms-site сверена с публичной восьмой версией до изменений и подготовлена к обновлению. Нужен прежний проект Sites с публичным доступом и D1. Для исходников Site использовать helper site-workflow.mjs из навыка Sites, с tty и явной оболочкой C:/Windows/System32/cmd.exe на этом компьютере. Секреты только через стандартный ввод. Проверка после публикации — скачать оба пакета в .work/download220, `python .work/downloaded220.py v2.2.0 verify`, `node .work/released220.mjs`, `node tests/online-browser.mjs --public --ctf --boosts`.

[AI] 2026-12-29 16:21 +03:00. Кандидат 2.2.0 (217). [Итоги с вкладками](plans/17_results.md), [частота кадров](plans/18_render_rate.md), [Охота, цели и оформление](plans/19_hunt_dna.md), [Смертельный матч](researches/18_deathmatch.md). [Проверки](testcases/reports/2026-12-29_rules220.md) · [выпуск](releases/2.2.0.md) · [вычитка](homeworks/10_release_220_copy.md). Автономный HTML и ZIP в dist/release-2.2.0/. Закрытая страница dist/instagram/2.2.0/ обновлена. Сохранять существующий маршрут.

Условие выпуска — [строгая независимая проверка всего кода](plans/18_render_rate.md#release-condition). Проверены 42 файла. До публикации получить подтверждение по /release. Службе комнат нужен worker с supportsTargets до обновления Pages. Копия в .work/rooms-site, сохранить текущие доступ и D1. До запуска публичной версии 2.2.0 ссылки на скачивание из нового README ещё не существуют. При смене даты обновить package.json и описание, повторить сборку и сверку.

The revised 60 fps trailer scenario and 29.15 s RU/EN proofs are at 2.1.0/next/ on the same route. Keep the approved labels from web/text.js. Follow HOUSE_RULES.md for promotional text review. The previous pair remains available. No full reshoot requested yet.

For future promo footage, start with [scenario 16](plans/16_trailer_realtime.md). The owner reviewed the first pair on 2026-12-29 13:19 +03:00. Use native 60 fps and real time. Original deliverables stay in place.

1. The owner picked six fields. The battle now uses the approved pictures, including the 1.6.1 pattern, without evaluating the old shader. [Issue #37](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/37) remains open pending tablet confirmation.
2. Not verified: physical phones and tablets, iOS volume, a room between two people, the time of a turn on his phone.
3. Author proofreading of [2.1.0](homeworks/09_release_210_copy.md), [2.0.0](homeworks/07_release_200_copy.md) and [1.6.1](homeworks/06_release_161_copy.md) stays open.
4. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat). The recipe is in the project memory of Claude, open-remotellm-chat.
5. Tune the computer players only in web/skills.js and measure with tools/ai-ladder.mjs, see [tools](tools/README.md). The branch work-2.0.0 was a backup and equals the tag up to the closing notes.
6. npm run build refuses README, GOAL.md or the flow map written more than an hour after the last load of the writing portrait. Load and read it first, then edit.

KNOWLEDGE: See the internal map for DNA, targets, zone income and grudge attribution. EXP-0027 covers video speed. EXP-0028 through EXP-0030 cover results, touch navigation and long values. Starting in 2.2.0, MatchHistory records the current match in memory, including the first peak of each colony. A room rewind resets the history. See the [map](PROJECT_ARCHITECTURE_INTERNAL_MAP.md).
