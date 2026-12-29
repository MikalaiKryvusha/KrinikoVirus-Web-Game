# Plan 21 — BioBomb, Push and the looks of carried boosts

> **Created:** 2026-12-29
> **Parent:** [Boosts](05_boosts.md)
> **Status:** Blasts implemented for the next version, not published. Carried boosts wait for the owner's choice · 2026-12-29
> **Outbound:** None yet, see [plan 20](20_interface_light.md).

[OWNER] 2026-12-29 17:57 +03:00. «Идея для импрувмента: взрыв БиоБомбы должен чуть-чуть трясти экран и иметь красивые VFX шейдеры взрыва биобомбы, ударной волны, коротая далеко визуально на всё поле почти разлетается. Похожим образом делаем эффект толчка, но там делаем упор на визуальный эффект сильной ударной волны с визуальным искривлением пространства при её распространении. И радиус Толчка нужно сделать больше, чем у биобомбы, так как у Толчка это главный эффект» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 18:03. «И немножко не хватает визуальных эффектов для всех носимых колонией бустов. Красиво смотрится щит, берсерк. Нужно бы придумать какие-то простенькие эффекты для других бустов. Макетируем, обсуждаем. Покажешь мне идеи» <!-- attribution-ok: current chat, 2026-12-29 -->

[OWNER] 18:41. «Поднятие толчка и биобомбы не должны показывать бусты внизу слева на панели действующих бустов» <!-- attribution-ok: current chat, 2026-12-29 -->

**Goal.** A blast is an event that the whole field feels. A colony shows which boosts it carries.

## Blasts

- [x] web/blast.js passes the finished frame once more through one shader while a blast lasts, 1.8 s for the bomb and 1.4 s for the Push. Outside a blast it costs nothing.
- [x] BioBomb. Torn fire within the deadly 120 units, green mist, spores, a warm front that crosses almost the whole field, a jolt of six units that is gone in half a second.
- [x] Push. Three waves of glass bend the picture, a light from the upper left shows their shape. The jolt is half as strong.
- [x] The Push works within 180 units, 120 before. The bomb keeps 120. Computer players count the rivals within the right radius.
- [x] Viruses slide with the front for a third of a second. The rules still move them at once.
- [x] Reduced motion and browsers without WebGL 2 keep the plain rings.
- [x] Instant pickups take no place on the panel of carried boosts.
- [x] `node design/blasts/record.mjs` films both blasts from real matches at 60 fps.

[Checks](../testcases/reports/2026-12-29_blast.md).

## Carried boosts

- [x] Two ideas each for Rush, Reserve, Fertility, Budding and Biophobia on the real sprites and movement, `node design/auras/build.mjs`. The shield and Berserk stay as they are.
- [ ] Implement the choice of the owner.

## Decisions made without the owner

[AI] 180 units for the Push, half as far again as the bomb. The strength at the centre stays at 60 units. The shader is compiled at the briefing, so the first pickup causes no pause.
