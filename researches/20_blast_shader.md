# Research 20 — A fading cloud and missing fire on narrow integer hardware

> **Created:** 2026-12-30
> **Parent:** [Blast effects](../plans/21_blast_effects.md)
> **Status:** Investigated 2026-12-30 10:03 +03:00
> **Outbound:** —

[AI] [GLSL ES 3.00 §§4.5.1–4.5.4](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf#page=60) permits a 16-bit unsigned integer for mediump. This is the fragment default even after setting float precision. highp int covers signed and unsigned scalars and vectors with 32 bits.

Both web/blast.js and web/paint.js expect 32 bits in the integer noise sample. The final conversion keeps the top 24 bits. Even if every earlier operation succeeded, storing the result in 16 bits would bound the output by 255/16777215, almost zero. Truncating only this last value in a local replay removed the flames on map 18. This is a portability defect, not an identification of the owner's hardware. The comparison generator in design/fields/render.mjs already asks for highp int.

[AI] [W3C simple alpha compositing §5.1](https://www.w3.org/TR/compositing-1/#simplealphacompositing) gives the premultiplied form of source over. The cloud colour in web/blast.js already contains its coverage. Keep the remaining fraction of the background and add the accumulated colour once. At 25% coverage multiplying that colour a second time reduces its contribution to 6.25%. Additive light is separate.

FORK: raise brightness or correct composition · price of error: clipping the flash and covering the surviving swarm · consulted W3C §5.1. Preserve the existing palette and opacity curve and check cooling on the actual field.
