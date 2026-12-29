# Krinik-O-Virus — Current status

[AI] 2026-12-29 06:17 +03:00. Nothing is in progress. 2.0.0 is public, the chat closed by the owner's order of 02:35 «до успешного релиза 2.0.0 с выполнением ритуала мягкого закрытия чата». <!-- attribution-ok: GOAL.md, 2026-12-29 02:35 +03:00 -->

## Public release · 2026-12-29 06:10 +03:00

[AI] [2.0.0 (189)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.0.0) is live. Tag 3e1872e and Pages 1cfb749 have identical web trees. Six independent review rounds, 66 findings fixed, the last one found no defect in the game. The downloads, both README buttons, the install window and a public room passed. [Report](testcases/reports/2026-12-29_200.md) · [notes](releases/2.0.0.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

Use gh for GitHub operations. The existing public Sites room service remains on version 8 with supportsHunt and supportsObjectives. The database, migration and access are unchanged. Preserve dist/instagram/ and its Tailscale Serve route. The private music library uses dist/room.html. Use dist/Krinik-O-Virus.html for local offline play.

## Where to continue

1. Ask the owner how 2.0.0 plays. Issue [#37](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/37) and [bug 49](bugs/49_backdrop_seam.md) wait for his look at the tablet, the other issues of the milestone are closed.
2. Not verified: physical phones and tablets, iOS volume, a room between two people, the time of a turn on his phone.
3. Author proofreading of [2.0.0](homeworks/07_release_200_copy.md) and [1.6.1](homeworks/06_release_161_copy.md) stays open.
4. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat). The recipe is in the project memory of Claude, open-remotellm-chat.
5. Tune the computer players only in web/skills.js and measure with tools/ai-ladder.mjs, see [tools](tools/README.md). The branch work-2.0.0 was a backup and equals the tag up to the closing notes.
6. npm run build refuses README, GOAL.md or the flow map written more than an hour after the last load of the writing portrait. Load and read it first, then edit.

KNOWLEDGE: EXP-0020 to EXP-0026 cover the forward model, dense crowds, optical centring, event-driven browser checks, the scale of skills and the noise of ratings. Both maps describe web/skills.js.
