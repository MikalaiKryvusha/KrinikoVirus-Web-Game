# Krinik-O-Virus — Current status

[AI] 2026-12-29 02:28 +03:00. The next release is 2.0.0, renamed from 1.7.0 by the owner at 00:45. He allowed autonomous work and one follow-up chat, Opus 5.6 with «АВТО» and «Очень высокие», at 01:34. «Не гоню к релизу 2.0.0, делаем качественно.» Release is authorized by his words of 23:06 and 23:14 on 28 December, after review, tests and polish. Strict independent review continues until a clean round.

## Handover · 2.0.0

The code is on local main and on the backup branch work-2.0.0 at GitHub. The public main still shows 1.6.1, because README links the 2.0.0 downloads. Every request is at the top of [GOAL.md](GOAL.md), the list with states is issue [#50](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/50), milestone 2.0.0. New requests get an issue there and a line in #50.

Done and measured: five second zones with a ring, last team in Capture the Flag, calm crowds, the results table with a crown, zone letters, golden points, optical centring, icons, link card, 15 manifests, the forward model of the AI, feelings, grudges, telemetry. Numbers are in [the run report](testcases/reports/2026-12-29_200.md), cases in [TC_200](testcases/TC_200.md), AI phases in [plan 14](plans/14_epic12_phases.md), the industry note in [research 15](researches/15_game_ai_recon.md).

1. Third review round. The second round of 02:14 found 13 defects, all fixed in the commit after e5ec18a and listed in the report. Give the whole diff c727698..HEAD to two fresh reviewers again, one for rules, AI and network, one for screen, music and site. Briefs in the wording of round two worked well: read-only, a frozen copy from git archive, reproduce every finding, 700 words. Repeat until a round is clean.
2. Hunt. Level 7 beats level 4 in 61% and level 1 in 70%, the epic wants 60% and 80%. Use `node tools/ai-log.mjs --mode hunt --levels 7,4 --seeds 1-10` and its --explain. Validate on maps 5001 and up with at least 80 matches.
3. After the last code change run every check again. Rule tests in parallel, browser scripts with .work/suite.mjs and at most four workers, tests/online-browser.mjs with --local and --boosts, --hunt, --domination, --ctf. Never edit web/ while they run.
4. KUIPS. Capture the results, zones and score again for the flow map, see design/README.md.
5. Release by the release skill and EXP-0014. Build, tag v2.0.0, push main, publish HTML and ZIP with gh, update gh-pages from web/ with web/site and web/sitemap.xml. The room worker is unchanged since 1.6.1. Verify the public game, both README buttons, an update from a cached 1.6.1, a public room, `node tests/install-browser.mjs --public` and the link card.
6. Close the issues of the milestone with links to the evidence, #25 and #26 as measured and left out. Mark bugs 45–48, 50, 51 DONE. Bug 49 waits for the owner's tablet.
7. Update PROJECT_HISTORY.md, this file and the farewell.

Not verified: physical phones and tablets, iOS volume, a live room between two people.

## Public release · 2026-12-28 22:44 +03:00

[AI] [1.6.1 (130)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.6.1) is live. Tag f4686a8 and Pages 10358ac have identical web trees. [Bug 44](bugs/44_DONE_menu_start.md) is closed. Three independent review rounds, two fixes and a clean final round. The downloaded HTML and ZIP matched their uploads and ran in Chromium. Both README play links and the public room passed. [Report](testcases/reports/2026-12-28_161.md) · [notes](releases/1.6.1.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

Use gh for GitHub operations. The existing public Sites room service remains on version 8 with supportsHunt and supportsObjectives. The database, migration and access are unchanged. Preserve dist/instagram/ and its Tailscale Serve route. The private music library uses dist/room.html. Use dist/Krinik-O-Virus.html for local offline play.

## Where to continue

1. Follow the numbered handover above. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat). The recipe is in the project memory of Claude, open-remotellm-chat.
2. Author proofreading of [2.0.0](homeworks/07_release_200_copy.md) and [1.6.1](homeworks/06_release_161_copy.md) stays open.
3. The generic KAIF hook counts imported files as pending even after a browser run.

KNOWLEDGE: EXP-0020 to EXP-0023 cover the forward model, dense crowds, optical centring and event-driven browser checks.
