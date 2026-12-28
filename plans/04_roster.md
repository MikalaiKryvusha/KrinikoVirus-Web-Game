# Plan 04 — Match roster
> 28 December 2026 00:32 +03:00 · Codex

[OWNER] A skirmish setup like a party strategy game. Up to four colonies on the map. Each AI has independent intelligence, colour and team. Preserve the existing personality and rule controls.

- [x] KUIPS. Show four seats including the player. Add or remove bots. Use separate colours and teams, five skill and personality values, a saved roster and a clear disabled start if there is no opposing team.
- [x] Simulation. Handle 2–4 owner IDs separately from alliances. Each bot acts independently, targets only enemies, receives its own kill count and moves its own flags. No damage between allies. Finish on last alliance or score at timeout. Clarify the elimination case in interview 002.
- [x] Display the selected colours, teams, living counts, timed points and results in both languages. Support gamepad, mouse and rotated touch. Extend API, CLI and MCP.
- [x] Test free-for-all, uneven teams, 2v2, elimination, score ties, invalid configuration and retry. Observe four-colony frame times, public page and private build.

[OWNER] 00:33. All-AI games are an ordinary lineup with no human seat. No separate spectator mode. [Decision 002](../interviews/interview_002_team.md) keeps the match running after the human goes out. Let the human watch the result or leave through pause. A surviving ally can win for the team. [AI] Use combined team scores for timed play and keep per-colony totals.

[OWNER] 00:38–00:39. Multiple human seats, choose only detected keyboards with mouse, touch and numbered gamepads. One player per input source. Guest seats use an invitation link. Verify a separate guest browser and keep the private upload room separate.

[OWNER] 00:43. [Decision 003](../interviews/interview_003_invite.md). Public Sites room service. Only temporary room state and flag inputs. No upload or device access.

[OWNER] 01:03–01:05. Address long birth droughts, show cumulative kills, announce menu music and remove the browser tap highlight. [AI] Bound the wait to two seconds per occupied site and colony, subject to the capacity limit. Check entry, interruption, contact, independent sites, scoring and native focus.

[OWNER] 01:11. Centre the HUD and keep the player anchored at top left at every width, including expanded. Overlap is permitted. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 13544, 13557, 13611 -->

[OWNER] 01:15. Select the win condition before setting up colonies. Include the original kill, colony size and survival ideas. See interview 004. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 13787, 13797 -->

[AI] Trial criteria for the additional modes: two minutes each. Hunt counts mutual enemy kills and breaks ties by surviving population. Bloom counts living viruses at finish. Survival starts with 12 and counts the best continuous 1–20 interval among allied colonies. Interview 004 is pending.

[OWNER] 28 December 2026. Set the birth-and-kill scoring round to five minutes. <!-- attribution-ok: RemoteLLM request for five minutes after f05a815 -->

- [x] Check the title, rules and countdown at 5:00 in both languages.
- [x] Keep a contested round open at 90 seconds and score it at 300 seconds. Preserve early finishes and the other four modes. [Verification](../testcases/reports/2026-12-28_timed.md)

[OWNER] 01:29. Remove field tips and wait for confirmation on a modal before each game, including rematches. [AI] Each connected device confirms once before the synchronized clock starts. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 14750 -->

[OWNER] 28 December 2026 01:30:55 +03:00. Timed autonomous finish until 01:45:55 +03:00, then soft closure. Complete the confirmation flow and deployment, verify published play, then hand over the project. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 14884 -->
