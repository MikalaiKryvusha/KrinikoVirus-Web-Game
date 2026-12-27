# Music player and private upload

28 December 2026. Node 24, Chromium 149, Windows. The source reference is recorded in plan 02. The KUIPS export contains eleven screens, eight components and eight links. The layout check found no defects. Captures used synthetic silence and example titles.

## Player

- The small card opened at x=14, y=12 on an 844×390 viewport and measured 195×54 CSS pixels. The expanded plate clears the central HUD. A compact disc remains after the timeout. The same note appears in the lower left of the disc in all three sizes. A rotated-stage browser test checks this in the disc's own coordinate system.
- The standalone, rotated touch and desktop suites verified first-touch expansion, hover, pause and resume, skip, automatic advance, rating persistence, volume, zero exclusion, bad-source recovery and a simulated stream failure. The original interaction suite still passes. The 19 unit and command tests include equal eligibility of the menu theme at battle start.
- In the owner edition all three supplied MP3s opened and the playback clock advanced. Observed the menu theme, a battle starting on the same song, a battle starting on another song, manual skips to all three titles and a return to the menu. A browser can require a gesture for the first sound. Actual phone hardware and listening quality were not assessed.

## Private service

- The owner service serves original bytes from local application data and identifies the local Tailscale owner. Tested the HTTPS page at 390×844, selection of multiple files, playback of the uploaded sample, duplicate detection and rejection of a malformed WAV. Only the known test fixture was removed.
- The isolated room test used two silent WAVs to verify owner and origin checks, bad input recovery, deduplication, server restart, byte ranges including 416, and natural playback completion into a new composition. No audio, account identifiers or private addresses are included in Git.
- Review found that an interrupted stream needed error handling, that reopening could reset zero ratings, that a focused button lost space to game pause, and that refresh rebuilt the upload previews. The fixes bound retries, preserve ratings, defer space to controls and add only missing preview rows. Original playback position survives list updates. The private page and the portable game have separate input sources. The public file can play local audio selected by the player.
