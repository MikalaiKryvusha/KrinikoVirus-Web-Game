# Krinik-O-Virus — Current status

[AI] 2026-12-29 12:27 +03:00. Candidate 2.1.0 (195) passed the [control run](testcases/reports/2026-12-29_210.md). [Six backgrounds and flag changes](plans/01_foundation.md#battle-backgrounds-and-flags--2026-12-29), [two new battle tracks](plans/02_music.md#new-battle-recordings), [vertical videos](plans/15_promo_210.md). The [first ten Gemini prompts](plans/02_music.md#original-gemini-prompts) remain available.

## Public release · 2026-12-29 06:10 +03:00

[AI] [2.0.0 (189)](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v2.0.0) is live. Tag 3e1872e and Pages 1cfb749 have identical web trees. Six independent review rounds, 66 findings fixed, the last one found no defect in the game. The downloads, both README buttons, the install window and a public room passed. [Report](testcases/reports/2026-12-29_200.md) · [notes](releases/2.0.0.md) · [history](PROJECT_HISTORY.md) · [KUIPS](design/flow-map.html).

Use gh for GitHub operations. The existing public Sites room service remains on version 8 with supportsHunt and supportsObjectives. The database, migration and access are unchanged. Preserve dist/instagram/ and its Tailscale Serve route. The private music library uses dist/room.html. Use dist/Krinik-O-Virus.html for local offline play.

## Where to continue

1. The owner picked six fields. The battle now uses the approved pictures, including the 1.6.1 pattern, without evaluating the old shader. [Issue #37](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/37) remains open pending tablet confirmation.
2. Not verified: physical phones and tablets, iOS volume, a room between two people, the time of a turn on his phone.
3. Author proofreading of [2.0.0](homeworks/07_release_200_copy.md) and [1.6.1](homeworks/06_release_161_copy.md) stays open.
4. Before opening any new chat follow the [mandatory settings](HOUSE_RULES.md#opening-a-new-project-chat). The recipe is in the project memory of Claude, open-remotellm-chat.
5. Tune the computer players only in web/skills.js and measure with tools/ai-ladder.mjs, see [tools](tools/README.md). The branch work-2.0.0 was a backup and equals the tag up to the closing notes.
6. npm run build refuses README, GOAL.md or the flow map written more than an hour after the last load of the writing portrait. Load and read it first, then edit.

KNOWLEDGE: EXP-0020 to EXP-0026 cover the forward model, dense crowds, optical centring, event-driven browser checks, the scale of skills and the noise of ratings. Both maps describe web/skills.js.
