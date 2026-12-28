# Krinik-O-Virus — Current status

[AI] 2026-12-28 18:56 +03:00. Local **1.4.0 (92)** has six modes. [Domination and Capture the Flag](testcases/reports/2026-12-28_objectives.md) use the team meters. The former kill contest is gone. [Queen](ideas/04_mutant.md) is a separate visual study, awaiting future Hunt rules. Open dist/Krinik-O-Virus.html or dist/Queen.html after the build. Live service and downloads remain on 78. When authorized, update rooms/worker.mjs before the new client. Existing public rooms do not advertise supportsObjectives.

The [owner's scoring and appearance decisions](GOAL.md) supersede earlier drafts. Review decay and time spent playing after the last rival dies. Keep any respawn change for discussion. The local room probes are `node tests/online-browser.mjs --local --boosts --domination` and `node tests/online-browser.mjs --local --ctf`. Historical Hunt probes need the v1.4.0 tag. GitHub Topics are set. Use gh for GitHub operations.

[AI] 2026-12-28 18:04 +03:00. [Play 1.4.0 (78)](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Release and downloads](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.4.0) · [Verification](testcases/reports/2026-12-28_140.md) · [Copy review](homeworks/03_release_140_copy.md).

Public tag 9c6c9e2, Pages 38633db, room service unchanged. The music widget stays on the results screen. The corner controls are 28 pixels across in both fullscreen states. [Gamepad rating removal](bugs/28_DONE_results_rating.md) was fixed before publication.

[AI] [Balance discussion, full matrix and post-release play](testcases/reports/2026-12-28_130_balance.md). First discuss two-team Hunt, early growth and Immunity under pursuit. No rules changed. The warning pilot used only the visible cue. The new user-interface checks are `node tests/results-browser.mjs`, `node tests/music-browser.mjs` and `npm run browser`. The two-client smoke is `node tests/online-browser.mjs --local --boosts`.

## 1.3.0

[AI] 2026-12-28 17:34 +03:00. [Play 1.3.0 (74)](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Release and downloads](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.3.0) · [Verification](testcases/reports/2026-12-28_130.md) · [Owner copy review](homeworks/02_release_130_copy.md).

The tag points to fe0b06f. GitHub Pages serves the exact web/ tree at 3d1dea3. The existing room service is unchanged. Flags and growth sites show above dense swarms. During the final five seconds each growth site pulses or gets a white outline with reduced motion. The renderer alone uses the lifetime for this purpose. AI and command observations still hide it. All game rules match 1.2.0. Continue the balance study after publication and leave decisions to the owner.

## Previous release

[AI] 2026-12-28 16:55 +03:00. [Play 1.2.0 (71)](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru) · [Release](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/tag/v1.2.0) · [Production verification](testcases/reports/2026-12-28_120_public.md) · [Local trials](testcases/reports/2026-12-28_120.md) · [AI matrix and play log](testcases/reports/2026-12-28_120_play.md) · [Balance](testcases/reports/2026-12-28_120_duels.md) · [KUIPS](design/flow-map.html).

[AI] The [epic](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/1) and [milestone](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/milestone/1) are closed. All 16 issues have results. Game source bca6ba3, tag v1.2.0 at d789183, Pages 62f0943, public room service version 5, verification a598d11. [History](PROJECT_HISTORY.md) contains the delivery instructions. No active bug files or pending deployment.

## Public game at build 78

- [Build and controls](tools/README.md) · [Goal](GOAL.md) · [File map](PROJECT_STRUCTURE_EXTERNAL_MAP.md) · [Rules](HOUSE_RULES.md).
- Timed modes allow 1–10 minutes, default 5. The host chooses. Room state, replay, CLI, MCP and JS share the limit. Last standing has no deadline.
- Brownian motion and flag attraction. Nearby enemies do not pull viruses toward them. Actual contact still costs each unprotected side one virus. A continuous Berserk activation gives each virus one 20% roll. Biophobia is the explicit repulsion effect.
- Seven AI levels, five temperaments. Strong bots can anticipate movements, remember observed appearances, plan three destinations ahead and split a colony with two flags. No access to hidden site lifetimes or future spawns. See [the updated control requirements](plans/04_roster.md).
- Eight selected recordings. Separate menu and results themes, six battle tracks. Never include the private library. The public website consists of web/ alone. Service code is in rooms/worker.mjs.

## Prior balance baseline at build 71

[OWNER] 2026-12-28 15:24 +03:00 · «Погоняй плейтесты, поищи имбаланс». «Обсудим».

1. Start with `git status --short --branch` and the [balance findings](testcases/reports/2026-12-28_120_duels.md). Discuss which question to tackle first. In a two-team Hunt without boosts, kills tie and survivor count decides the result. Inspect the first-growth advantage and Immunity in concentrated clashes separately. Preserve the current rules until the owner decides.
2. To reproduce, run `node tests/duels-120.mjs kills 24` and `node tests/duels-120.mjs pickup 12`. For the complete AI matrix use `node tests/ai-study.mjs 10`. Keep [Survival](interviews/interview_004_survival.md) and [boost scope](interviews/interview_006_boosts.md) provisional. [Copy proofreading](homeworks/01_release_120_copy.md) remains open.
3. For a new game build run `npm run build`, `npm test`, `npm run browser`, then `node tests/online-browser.mjs --local --boosts`. The KAIF hook counts files named on the command line and may still list imported modules. Use the linked run reports. Keep physical devices, cross-engine sync and real remote latency distinct from local emulation.

KNOWLEDGE: The browser builds share web/version.js. The private music room reads dist/room.html. Use dist/Krinik-O-Virus.html for offline play. The private story downloads are in dist/instagram/ on this machine. Preserve that directory and its existing Tailscale Serve route. Public posters live in design/social/. See EXP-0014 in EXPERIENCE.md for the byte-exact release archive.
