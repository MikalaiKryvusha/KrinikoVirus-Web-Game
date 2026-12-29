# Research 16 — Reading a match after the last tick

> **Created:** 2026-12-29
> **Parent:** [2.1.0 results](../design/flow-map/screens/results.webp)
> **Status:** [B selected](../interviews/interview_008_results.md) for 2.2.0 on 2026-12-29 14:00 +03:00.
> **Outbound:** [Implementation and checks](../plans/17_results.md).

[OWNER] 2026-12-29 13:38 +03:00. «Сохнанить красоту, понятность, локоничность этого экрана, но попробовать добавить доп метрики и фичи. Модет модальные окна, вкладки, поп-апы подсказки (i). Давай разведку в интернете, а потом концепцию макет наш с вариантами в куипс, обсудим» <!-- attribution-ok: current chat, 2026-12-29 13:38 +03:00 -->

## Evidence

| Game | What the source establishes | Design implication for Krinik-O-Virus |
|---|---|---|
| Warcraft III | [OpenWarcraft3, Score Screen](https://corepunch.github.io/open-realm/games/warcraft-3/score-screen/) documents the overview, units, heroes and resources pages, including largest army. This is a third-party technical reconstruction. | Keep one winning score for the team. Show a colony's peak and time separately. |
| StarCraft | [Screenshot of the original mission results, figure 4.9, p. 57](https://pauldowling.me/studentswork/sunnen_diss.pdf#page=57) shows the overview with player rows, category bars and a total. Units, structures and resources have separate tabs. | Keep participant colours and ordering stable on every view. Reserve the strongest number for the actual victory condition. |
| StarCraft II | [Blizzard, patch 2.0.11](https://news.blizzard.com/en-gb/article/10580510/starcraft-ii-2-0-11-patch-notes) specifies Army Value as the initial view of the Graphs tab. [Replay guide](https://news.blizzard.com/en-gb/article/9975972/press-the-replay-button) covers examining the match afterwards. | Default to population. Let a player inspect any second on the plot. A chart cursor can explain a change without implementing a replay player. |
| Command & Conquer: Generals | [EA's score screen](https://github.com/electronicarts/CnC_Generals_Zero_Hour/blob/main/Generals/Code/GameEngine/Source/GameClient/GUI/GUICallbacks/Menus/ScoreScreen.cpp#L2231-L2285) separates built, lost, destroyed and income figures. [Lines 1935–1939](https://github.com/electronicarts/CnC_Generals_Zero_Hour/blob/main/Generals/Code/GameEngine/Source/GameClient/GUI/GUICallbacks/Menus/ScoreScreen.cpp#L1935-L1939) aggregate side totals. | Tell births, losses and kills apart. Starvation also reduces a colony's population. Do not equate one's losses with enemy kills. |
| Age of Empires II DE | [World’s Edge, update 50292](https://www.ageofempires.com/news/aoe2de-update-50292/) groups allies in the aftermath timeline. | Keep the team pairing when exploring individual colonies. Team score has its own series. |
| Age of Empires IV | [Season Nine preview](https://www.ageofempires.com/news/age-of-empires-iv-season-nine-update-preview-12-0-1974/) describes additional post-game graphs. | Switch one chart between metrics. Mixing points and colony sizes on a shared vertical axis obscures both. |

## Baseline and boundaries

[AI] [W3C guidance on content on hover or focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus) motivates a dismissible explanation which remains open while being read. Provide a tappable control and Escape, and keep the values in the chart legend so a tooltip never covers a curve.

[AI] In web/main.js, scoreboard() serves pause and final results. It sorts winning teams first, shows the crown and highlights their shared score. In web/match.js, count, born, kills and teamScores are available at the finish. There is no series of population values for a past match. Use a completed real match from the KUIPS results scene, in an isolated design harness. Keep the current rematch and return actions in sight. The production pause screen, simulation, room protocol and saved data stay unchanged.

[AI] Compare a compact summary with one detail button, tabbed results and a split view with a chart visible immediately. Graphs should expose values on touch and keyboard as well as a mouse. The info control explains a formula in place. Use exact tick extrema and event times. Store the initial and final samples even for a short match. An isolated sample every second cannot prove the true peak. Team points should never be summed once per ally.

[AI] The existing KUIPS fixture ends at tick 6328, 100–48. At 0:45 team 1 has 147 + 77 living viruses and team 2 has 12 + 5. Yet team 2 leads 21–15. Use this same position in every proposal to compare the meaning of the two curves. Keep the cursor when changing metrics. In a release use the end of the actual match as the initial position.

[AI] For implementation after approval, collect integer series locally once per second and the last partial second, retain tick-level maxima and events separately, and rebuild after a room rewind. At ten minutes, counts alone for four colonies take 4 × 601 × 2 = 4,808 bytes as unsigned 16-bit integers. Other series, events and object overhead are extra. Objective races can outlast timed modes. Compact older samples or grow the buffer for those races. No extra network traffic is needed. A draw, a dead colony and online games without a rematch need dedicated checks before production.
