# Research 17 — Display cadence and a fixed simulation clock

> **Created:** 2026-12-29
> **Parent:** [Foundation](../plans/01_foundation.md) · [render target](../plans/18_render_rate.md)
> **Status:** 2026-12-29 15:12 +03:00 · implementation reference
> **Outbound:** —

[AI] [MDN on requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) describes callbacks paced by the browser before redraw, timestamped in milliseconds and usually suspended in the background. [WebKit's low-power example](https://bugs.webkit.org/show_bug.cgi?id=215745) shows that the cadence can be limited by power policy. Estimate the available rate from the visible callback timestamps. Keep explicit choices independent of this estimate. A 120 target can only use the callbacks supplied by the device.

[AI] [Fiedler on fixed steps](https://gafferongames.com/post/fix_your_timestep/) describes consuming elapsed time in constant increments and interpolating the view between states. In 2.2.0 (201) web/main.js already drives STEP at 1/60 s and web/network.js replays server ticks. The menu alone limits its paints to about 30. A gate around the entire frame function would also slow input sampling and room catch-up. Gate only recurring paint work. Preserve direct repaint on resize and scene boundaries. Use a fractional deadline, dropping missed frames without a burst. For 120, smooth motion between consecutive observed positions without writing simulation state. Keep effects and pause tied to the simulation. See EXP-0027 on checking elapsed game time independently of rendered frames.
