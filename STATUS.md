# Krinik-O-Virus — Current status

[AI] 2026-12-28 14:07 +03:00. [Play 1.1.0 (42)](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang=ru). GitHub Pages d8bd343 serves the web tree from 57f617e. Room service version 4 is live. Both public matches and all six tracks passed the browser checks. No autonomous run, tag or GitHub Release.

## Current build

- [Build and controls](tools/README.md) · [Goals](GOAL.md) · [File map](PROJECT_STRUCTURE_EXTERNAL_MAP.md) · [Rules](HOUSE_RULES.md).
- Play one of five modes with two to four colonies. Harvest allows five minutes. Nearby opposing viruses approach and fight. An ordinary pair dies together. A concentrated column can [break through at a cost](testcases/reports/2026-12-28_front.md).
- Nine optional [boosts](plans/05_boosts.md#110) with bottom-left countdown rings. Timed boosts last 20 seconds and stack time. Push and BioBomb are instant. The host chooses the setting. Room creation and join compare source stamps.
- Seven illustrated help topics, a scrolling boost grid, layered menu and an Author card in all 15 languages. See the [KUIPS sheet](design/flow-map.html) and [1.1.0 checks](testcases/reports/2026-12-28_110.md).
- Keep the private music upload page separate. Only the six selected tracks belong to the game. The public website consists of web/ alone. Service code is in rooms/worker.mjs.

## Where to continue

[OWNER] 2026-12-28 14:31 +03:00 · «по фичам заводи issues в гитхаб на версию 1.2.0, и в новом чате реализуем и тестируем это всё, и "полируем" плейтестами твоими для версии 1.2.0». The prior review order covered this thread. The transfer to the new Full Auto chat was explicitly requested.

1. Read [epic #1](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/1), [all 15 tasks](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/milestone/1), [the local plan](plans/07_EPIC_120.md) and [phase A](plans/08_epic07_baseline.md). The new RemoteLLM chat “Krinik-O-Virus 1.2.0 — реализация и плейтесты” started work on 2026-12-28 14:36 +03:00.
2. Keep the uncommitted prototype in this working tree. Start with `git status --short`, `git diff --stat` and the untracked files. On handoff this included web/boostrules.js, tests/ai-study.mjs, tests/personality.test.mjs, researches/07_music_fades.md, researches/08_immunity.md and two user-supplied MP3s. The edited README and GOAL are drafts. No code for 1.2.0 was pushed by this session.
3. Build 45 predates the last AI edits. The old working set passed 74 checks, browser trials for 1 and 10 minute rooms, all 15 locales and the boost walkthrough. The final AI change only received a focused Node run. Rebuild and recheck all paths including offline inlining, effects, practice matches, UI layout and network replay. Do not treat the prototype as a release candidate yet.
4. The 25-pair study used 10 seeds each, 30 seconds per game without boosts. Run it again with and without boosts, including forced situations for a free item, an active friendly effect and an enemy effect. Observe real battles. Test actual gain ramps on the menu, all results, rematch and return, not just track titles. Check the three scroll gutters against the owner screenshots. Regenerate KUIPS, align all docs and repeat strict independent review before a code commit.
5. The 14:31 KAIF test hook listed 22 files, including inherited module entries. See the [phase checklist](plans/08_epic07_baseline.md). Full build, browser acceptance, final review and publishing of 1.2.0 were deliberately deferred to the next chat. Existing balance interviews 004 and 006 remain open. No tag or GitHub Release requested.

KNOWLEDGE: [Planning evidence](researches/09_release_120.md) separates experiments from decisions. The live game and compatible relay are still 1.1.0 at handoff. The local private room reads dist/room.html, which may contain a newer draft.
