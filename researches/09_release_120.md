# Research 09 — Krinik-O-Virus 1.2.0

> **Created:** 2026-12-28
> **Parent:** [Master plan](../MASTER_PLAN.md) · Readable battles, Playing together and Ways to win
> **Status:** Planning evidence at 2026-12-28 14:32 +03:00. No acceptance of the prototype.
> **Outbound:** [Milestone 1.2.0](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/milestone/1)

## Requirements and boundary

[OWNER] 2026-12-28 14:31 +03:00 · «Это эпик планирование». «по фичам заводи issues в гитхаб на версию 1.2.0, и в новом чате реализуем и тестируем это всё, и "полируем" плейтестами твоими для версии 1.2.0».

[OWNER] 14:23 · «Переправерить все комбинации Характер-Интеллект ИИ, чтобы они работали согласованно и действительно меняли ощутимо поведение компьютерного ИИ.» 14:27 · «Ии умные теперь должны "знать" о бустах, и учитывать их в своей стратегии, тактике и операции.» 14:28 · «Глупые ИИ знают тоже, но слабо и плохо это планируют и учитывают». 14:29 · «Характеры тоже должны по-разному влиять на поведение ИИ относительно и бустов на карте, и своих действующих бустов, и бустов, действующих у соперника.»

The other requests cover the music for each screen, player controls, scrolling, timed games, combat balance and legibility. The milestone separates them by observable player action. The scope spans the client, deterministic engine, command surface, room relay, 15 catalogues and distribution. The project is already live.

## Evidence and implications

- [Dual-Utility Reasoning](https://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter03_Dual-Utility_Reasoning.pdf) evaluates actions against the current situation. [Choosing Effective Utility-Based Considerations](https://www.gameaipro.com/GameAIPro3/GameAIPro3_Chapter13_Choosing_Effective_Utility-Based_Considerations.pdf) discusses inspecting response curves as inputs vary. Compare one changed factor per pair. Keep the two axes independent. A faster decision loop alone cannot demonstrate better planning. A higher kill count alone cannot demonstrate personality.
- [MDN playback](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play) and [MDN volume](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/volume) cover restrictions on starting and adjusting streams. Exercise the transition after an actual game ends, including a blocked initial play, rapid retries and a paused player. See the [audio source notes](07_music_fades.md).
- [W3C flash guidance](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html) motivates a slow change in opacity and a steady alternative for reduced motion. Check the five-second boundary in simulation time. [Immunity reference](08_immunity.md) documents the intended transparency and outline. Use the game's own graphics.
- [GitHub Pages](https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/) and [the last report](../testcases/reports/2026-12-28_110.md) establish the reference build 1.1.0 (42). The relay compares source stamps. Publish matching code only after local trials. Preserve the private music library and exercise fresh and repeated invitations. EXP-0003 compares clocks and state, EXP-0006 excludes dead units, EXP-0008 prevents duplicate hits, EXP-0009 covers held input.
- The local 1.2.0 draft reached build 45 before the last AI edits. Initial browser runs exercised the two new files offline, the timer, the HUD and nested lists. The first AI study used ten identical seeds per pair, thirty seconds each. At level 1 four temperaments initially chose direct attacks in about 3% of decisions. In the later sample the extremes differed, but the figures did not include boost decisions. The last AI changes and shared constants postdate those trials. The current build stamp and HTML must be regenerated in the next session.

## Open decisions

[AI] Treat a one-second fade, the 20% Berserk roll, 2–4 and 14–22 second waits, AI weights and per-mode storage as trial values. The user set the timer range and default, five-second warning, sphere shape and music roles. Keep these fixed. Use playtests before deciding the remaining tuning. No additional product decision currently blocks the next phase.
