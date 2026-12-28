# Krinik-O-Virus — Current status

[AI] 2026-12-29 00:35 +03:00. The owner moved 1.7.0 to a new chat at 00:27. The release is authorized by his words of 23:06 and 23:14 on 28 December, after review, tests and polish. Strict independent review continues until a clean round.

## Handover · 1.7.0 (165)

The code is in a local work-in-progress commit on main, not pushed. 138 rule tests pass. The browser scripts passed in two halves on builds 154 to 164. Every request of the owner is at the top of [GOAL.md](GOAL.md). Issues #17–#30 list the scope, [plan 12](plans/12_EPIC_ai_freedom.md) covers the AI, bugs 45–51 the defects.

1. New rule of 00:27. Capture the Flag ends at once with a win for the last team on the field. Change outcome() in web/match.js, tests/objectives.test.mjs, the ctfInfo text in 15 languages, README.md in both languages and the AI if needed. Domination keeps its target of 100.
2. Two independent reviewers were reading the tree of about 00:20, one for rules, AI and network, one for rendering, input and music. The previous chat forwards their findings. Verify each one, fix, then give the whole diff to fresh reviewers. Later changes no reviewer has seen are the Survival signals, the white flag and gold score in Capture the Flag, cache keys for all modules, the name clash guard in tools/portable.mjs and the smooth light on the cloth.
3. The ladder on seeds 2001–2016. L7 beats L1 in 66–98% of games in five modes, L4 beats L1 in 63–94% in six. L7 beats L4 in 53–59% in five modes, below the 60% target of plan 12. The time limit cut off all three pairs in Capture the Flag and L7 against L4 and L1 in Bloom. Measure those, and Capture the Flag after its new rule. Split long runs. Worst decision with 2880 viruses took 6.8 ms on this computer, a step 2.0 ms.
4. Write testcases/TC_170.md and testcases/reports/2026-12-29_170.md. The report must hold the boost measurements quoted by tests/personality.test.mjs. The raw numbers are in .work/bo1.txt, .work/bo2.txt and .work/bo3.txt. Flip the [NOT-TESTED] markers in web/ with that address.
5. Write releases/1.7.0.md in both languages and homeworks/07_release_170_copy.md. Load the writing portrait first. Mark bugs 45–51 DONE. Update PROJECT_STRUCTURE_EXTERNAL_MAP.md, PROJECT_ARCHITECTURE_INTERNAL_MAP.md, EXPERIENCE.md, PROJECT_HISTORY.md and this file. The maps still describe 1.6.2, two AI flags and crossfaded audio elements.
6. Run every script again, build, commit with the review line, tag v1.7.0, push, publish the HTML and ZIP with gh and update gh-pages from web/. Follow EXP-0014 for the byte-exact archive. Verify the public game, both README buttons, the update from a cached 1.6.1 and a public room.
7. Close issues #17–#30 with links to the evidence. #25 and #26 were built, measured without benefit and left out.

The AI stands live in .work/duel (chase.mjs, ladder.mjs, ab.mjs, picks.mjs, rim.mjs, boosts.mjs, cost.mjs). Copy the current web modules there first. .work/pool.mjs runs argument lists and .work/suite.mjs runs browser scripts with a bounded number of workers. Run node tools/portable.mjs before browser scripts, and never start several servers after an unbuilt edit, because each one rewrites web/version.js.

Bug 49, the backdrop seam, was never reproduced here. Only the owner's tablet can confirm it.

## Public release · 2026-12-28 22:44 +03:00

[AI] [1.6.1 (130)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.6.1) is live. Tag f4686a8 and Pages 10358ac have identical web trees. [Bug 44](bugs/44_DONE_menu_start.md) is closed. Three independent review rounds, two fixes and a clean final round. The downloaded HTML and ZIP matched their uploads and ran in Chromium. Both README play links and the public room passed. [Report](testcases/reports/2026-12-28_161.md) · [notes](releases/1.6.1.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

Use gh for GitHub operations. The existing public Sites room service remains on version 8 with supportsHunt and supportsObjectives. The database, migration and access are unchanged. Preserve dist/instagram/ and its Tailscale Serve route. The private music library uses dist/room.html. Use dist/Krinik-O-Virus.html for local offline play.

## Where to continue

1. Continue with the numbered list above. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat).
2. Keep hardware trials separate from Chromium touch and gamepad emulation. [Author proofreading](homeworks/06_release_161_copy.md) remains open. Review decay and time spent playing after the last rival dies in [two objective modes](testcases/reports/2026-12-28_objectives.md) when requested. Discuss respawn changes first.
3. The generic KAIF hook counts imported files as pending even after browser execution. See the [run report](testcases/reports/2026-12-28_161.md) and rerun `npm run build`, `npm test`, `npm run browser`, `node tests/music-queue-browser.mjs`, `node tests/home-player-browser.mjs` and `node tests/music-swipe-browser.mjs` for changes to startup.

KNOWLEDGE: [Architecture](PROJECT_ARCHITECTURE_INTERNAL_MAP.md) covers separate download and playback conditions. EXP-0019 covers dismissal during a pending transfer, EXP-0014 the byte-exact archive. [Tests](testcases/TC_music_161.md) supersede the 1.6.0 startup order.
