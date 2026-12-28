# Krinik-O-Virus — Current status

[AI] 2026-12-28 19:36 +03:00. The owner authorized [1.5.0](PROJECT_HISTORY.md) and its documentation. The candidate uses build 98. [Domination and Capture the Flag](testcases/reports/2026-12-28_objectives.md) use team meters. [Hunt](ideas/04_mutant.md) gives points to the colony with the Queen. All seven modes have illustrated lessons in 15 languages.

The [owner's scoring and appearance decisions](GOAL.md) supersede earlier drafts. Review decay and time spent playing after the last rival dies. Keep any respawn change for discussion. The local room probes are `node tests/online-browser.mjs --local --boosts --domination` and `node tests/online-browser.mjs --local --ctf`. Historical Hunt probes need the v1.4.0 tag. GitHub Topics are set. Use gh for GitHub operations.

## Release handover · 2026-12-28 19:44 +03:00

[OWNER] «Релизим 1.5.0». «Обновляем сопроводительную документацию». «И давай ка этот чат ты закрывай, переходи в новый астра 6.3 АВТО ОЧЕНЬ ВЫСОКО , там продолжаем делать игру». <!-- attribution-ok: current chat, 2026-12-28 19:14 and 19:40 +03:00 -->

[AI] Continue the authorized release in the new chat. [Candidate checks](testcases/reports/2026-12-28_150.md) · [notes](releases/1.5.0.md) · [KUIPS](design/flow-map.html) · [copy review](homeworks/04_release_150_copy.md). No open game bug at handover. The older five- and six-mode descriptions are historical. The working game has seven modes, including the playable Queen Hunt and all seven lessons under How to play → Modes. The latest visual request is a smaller Queen with a faint changing aura of rays and no circular outline.

1. Check Git status and remote refs. At handover v1.4.0 (78) is public, Pages 38633db. No v1.5.0 tag or GitHub release has been created. Use gh for GitHub operations.
2. First deploy the already saved **Sites version 7** to the existing public room service. The ignored .work/handoff150.json holds its project_id, version_id and source commit. Verify these against get_site and get_site_version. Version 6 is an intermediate build without Hunt. Version 5 is the previous live service. Keep the existing audience, DB and migration. No credentials in that handoff. Compare rooms/worker.mjs with the saved source under .work/rooms-site before deploying.
3. Build from the reviewed commit and verify web/version.js, then create the offline HTML and the exact web ZIP with EXP-0014. Send main, the verified tag and web/ subtree to their normal destinations. Use the neutral release title Krinik-O-Virus 1.5 with releases/1.5.0.md. Keep dist/Queen.html and dist/room.html out of the downloads. Retain the previous releases.
4. Download both files again, compare digests, unpack the ZIP in .work/verify-release150/web and run node .work/accept-release150.mjs. Use node tests/hunt-browser.mjs --public, node tests/guide-modes-browser.mjs --public and node tests/online-browser.mjs --public --boosts --hunt. Repeat the two-client checks with --domination and --ctf. Record public results and publish the verification report.
5. The KAIF test-debt hook can still list imported files from previous versions. Actual command evidence and caveats are in the linked reports. Hardware testing and author proofreading remain separate.

KNOWLEDGE: The browser builds share web/version.js. The private music room reads dist/room.html. Use dist/Krinik-O-Virus.html for offline play. The private story downloads are in dist/instagram/ on this machine. Preserve that directory and its existing Tailscale Serve route. Public posters live in design/social/. See EXP-0014 in EXPERIENCE.md for the byte-exact release archive.
