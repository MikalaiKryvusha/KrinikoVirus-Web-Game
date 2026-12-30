# Krinik-O-Virus — Current status

[AI] 30 December 2026. Krinik-O-Virus 3.2.0 (353). [Release notes](releases/3.2.0.md) · [Plan](plans/36_release_320.md) · [Simulation results and protocol](testcases/reports/2026-12-30_320.md). The measured gain is for Domination on the tested maps. No change to room rules or service.

[AI] 30 December 2026. Krinik-O-Virus 3.1.0 (345). [Release notes](releases/3.1.0.md) · [Plan](plans/33_release_310.md) · [Checks](testcases/reports/2026-12-30_310.md). The room service is unchanged.

## 3.0.1

[AI] 2026-12-30 10:42 +03:00. Опубликован [Krinik-O-Virus 3.0.1 (329)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v3.0.1). [Играть](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Ревью](reports/KAIF_AUDIT/2026-12-30_game_SUMMARY.md) · [Проверки](testcases/reports/2026-12-30_301.md) · [Публикация](testcases/reports/2026-12-30_301_public.md). Тег 57e154d, Pages 9432936. Служба комнат прежняя. Участники сетевой партии обновляют страницу на всех устройствах.

Дальше — [перемонтаж роликов](plans/23_trailer_300.md#перемонтаж) на сборке 329. Прежние монтажные файлы в .work/film/ и обе версии в dist/instagram/3.0.0/ сохранить. У ролика на сборке 313 и у игры 321 файл web/blast.js одинаковый. На кадре 265 ролика есть огонь, на 305 почти нет тумана. Причина отличия на устройстве Николая не установлена.

## Предыдущий выпуск

[AI] 2026-12-30 05:58 +03:00. Опубликована [Krinik-O-Virus 3.0.0 (321)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v3.0.0). [Играть](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Что изменилось](releases/3.0.0.md#russian) · [Проверка публикации](testcases/reports/2026-12-30_300_public.md) · [Пять раундов ревью](testcases/reports/2026-12-30_300.md).

Тег v3.0.0 указывает на f6dc98b, Pages на d75832b, состав web/ совпадает. Служба комнат прежняя, версия 9 от 2.2.0, rooms/worker.mjs не менялся. Комнаты 2.2.0 и 3.0.0 друг друга не пускают. Проверено 238 случаев Node, 43 набора браузера и комната на публичной службе.

Рекламные ролики RU и EN сняты на сборке 313, лежат в dist/instagram/3.0.0/, Николай смотрит их по закрытой ссылке. [План 23](plans/23_trailer_300.md).

Для GitHub использовать gh. В выпуск кладём только автономный HTML, ZIP с файлами сайта не прикладываем: Николай не приглашает размещать игру у себя. Публикация: `git subtree split --prefix=web HEAD`, затем одним push main, тег и gh-pages. Скрипты .work/r300/pack.py и released.mjs собирают и проверяют файл. При обновлении комнат сначала сравнить rooms/worker.mjs с опубликованным источником, локальная копия службы в .work/rooms-site.

## Where to continue

Ждут Николая:

1. Николай дал замечания к монтажу 3.0.0. Публикует ролики он сам.
2. Поиграть в 3.0.0 на планшете. Сборки 300–321 там никто не запускал: плавность при первых бустах, звуки в бою, «Аудио», пауза на телефоне.
3. Вычитать [тексты 3.0.1](homeworks/12_release_301_copy.md) и [3.0.0](homeworks/11_release_300_copy.md).

Предложено на следующую версию: общая атака союзников и раздел точек роста между ними, [план 25](plans/25_release_300.md). [Туман БиоБомбы](testcases/reports/2026-12-30_biobomb.md) исправлен в 3.0.1.

1. The owner picked six fields. The battle now uses the approved pictures, including the 1.6.1 pattern, without evaluating the old shader. [Issue #37](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/37) remains open pending tablet confirmation.
2. Not verified: physical phones and tablets, iOS volume, a room between two people, the time of a turn on his phone.
3. Author proofreading of [3.0.0](homeworks/11_release_300_copy.md), [2.2.0](homeworks/10_release_220_copy.md), [2.1.0](homeworks/09_release_210_copy.md), [2.0.0](homeworks/07_release_200_copy.md) and [1.6.1](homeworks/06_release_161_copy.md) stays open.
4. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat). The recipe is in the project memory of Claude, open-remotellm-chat.
5. Tune the computer players only in web/skills.js and measure with tools/ai-ladder.mjs, see [tools](tools/README.md). The branch work-2.0.0 was a backup and equals the tag up to the closing notes.
6. npm run build refuses README, GOAL.md or the flow map written more than an hour after the last load of the writing portrait. Load and read it first, then edit.

Свежую игру для владельца выкладывать командой node tools/preview.mjs. Перед параллельным запуском тестов выполнить npm run build, online-browser.mjs запускать отдельно. `python -` в Git Bash виснет, писать скрипт в файл. После правок ИИ моменты для видео и галереи меняются, node design/trailer/moments.mjs 1 260 ищет их заново.

KNOWLEDGE: Новый эффект дописывать в loudMoment(), иначе первое появление остановит картинку. Сравнения в ИИ, которые могут закончиться ничьей, округлять через even(), степени выше второй перемножать, EXP-0045 и EXP-0046. See the internal map for DNA, targets, zone income and grudge attribution. EXP-0027 covers video speed. EXP-0028 through EXP-0030 cover results, touch navigation and long values. Starting in 2.2.0, MatchHistory records the current match in memory, including the first peak of each colony. A room rewind resets the history. See the [map](PROJECT_ARCHITECTURE_INTERNAL_MAP.md).
