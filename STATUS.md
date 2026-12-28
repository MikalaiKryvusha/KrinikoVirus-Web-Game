# Krinik-O-Virus — Current status

[AI] 2026-12-28 14:02 +03:00. Local candidate 1.1.0 (42) with six tracks. Room service version 4 deployed. The [game](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) still serves 09ad48c. No active autonomous run. The technical folder and repository slug stay unchanged.

## Current build

- [Build and controls](tools/README.md) · [Goals](GOAL.md) · [File map](PROJECT_STRUCTURE_EXTERNAL_MAP.md) · [Rules](HOUSE_RULES.md).
- Play one of five modes with two to four colonies. Harvest allows five minutes. Nearby opposing viruses approach and fight. An ordinary pair dies together. A concentrated column can [break through at a cost](testcases/reports/2026-12-28_front.md).
- Nine optional [boosts](plans/05_boosts.md#110) with bottom-left countdown rings. Timed boosts last 20 seconds and stack time. Push and BioBomb are instant. The host chooses the setting. Room creation and join compare source stamps.
- Seven illustrated help topics, a scrolling boost grid, layered menu and an Author card in all 15 languages. See the [KUIPS sheet](design/flow-map.html) and [1.1.0 checks](testcases/reports/2026-12-28_110.md).
- Keep the private music upload page separate. Only the six selected tracks belong to the game. The public website consists of web/ alone. Service code is in rooms/worker.mjs.

## Where to continue

[OWNER] 2026-12-28 13:19 +03:00. «Запускай режис строгого ревью в этом чате,  как кода игры, так и механик, дизайна, локализации, понятности и красивости текстов, инфраструктуры, оформления сопроводительного README в гитхаб - всего». This thread only.

[OWNER] 2026-12-28 12:39 +03:00. «Включай режим строгого ревью. Суди код на качество и завершённость задуманного и доделывай игру до 1.1.0». Strict review applies to this chat. [Acceptance checklist](plans/05_boosts.md#110).

1. Complete independent review, update the existing room service and GitHub Pages, then verify both README links, the displayed build and a fresh room. No GitHub Release or tag requested.
2. Balance remains provisional in [Survival](interviews/interview_004_survival.md) and [boost scope](interviews/interview_006_boosts.md). Review pacing after the combat changes. The perk proposal was declined.
3. Check physical phones, physical controllers, cross-engine sync and real remote latency. Browser emulation and local controllers are separate observations. Native-speaker review remains open.
4. Repeat high population performance checks on target hardware. The baseline synthetic four-colony case reached about 30 fps in headless Chromium.

KNOWLEDGE: Build numbers follow code snapshots. [Tests and workflow](tools/README.md). Live room checks use separate browser profiles on one computer.
