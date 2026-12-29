# Krinik-O-Virus — Current status

[AI] 2026-12-29 04:55 +03:00. 2.0.0 (188) is built, tested and in its fifth independent review. The owner said at 02:35 «Работай автономно в этом чате до переполнения контекста, или до успешного релиза 2.0.0 с выполнением ритуала мягкого закрытия чата». Large batches go to review until a round is clean. <!-- attribution-ok: GOAL.md, 2026-12-29 02:35 +03:00 -->

## Handover · 2.0.0

The code is on local main and on the backup branch work-2.0.0 at GitHub. The public main still shows 1.6.1, because README links the 2.0.0 downloads. Every request is at the top of [GOAL.md](GOAL.md), the list with states is issue [#50](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/50), milestone 2.0.0.

New since the previous handover. Every skill of the computer players grows smoothly over seven levels, the table is web/skills.js. Every level looks ahead. Four review rounds with 58 findings are fixed. Numbers are in [the run report](testcases/reports/2026-12-29_200.md), cases in [TC_200](testcases/TC_200.md), AI phases in [plan 14](plans/14_epic12_phases.md).

1. Finish the fifth review round on fdbec8f. Verify each finding, fix, repeat until a round is clean.
2. After the last code change run `npm run build`, the rule tests in parallel, `node .work/suite.mjs k1 4 <browser scripts>`, tests/music-swipe-browser.mjs alone, tests/online-browser.mjs with --local and --boosts, --hunt, --domination, --ctf, and tests/engines-browser.mjs. Never edit web/ while they run.
3. Release by the release skill and EXP-0014. Unnamed, title Krinik-O-Virus 2.0.0. Tag v2.0.0, push main, `python.exe .work/check200.py v2.0.0` packs and compares HTML and ZIP, gh release create with releases/2.0.0.md, update gh-pages from web/. The room worker is unchanged since 1.6.1. Then `python.exe .work/check200.py v2.0.0 downloaded`, `node .work/accept-public200.mjs`, `node tests/install-browser.mjs --public`, a public room with tests/online-browser.mjs --public, an update from a cached 1.6.1.
4. Close the issues of the milestone with links to the evidence, #25 and #26 as measured and left out. Mark bugs 45–48, 50, 51 DONE. Bug 49 waits for the owner's tablet.
5. Update PROJECT_HISTORY.md, this file and the farewell.

Not verified: physical phones and tablets, iOS volume, a live room between two people.

## Public release · 2026-12-28 22:44 +03:00

[AI] [1.6.1 (130)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.6.1) is live. Tag f4686a8 and Pages 10358ac have identical web trees. [Bug 44](bugs/44_DONE_menu_start.md) is closed. Three independent review rounds, two fixes and a clean final round. The downloaded HTML and ZIP matched their uploads and ran in Chromium. Both README play links and the public room passed. [Report](testcases/reports/2026-12-28_161.md) · [notes](releases/1.6.1.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

Use gh for GitHub operations. The existing public Sites room service remains on version 8 with supportsHunt and supportsObjectives. The database, migration and access are unchanged. Preserve dist/instagram/ and its Tailscale Serve route. The private music library uses dist/room.html. Use dist/Krinik-O-Virus.html for local offline play.

## Where to continue

1. Follow the numbered handover above. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat). The recipe is in the project memory of Claude, open-remotellm-chat.
2. Author proofreading of [2.0.0](homeworks/07_release_200_copy.md) and [1.6.1](homeworks/06_release_161_copy.md) stays open.
3. The generic KAIF hook counts imported files as pending even after a browser run.

KNOWLEDGE: EXP-0020 to EXP-0026 cover the forward model, dense crowds, optical centring, event-driven browser checks, the scale of skills and the noise of ratings.
