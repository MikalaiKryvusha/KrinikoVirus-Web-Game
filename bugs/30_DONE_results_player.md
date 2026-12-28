# Bug 30 — Results keep the player visible indefinitely

[AI] S2 · 2026-12-28 19:57 +03:00 · 1.5.0 (99). [Request](../GOAL.md).

Finish a round. Leave the music widget untouched, then open it and wait again. Expect it to fold after three seconds of inactivity and disappear after six. The results branch suppresses the hide timer. A stationary mouse can also prevent the timer from being scheduled. Check compact, expanded, paused and reopened states in [the results driver](../tests/results-browser.mjs).

## DONE · 2026-12-28 20:12 +03:00

Hygiene: 106 checks passed on build 104. TWINS: searched for the results exception and hover latch in web/music.js. Removed both and the compact-only dismissal on Escape and M.

Functional run: `node tests/results-browser.mjs` timed out on the hidden state on build 99. On 104 the player hid on the draw and team results screens, the music continued and M reopened the controls. Both gamepad rating cases reached a rematch.

## Decisions made without the owner

[AI] Keep the existing three- and six-second delays. Reset the timers on actual pointer movement.
