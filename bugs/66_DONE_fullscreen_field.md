# Bug 66 — Fullscreen leaves strips above and below the field

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 (217)
**Fixing:** this session · follows [bug 48](48_DONE_field_stretch.md)

[OWNER] 2026-12-29 18:14 +03:00. «Все еще существуют какие-то непонятные проблемы с разворотом игры на весь экран. Иногда она на весь экран разворачивается и все поле на весь экран делает, а иногда оставляет поле меньше» <!-- attribution-ok: current chat, 2026-12-29 -->

## Goal and acceptance

The field fills the screen after any change of its shape, before and during a match, with one scale on both axes.

## Symptom and reproduction

Start a local match in the browser window, then press fullscreen. The field keeps the wide shape of the window. Fullscreen before START fills the screen, hence «иногда».

## Root cause and fix

INTENT: bug 48 fixed the stretched picture by freezing the shape of the field at START; the owner expects a full screen every time; both hold if the field itself changes shape.

reshapeField() in web/match.js moves every object to the same relative place on a field of the same area. Sizes, speeds and rule distances stay. The result depends on the new shape alone, so any number of switches adds up to nothing. Plans of computer players forget places and keep feelings.

A room keeps the field of its host and still shows margins on a screen of another shape, since both sides replay one simulation.

TWINS: searched for stored coordinates in web/match.js — units, flags, sites, pickups, effects, death marks, zones, white flag, DNA, plans, controller cursors. All move.

Hygiene: tests/reshape.test.mjs, seven modes.
Functional run: `node tests/viewport-browser.mjs` presses the real fullscreen button and walks eight shapes.

## ✅ STATUS: DONE · 2026-12-29 +03:00
