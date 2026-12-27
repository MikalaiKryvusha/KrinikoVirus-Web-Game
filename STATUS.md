# Krinik-O-Virus — Current status

28 December 2026. Timed work ended at 01:45:55 +03:00. No active autonomous run. The technical folder and RemoteLLM display name remain KrinikoVirus. This is a separate project from KUMM. See [vision](GOAL.md), [house rules](HOUSE_RULES.md) and [implementation map](PROJECT_STRUCTURE_EXTERNAL_MAP.md).

## Current build

- [Public game](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru). The web tree in 47facc9 matches the deployed gh-pages tree at 09ad48c. 41df616 adds the repeatable guest check. No app release tag was created.
- Play → one of five modes → roster → rules → OK. The field has no bottom tips. A network game waits for all devices. A human seat requires its own control. The same setup supports AI-only matches. Team members cannot harm each other.
- The roster and waiting room are in web/lobby.js, web/main.js and web/network.js. The authorized public Sites service runs rooms/worker.mjs with the D1 schema in rooms/0000_rooms.sql. The upload page remains separate. Published MP3s are in web/music/. Build with Node 24 and npm run build to refresh dist/room.html and the standalone dist/Krinik-O-Virus.html.
- Browser tests at 568×320 and a rotated 390×844, all five modes and 34 unit/command cases passed. The published guest test recovered from a failed invitation, required both confirmations and matched SHA-256 at tick 456. [Final verification](reports/06_confirmation.md) · [roster and performance](reports/05_roster.md). Two independent Chromium contexts were used on one computer. Actual phone hardware, physical gamepads and cross-engine synchronization remain unverified.

## Where to continue

1. Check the running RemoteLLM project list. Its config includes krinikovirus and the installed API loaded the entry on an isolated port. The working service still had two active chats at 01:45. A one-shot PM2 job krinikovirus-load-once checks for 21 seconds of idle time, then reloads and verifies the entry. Check .work/register.log and the live projects API. Do not interrupt ongoing turns.
2. Resolve [interview 004](interviews/interview_004_survival.md) before treating survival balance as final. Trial: 12 starting viruses, best uninterrupted run of 1–20 in one colony. The other provisional choices are in [plan 04](plans/04_roster.md).
3. Recheck a real remote friend match and latency. Run npm test, npm run build, npm run browser, node tests/brief-browser.mjs and node tests/roster-browser.mjs. For a live room use node tests/online-browser.mjs --public. For publication follow [the developer guide](tools/README.md).
4. Verify performance on target hardware at high populations. The synthetic four-colony limit reached approximately 30 fps in headless Chromium. Monitor update drift between already-open browser tabs. The KAIF installation report is local to this repository. No separate issue was sent upstream.

KNOWLEDGE: A room must wait at tick zero until every connected device confirms. The shared clock and independent device check are documented in PROJECT_ARCHITECTURE_INTERNAL_MAP.md, EXPERIENCE.md and reports/06_confirmation.md.
