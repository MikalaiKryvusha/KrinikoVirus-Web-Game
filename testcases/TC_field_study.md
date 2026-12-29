# Field study · #37

Basis for the proposal only: [tablet feedback](../bugs/49_backdrop_seam.md#tablet-feedback-and-design-follow-up). Goal: restore visible patterns without obscuring flags, colonies or growth sites. The design decision belongs to the owner.

- [x] Smoke. Open the private HTTPS preview at 1280×800. Select each new field and both references. Only the background should change for a given scene.
- [x] Compare the old and current shaders. A new pattern must compile, cover the full frame without a straight step across it, and have a wider luminance range than the current one. Check percentiles, row and column jumps, then inspect the images.
- [x] Exercise the two match captures and the empty field. Inspect the HUD, flags and swarms. Keep music silent. Load the complete preview without network dependencies.
- [x] Exercise touch, keyboard, full view, a return to the grid and a rotation. Look for clipping at 390×844, 844×390 and 1280×800. Compare the private copy byte for byte with the local page.
- [x] Check the separate KUIPS sheet and confirm no change to web/. Record emulation separately from physical device feedback.

[Results and measurement limits](reports/2026-12-29_fields.md)
