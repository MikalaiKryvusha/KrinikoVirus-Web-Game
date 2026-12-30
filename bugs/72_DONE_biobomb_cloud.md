# Bug 72 — The BioBomb loses its cloud as the fire cools

**Status:** ✅ DONE · **Severity:** S2 · **Fixing:** this session
**Build:** 3.0.0 (321) · **Environment:** Windows, local browser game · **Evidence:** [run](../testcases/reports/2026-12-30_biobomb.md)

[OWNER] 2026-12-30 09:55 +03:00 «Выполняем ревью игры. Ищем и чиним баго. Мне показалось, что у биобомбы сломан визуальных эффекто» <!-- attribution-ok: current chat, opening message -->

## Goal and acceptance

Restore the visible cooling phase of the [approved blast](../plans/21_blast_effects.md). Maintain the rules, shake, warm front, Push and both simple paths. Check the visible field during fire, cooling and after expiry in Chromium and WebKit. [Cases](../testcases/TC_biobomb.md).

## Description

The previous review saw sparks but almost no green cloud. The travelling front can still pass the original check.

## Steps to reproduce

1. Start a Last Colony match with boosts enabled and let the computer players compete.
2. Watch a colony collect the BioBomb.
3. Follow the centre after the flash until the shock front fades.

## Expected result

Fire gives way to translucent green mist with spores. The field clears as the blast ends.

## Actual result

321 showed the front at 180 to 380 units. Fire covered 63% of the test patch at 0.2 s. Mist covered 0% at 0.67 s. The colour was premultiplied and then multiplied by opacity again. [Analysis](../researches/20_blast_shader.md).

## Plan · 2026-12-30 09:59 +03:00

INTENT: the shader dims the cloud twice and can lose its fire with narrow integers. The check and plan 21 expect fire, green mist and spores above the field.

- [x] Replay a pickup and measure the cloud on the finished field. Check the shader and the fallback separately.
- [x] Prove the browser check fails on 321. Correct the cloud blending in web/blast.js.
- [x] Replay the same events, compare frames and run the surrounding suites.

Risks in order of impact are losing the entire shader, obscuring survivors, and leaving colour after expiry. Check the actual canvas, partial opacity and the settled frame. EXP-0037 calls for a real match, EXP-0035 for a check that distinguishes a shader from its fallback, EXP-0046 for a cold first pickup.

## Decisions made without the owner

[AI] Fixing composition alone left the cloud almost gone when the fire cooled. Keep the existing colour and peak opacity. Let the mist peak at 0.55 s and finish at 1.45 s within the 1.8 s blast.

## ✅ STATUS: DONE (2026-12-30 10:12 +03:00)

Hygiene: build 323. TWINS: searched for double coverage via mix, premultiplied outputs and blend functions. No other double application in web/.

Functional run: the green sample went from 0% to 39% in Chromium. WebKit showed 49%. Three real pickups kept identical losses.
