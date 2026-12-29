# Bug 49 — A hard horizontal edge in the battle backdrop on the owner's tablet

Severity: S3 · 2026-12-28 23:20 +03:00 · 1.6.1 (130) · Fixing: this session.

[AI] Found in the owner's 23:13 screenshot (2560×1600) while examining [bug 48](48_DONE_field_stretch.md). A dark band ends in a straight line at half height, with torn silhouettes above it. Desktop Chromium shows a continuous nebula for the same seed.

[OWNER] 2026-12-28 23:37 +03:00 «Заметил на фоне игрового поля неприятную область с почти резкой прямой горизонтальной кромкой - некрасиво. Исправить.» <!-- attribution-ok: current chat, 2026-12-28 23:37 +03:00 -->

## Cause

The noise in `liquid()` hashes lattice points with `fract(sin(dot(p,k))*4342.73)`. Neighbouring cells must get identical values for a shared corner. A GPU may evaluate `sin` and the reordered `dot` with a different rounding per call site, and the multiplier turns that into another value. The lattice then tears along cell borders. Not reproduced here, no such GPU is available. The conclusion rests on the screenshot and the shader code.

## Fix

Hash the integer lattice coordinates with unsigned arithmetic, which GLSL ES 3.00 defines exactly on every device. The palette and the scale of the clouds stay the same, their arrangement changes.

## Acceptance

The shader compiles, the backdrop has no straight edges in Chromium, and its average colour stays close to the previous one. The owner confirms on the tablet.

## Tablet feedback and design follow-up

[OWNER] 2026-12-29 10:55 +03:00. «Задачу 37 я проверил. Поле стало скучным тёмным... Раньше были более красивые узоры на поле. Пока я занимаюсь музыкой, попробуй проработать варианты красивого фона поля игрового.» <!-- attribution-ok: current chat, 2026-12-29 10:55 +03:00 -->

[AI] Compare the previous pattern, the 2.0.0 baseline and new proposals in the same battle. Keep the integer lattice for the proposals. No explicit verdict on the horizontal edge yet. Leave issue 37 open.
