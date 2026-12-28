# Research 06 — Main menu depth

> **Created:** 2026-12-28
> **Parent:** [Public game](../plans/03_public_play.md)
> **Status:** Reference pass for menu animation
> **Outbound:** —

[OWNER] 2026-12-28 13:30 +03:00 · «Нужно чуть-чуть наполнить, не пёстро, чтобы главные UI элементы оставались различимы». [AI] Dim cells and tinted light in the upper and lower middle, with a darker area under the title and actions.

[OWNER] 2026-12-28 13:28 +03:00 · «И главное меню нужно оживить немного, сделать слои, чтобы там чуть больше всё двигалось.» The space backdrop in Space Rangers 2 is a mood reference. Its internal implementation was not verified.

[Godot parallax](https://docs.godotengine.org/en/stable/tutorials/2d/2d_parallax.html) describes relative travel per depth. [Canvas layers](https://docs.godotengine.org/en/stable/tutorials/2d/canvas_layers.html) separate stationary controls. [MDN canvas optimisation](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas) covers caching repeated graphics offscreen.

Use the existing texture, rendered colony sprites and a separate menu clock. Cache the distant field and let particles and foreground viruses travel at different rates. Check motion at both edges, stationary controls, reduced motion, rotation and a paused match.
