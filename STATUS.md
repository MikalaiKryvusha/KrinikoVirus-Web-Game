# Krinik-O-Virus — Current status

[AI] 2026-12-29 12:36 +03:00. [2.1.0 (195)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.1.0) is live. [Six backgrounds and flag changes](plans/01_foundation.md#battle-backgrounds-and-flags--2026-12-29), [two new battle tracks](plans/02_music.md#new-battle-recordings), [vertical videos](plans/15_promo_210.md). The [first ten Gemini prompts](plans/02_music.md#original-gemini-prompts) remain available.

## Public release · 2026-12-29 12:31 +03:00

[AI] Tag 43abb07 and Pages 4acb51b have identical web trees. Both downloaded packages, both README launch buttons, 28 image elements, ten recordings, the install window and a public Capture the Flag room passed. [Report](testcases/reports/2026-12-29_210.md) · [notes](releases/2.1.0.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

Use gh for GitHub operations. The existing public Sites room service remains on version 8 with supportsHunt and supportsObjectives. The database, migration and access are unchanged. Preserve dist/instagram/ and its Tailscale Serve route. The private music library uses dist/room.html. Use dist/Krinik-O-Virus.html for local offline play.

## Where to continue

[AI] 2026-12-29 14:29 +03:00. Кандидат 2.2.0 (201) с [вкладками B](interviews/interview_008_results.md) собран локально. [Проверки](testcases/reports/2026-12-29_220.md) · [план](plans/17_results.md) · [описание выпуска](releases/2.2.0.md) · [авторская вычитка](homeworks/10_release_220_copy.md). Оба пакета в dist/release-2.2.0/. На прежнем закрытом маршруте dist/instagram/ есть 2.2.0/ с игрой, четырьмя кадрами и файлами. Макеты остаются в results/.

Публичная версия 2.1.0. Для выпуска 2.2.0 нужно отдельное решение Николая. До него оставить изменения локально. Ссылки на загрузку в README подготовлены для будущего тега v2.2.0. Если дата выпуска изменится, обновить дату в package.json и заметках, повторить сборку и сверку пакетов.

The revised 60 fps trailer scenario and 29.15 s RU/EN proofs are at 2.1.0/next/ on the same route. Keep the approved labels from web/text.js. Follow HOUSE_RULES.md for promotional text review. The previous pair remains available. No full reshoot requested yet.

For future promo footage, start with [scenario 16](plans/16_trailer_realtime.md). The owner reviewed the first pair on 2026-12-29 13:19 +03:00. Use native 60 fps and real time. Original deliverables stay in place.

1. The owner picked six fields. The battle now uses the approved pictures, including the 1.6.1 pattern, without evaluating the old shader. [Issue #37](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/37) remains open pending tablet confirmation.
2. Not verified: physical phones and tablets, iOS volume, a room between two people, the time of a turn on his phone.
3. Author proofreading of [2.1.0](homeworks/09_release_210_copy.md), [2.0.0](homeworks/07_release_200_copy.md) and [1.6.1](homeworks/06_release_161_copy.md) stays open.
4. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat). The recipe is in the project memory of Claude, open-remotellm-chat.
5. Tune the computer players only in web/skills.js and measure with tools/ai-ladder.mjs, see [tools](tools/README.md). The branch work-2.0.0 was a backup and equals the tag up to the closing notes.
6. npm run build refuses README, GOAL.md or the flow map written more than an hour after the last load of the writing portrait. Load and read it first, then edit.

KNOWLEDGE: EXP-0027 covers video speed. EXP-0028 through EXP-0030 cover results, touch navigation and long values. Starting in 2.2.0, MatchHistory records the current match in memory, including the first peak of each colony. A room rewind resets the history. See the [map](PROJECT_ARCHITECTURE_INTERNAL_MAP.md).
