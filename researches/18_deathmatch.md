# Research 18 — Deathmatch mode names in UT2004

> **Created:** 2026-12-29
> **Parent:** [First mode](../plans/01_foundation.md)
> **Status:** 2026-12-29 15:43 +03:00 · checked against the localization files
> **Outbound:** Use localized labels in the game and maintain the original last-team-alive rule.

[OWNER] 2026-12-29 15:41 +03:00. «Режим "До победы" переименовываем в "Смертельный матч" Deathmatch. Погугли, как в UT2004 такой режим в разных локалях называется» <!-- attribution-ok: current chat -->

[OWNER] 2026-12-29 15:43 +03:00. «Описание не "Побеждает последняя команда", а "Побеждает последний выживший"» <!-- attribution-ok: current chat -->

[OWNER] 2026-12-29 15:43 +03:00. «Контейнер описания режима на настройке партии, где выбираются игроки - сделать не такой яркой, более спокойные цвета, а то сейчас как нотификация или как кнопка выглядит ярко, отвлекает» <!-- attribution-ok: current chat -->

[AI] Inspected the GameName key under [xDeathMatch] using gh api in the [community UT2004 localization](https://github.com/OldUnreal/UT2004-Localization) and the [OldUnreal archives](https://github.com/OldUnreal/OldUnreal-Localization). These identify versions of the strings, not necessarily every retail edition. The language archives labelled OriginalFiles and OldFiles are separate from current localization. Exact file links below.

| Locale | UT2004 name | Source | Krinik-O-Virus |
|---|---|---|---|
| EN | DeathMatch | [XGame](https://github.com/OldUnreal/UT2004-Localization/blob/dd1ba8ea0cfac1fc99f66f6a7843320e2c42f14b/int/XGame.int#L477) | Deathmatch |
| RU | Бой насмерть | [XGame](https://github.com/OldUnreal/UT2004-Localization/blob/dd1ba8ea0cfac1fc99f66f6a7843320e2c42f14b/rut/XGame.rut#L780) | Смертельный матч |
| DE | DeathMatch | [XGame](https://github.com/OldUnreal/UT2004-Localization/blob/dd1ba8ea0cfac1fc99f66f6a7843320e2c42f14b/det/XGame.det#L756) | Deathmatch |
| FR | DeathMatch | [XGame](https://github.com/OldUnreal/UT2004-Localization/blob/dd1ba8ea0cfac1fc99f66f6a7843320e2c42f14b/frt/XGame.frt#L757) | Deathmatch |
| ES | Partida a Muerte | [XGame](https://github.com/OldUnreal/UT2004-Localization/blob/dd1ba8ea0cfac1fc99f66f6a7843320e2c42f14b/est/XGame.est#L778) | Partida a muerte |
| NL | DeathMatch | [XGame](https://github.com/OldUnreal/UT2004-Localization/blob/dd1ba8ea0cfac1fc99f66f6a7843320e2c42f14b/nlt/XGame.nlt#L690) | Deathmatch |
| PL | Deathmatch | [XGame](https://github.com/OldUnreal/UT2004-Localization/blob/dd1ba8ea0cfac1fc99f66f6a7843320e2c42f14b/plt/XGame.plt#L477) | Deathmatch |
| IT | Death Match | [OriginalFiles](https://github.com/OldUnreal/OldUnreal-Localization/blob/f2c53022bffe828e695b2cf95b4e03593d68c6ae/UnrealTournament2004/WIP/WIP-Templates/itt/OriginalFiles/XGame.itt#L472) | Deathmatch |
| JA | デスマッチ | [OldFiles](https://github.com/OldUnreal/OldUnreal-Localization/blob/f2c53022bffe828e695b2cf95b4e03593d68c6ae/UnrealTournament2004/WIP/WIP-Templates/jpt/OldFiles/XGame.jpt#L742) | デスマッチ |
| KO | 데스 매치 | [OriginalFiles](https://github.com/OldUnreal/OldUnreal-Localization/blob/f2c53022bffe828e695b2cf95b4e03593d68c6ae/UnrealTournament2004/WIP/WIP-Templates/kot/OriginalFiles/XGame.kot#L491) | 데스 매치 |
| SV | Döds match | [OldFiles](https://github.com/OldUnreal/OldUnreal-Localization/blob/f2c53022bffe828e695b2cf95b4e03593d68c6ae/UnrealTournament2004/WIP/WIP-Templates/svt/OldFiles/XGame.svt#L716) | Deathmatch |
| CS | Zápas na život a na smrt | [OldFiles](https://github.com/OldUnreal/OldUnreal-Localization/blob/f2c53022bffe828e695b2cf95b4e03593d68c6ae/UnrealTournament2004/WIP/WIP-Templates/czt/OldFiles/XGame.czt#L726) | Deathmatch |
| RO | — | No populated entry found | Deathmatch |
| ZH | — | No populated entry found | 死亡竞赛 |
| AR | — | No populated entry found | مباراة الموت |

[AI] Use the requested spelling for RU and EN. Use standard casing elsewhere, and the compact genre name in Swedish and Czech where the archive contains a split compound or a long phrase. Arabic, Chinese and Romanian are project translations. Keep last as the saved mode, room and command identifier. The game still rewards the last surviving team. No other UT2004 gameplay is imported.
