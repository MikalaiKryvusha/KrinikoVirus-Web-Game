# Bug 47 — Silence after the results theme ends

Severity: S2 · 2026-12-28 23:07 +03:00 · Fixing this session.

[AI] [Owner report](../GOAL.md). The single results recording should repeat on the scoreboard. The old transition calls next() in the last second of playback, replacing the audio element. Test a browser that denies a second play request without a gesture. Use the actual recording and seek into its final second twice. Expect the same element to wrap and advance, one audible voice, no player recall, and working user pause, exclusion and scene transitions.
