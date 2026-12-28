# Compact player stayed expanded after a tap

[AI] 2026-12-28 · DONE · S2 · Windows 11, Chromium, touch emulation at 390 × 844.

## Repro

Tap the record, pause and resume, give a rating and switch tracks. Wait for the next track and the usual collapse.

## Expected, actual and cause

The card should shrink after three seconds of inactivity and disappear after six during play. It stayed expanded. The pointer trace showed a synthetic mouse entry at the old pointer position during expansion on a touch-only screen. The hover flag disarmed the collapse timer.

## Fix and verification

Accept mouse hover expansion only on devices with hover capability. Keep tap, keyboard and gamepad controls. The expanded player can cover the HUD.

- Hygiene · build 92 and 99 checks passed.
- Functional run · `node tests/music-browser.mjs` reproduced the timeout before the change. The rotated touch run, timers, desktop hover and keyboard checks passed after it. [Objective verification](../testcases/reports/2026-12-28_objectives.md).
