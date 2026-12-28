# Bug 34 — Music hint highlight persists after touch

[AI] S2 · 2026-12-28 20:30 +03:00 · 1.5.0 (107). Fixing this session.

Open Music and tap the information button twice. Expect a circular active background only while the hint is open. The old 18 px corner radius on a 44 px square and a persistent touch hover leave a rounded rectangle active after dismissal. Check the rendered radius and background after opening, closing and reopening with the same button.

## DONE · 2026-12-28 20:39 +03:00

Hygiene: TWINS: searched web/style.css for hover and expanded styles on the music hint. The active fill now depends only on aria-expanded.

Functional run: `node tests/music-settings-browser.mjs` failed the circular highlight check on 107. On 108 it measured equal sides and a 50% radius. The background returned to transparent after tapping the button twice on desktop, touch and rotated offline screens.

## Decisions made without the owner

[AI] Keep the 44 px target and the keyboard focus outline.
