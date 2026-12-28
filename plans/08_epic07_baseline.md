# Plan 08 — 1.2.0 phase A, inventory and baseline

> **Created:** 2026-12-28
> **Parent:** [Plan 07, phase A](07_EPIC_120.md#фазы)
> **Status:** Phase A complete. [Observations](../testcases/TC_120.md) and [report](../testcases/reports/2026-12-28_120.md).
> **Outbound:** Record observed status and test boundaries in [epic #1](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/issues/1) when reporting is authorized.

## Goal and acceptance

Protect the working prototype. Establish an evidence-based starting point for issues #2–16. Exit when each item has a file inventory, a current observation or a named missing check, and the next phase can be planned without guessing. The old release is 1.1.0 (42). The prototype is not a verified build.

## Steps

- [x] 07/A «Сохранить незакоммиченные правки». Read `git status --short` and `git diff --stat`. Check the untracked paths in STATUS. The local patch .work/120-pre-handoff.patch covers tracked edits only. Verify each new recording against the existing local upload library. Keep private routes and metadata out of the public tree.
- [x] 07/A «Сравнить черновик с 1.1.0 (42)». Read issues #2–16, inspect the changes from 41e2107 and the two project maps. Separate already observed prototypes from targets. Compare public and private catalogues, AI imports, timer and room request fields.
- [x] 07/A «воспроизводимыми командами». Run `npm run build`, `npm test`, `npm run browser`, `node tests/launch.mjs`, `node tests/music-browser.mjs`, `node tests/music-room.mjs`, `node tests/brief-browser.mjs`, `node tests/boost-browser.mjs --capture`, `node tests/interface-browser.mjs --capture`, `node tests/locales-browser.mjs --capture`, `node tests/roster-browser.mjs` and `node tests/online-browser.mjs --local --boosts`. Repeat the last without boosts. Record failing cases first. Use `node .kaif/hooks/test-after-code.mjs --status` with run reports for modules loaded indirectly.
- [x] 07/A «перечень проверенных и неподтверждённых изменений». Run `node tests/ai-study.mjs 10` and read its sampling logic. The draft lacks a complete boosted study. Add the paired experiment to the next phase. Include timing, volume, interaction and display checks missing from the current browser suites.
- [x] 07/A «Выход». Write the baseline report and next operational plan. Preserve the owner's screen decisions and distinguish provisional tuning. Keep separate records for static checks and playable runs.
