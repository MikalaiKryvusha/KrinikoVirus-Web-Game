# Plan 18 — Target rendering rate in Settings

> **Created:** 2026-12-29
> **Parent:** [Foundation](01_foundation.md) · [research 17](../researches/17_render_rate.md)
> **Status:** [Released in 2.2.0 (217)](../testcases/reports/2026-12-29_220_public.md) · 2026-12-29 16:44 +03:00
> **Outbound:** [Published notes](../releases/2.2.0.md) · [author proofreading](../homeworks/10_release_220_copy.md).

[OWNER] 2026-12-29 15:09 +03:00. «Давай сделаем в настройках выбор целевой частоты кадров рендера. 30, 60, 120 FPS» <!-- attribution-ok: current chat, 2026-12-29 15:09 +03:00 -->
[OWNER] 2026-12-29 15:09 +03:00. «По умолчанию, пусть игра выбирает частоту кадров ближайшую к частоте кадров экрана устройства, на котором её запускают. Затем пусть запоминает настройку, которую сам пользователь устанавливает» <!-- attribution-ok: current chat, 2026-12-29 15:09 +03:00 -->

**Goal.** Match canvas rendering to the available display and respect the player's explicit preference. Maintain simulation timing and control response.

**Acceptance and cases.**
1. Smoke. Open Settings on a fresh profile. Show Auto and the nearest target. Select 30, reload, observe 30. Return to Auto. Verify via tests/fps-browser.mjs.
2. Boundaries. Replay callback traces for slow, 30, 45, 60, 75, 90, 120 and 144 Hz, dropped frames and long gaps. Count draws and compare to the selected target within one frame over a second at steady cadence. Verify 60 physics steps per second and identical outcomes for all targets.
3. Recovery. Check invalid values, denied storage, returning from hidden tabs and a manual choice during detection. Verify both orientations, all 15 languages, keyboard, touch and controller. Verify offline HTML, room and both packages.

INTENT: 201 caps menu drawing at 30 and paints every battle callback. The owner asks for 30, 60 or 120, automatic on launch and remembered after selection.
FORK: gate callback or gate draws · input and timing risk · research 17. [AI] Use the browser cadence. Round measured Hz to compensate timestamp noise and prefer the higher target on equal distance. Auto remains selectable.

- [x] Preview the existing language picker pattern in KUIPS. Check the smallest landscape size.
- [x] Integrate display sampling, preference and frame pacing. Exercise controls and compare simulation, paint cadence and intermediate motion.
- [x] Run independent strict review to a clean round. Build and verify the updated candidate. [Report](../testcases/reports/2026-12-29_fps.md).

## Decisions made without the owner

[AI] Auto is a selectable entry. Estimate from four windows of 25 visible intervals on launch, on visibility changes or when reselecting Auto. Use 60 FPS until the first estimate and the higher target in a tie. Manual rates remain in memory when the browser refuses storage. Limit recurring canvas work, interpolate consecutive virus positions at 120 and keep the simulation on 60 ticks per second.

## Release condition

[OWNER] 2026-12-29 15:29 +03:00. «Выпустим релиз?» «Естественно, после строго ревью всего кода игры» «Независимым ревьювером, не ты» <!-- attribution-ok: current chat, 2026-12-29 15:29 +03:00 -->

[AI] Independent whole-game review before publication, including existing game code. Record separate coverage for rules and AI, rendering and controls, interface and catalogues, audio and network delivery. Recheck fixes independently.
