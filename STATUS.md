# Krinik-O-Virus — Current status

[AI] 2026-12-28 16:46 +03:00. [Play 1.2.0 (71)](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Public release](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.2.0) · [Production verification](testcases/reports/2026-12-28_120_public.md) · [Local trials](testcases/reports/2026-12-28_120.md) · [AI matrix and play log](testcases/reports/2026-12-28_120_play.md) · [Balance discussion](testcases/reports/2026-12-28_120_duels.md) · [KUIPS](design/flow-map.html).

[OWNER] 2026-12-28 16:21 +03:00 · «Комит, пуш». «Все делаем по релизу 1.2.0 на публику». 16:40 · «Да, делаем релиз». [AI] [Release notes](releases/1.2.0.md). Tag v1.2.0 is d789183, Pages is 62f0943 and room service version 5 is live. Both public downloads launched successfully.

[AI] 2026-12-28 16:32 +03:00. [README review and Topics proposal](testcases/reports/2026-12-28_readme.md). The approved task levels and Game Design Integrity live in AGENT_GUIDE.md. The entry recitation happens once per session. After the permission change, an exclusive write probe at .git/index.lock and git add --dry-run succeeded. The probe removed its own lock on close and the index remained byte-identical. Both remote branches were reachable.

## Current game

- [Build and controls](tools/README.md) · [Goal](GOAL.md) · [File map](PROJECT_STRUCTURE_EXTERNAL_MAP.md) · [Rules](HOUSE_RULES.md).
- Timed modes allow 1–10 minutes, default 5. The host chooses. Room state, replay, CLI, MCP and JS share the limit. Last standing has no deadline.
- Brownian motion and flag attraction. Nearby enemies do not pull viruses toward them. Actual contact still costs each unprotected side one virus. A continuous Berserk activation gives each virus one 20% roll. Biophobia is the explicit repulsion effect.
- Seven AI levels, five temperaments. Strong bots can anticipate movements, remember observed appearances, plan three destinations ahead and split a colony with two flags. No access to hidden site lifetimes or future spawns. See [the updated control requirements](plans/04_roster.md).
- Eight selected recordings. Separate menu and results themes, six battle tracks. Never include the private library. The public website consists of web/ alone. Service code is in rooms/worker.mjs.

## Where to continue

[OWNER] 2026-12-28 16:13 +03:00 · «И запускай строгое ревью в этом чате». Apply /strict-code-review throughout the current thread. A fresh reviewer checks each completed change and the exact code diff before a commit. Repeat after confirmed fixes until a clean round. This order applies to this chat only.

[OWNER] 2026-12-28 14:31 +03:00 · «по фичам заводи issues в гитхаб на версию 1.2.0, и в новом чате реализуем и тестируем это всё, и "полируем" плейтестами твоими для версии 1.2.0». The prior review order covered this thread. The transfer to the new Full Auto chat was explicitly requested.

[OWNER] 2026-12-28 15:24 +03:00 · «Погоняй плейтесты, поищи имбаланс». «Обсудим».

1. Discuss the Hunt kill tie, early growth advantage and Immunity in concentrated clashes. No balance change on those findings without a decision. Keep [Survival](interviews/interview_004_survival.md) and [boost scope](interviews/interview_006_boosts.md) provisional.
2. The [epic](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/1) and [milestone](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/milestone/1) refer to the 1.2.0 scope. The owner's later instruction expanded the AI matrix to 35 combinations. See [the copy review](homeworks/01_release_120_copy.md).
3. Keep physical phones, physical controllers, cross-engine sync, native-speaker review and remote latency separate from the recorded browser observations. Check fresh invitations and both launch buttons after each update.

KNOWLEDGE: Browser checks use Chromium in separate local profiles. The private music room reads dist/room.html. Use the generated dist/Krinik-O-Virus.html for the offline game.
