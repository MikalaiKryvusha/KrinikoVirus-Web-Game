# Plan 20 — Shared controls, white flag and golden light

> **Created:** 2026-12-29
> **Parent:** [Results](17_results.md) · [Shared component rule](../HOUSE_RULES.md#project-conventions)
> **Status:** Implemented for the next version, not published · 2026-12-29
> **Outbound:** None yet. The next release collects it together with [plan 21](21_blast_effects.md).

[OWNER] 2026-12-29 17:37 +03:00. «Есть проблема с скрол баром на событиях в итогах раунда - перекрывает карточки событий. И форма поп-апа не такая, как в музыке, ты словно переизобрёл элемент, и нет плавной анимации появления поп-апа. Нужно использовать DRY» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 17:41. «бот поставил флаг ровно в тот же пиксель, где стоит белый флаг» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 17:44. «Лучи белого флага хочется сделать красивее. Чтобы они чуть-чуть переливались силой свечения» · «Контейнеры шкал очков в верхнем HUD внутри игры словно совсем не имеют радиусов на углах» · 17:48. «иконку режима нужно рисовать не скучным серым, а так же, как на экране выбора режимов» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 17:50–17:52. «Свет у Королевы тоже таким же улучшенным шейдером» · «Лучи короче, длиннее, ярче, тусклее, пусть медленно меняют яркость, длину, переливаются» · «И мягче чуть-чуть» · «Уже слишком мягкие» · «Вот хорошо» · «чтобы не было резкого круга на границе света» · «Как мягко лучи увести в прозрачность погугли» <!-- attribution-ok: current chat, 2026-12-29 -->

**Goal.** Every screen uses the same scroll rail and information hint. The white flag obeys the pole rule. The golden light looks alive and has no rim.

**Acceptance.**
1. No native scroll bar on any screen. The rail never covers a row. Both hints have equal computed styles and the same fade. [Bug 63](../bugs/63_DONE_results_controls.md).
2. No pole within five units of a free white flag, whether planted, dragged, set by a bot or after a drop. [Bug 64](../bugs/64_DONE_white_pole.md).
3. Score plates have the width and round shape of the team card. Mode symbols keep their colour in the list, on the setup screen and in the briefing.
4. Each of eleven rays changes its length and brightness on its own, in 5–16 s. The light fades to zero without a visible contour, also at eightfold amplification.

- [x] Shared web/controls.js, score plates, mode colours.
- [x] White flag in freeSpot() and after a drop.
- [x] New aura sheet for the flag and the Queen, the same curve in the plain fallback.
- [x] [Checks](../testcases/reports/2026-12-29_interface_light.md).

## How the light fades

[AI] smoothstep has a bend in its second derivative at the end, the quintic curve does not ([Quilez](https://iquilezles.org/articles/smoothsteps), [Larsen](https://larsenwork.com/easing-gradients)). On a dark field the last steps of eight bits also draw a contour, so [noise is added while the shader still has full precision](https://www.anisopteragames.com/how-to-fix-color-banding-with-dithering/). Clear pixels stay clear.

## Decisions made without the owner

[AI] The briefing takes the mode colours too. The first line of the hint is mint on both screens. The colony details, the table of the report and the boost description scroll on the shared rail when a window is very low. A white flag dropped at a pole shifts by five units, the pickup radius is sixteen.
