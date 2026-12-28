# Bug 39 — Recalling a hidden player changes its size on entry

[AI] S2 · 2026-12-28 20:53 +03:00 · 1.5.0 (112). Fixing this session.

On an 844 × 390 field wait for the record to hide and press M. The first visible frame jumped from width 175.5 to 390 px at x −197.5. Expect a compact return at constant size, followed by expansion on the next explicit input. Check keyboard, touch and the shared gamepad path.

## DONE · 2026-12-28 20:55 +03:00

Hygiene: TWINS: both keyboard and controller call the same reveal function. The results and rotated input checks now confirm a compact recall followed by explicit expansion.

Functional run: `node .work/review150_6.mjs` measured width 175.5, height 48.6 and y 6 in the last hidden frame and all six sampled frames after recall. The first visible frame stayed completely offscreen at x −197.5.

## Decisions made without the owner

[AI] Use M or the controller's music button to recall, then use the same control again to expand. A tap still opens the visible card.
