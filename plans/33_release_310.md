# Plan 33 — Krinik-O-Virus 3.1.0

AUTH: [OWNER] 2026-12-30 12:57 +03:00. «Релизим 3.1.0» <!-- attribution-ok: current chat, 2026-12-30 12:57 +03:00 -->

Goal. Publish the tested game with matching browser and offline builds, a benchmark under Settings, an optional installation button and three new battle recordings. Use the existing neutral release title. Keep all submitted reports private.

1. Prepare a clean fast-forward from the public tip. Compare the candidate web tree with the tested build. Exclude private traces and local infrastructure.
2. Check both README sections, localized site metadata, the KUIPS sheet and the [release notes](../releases/3.1.0.md).
3. Rebuild, exercise the game, compare the standalone file with a rebuild from the commit, and verify a local room.
4. Publish one HTML file, the release tag and the web subtree. Check a public room, the actual download, the release page and both play links.

Risks. Avoid mixed client versions, unauthorized report reads and a broken offline launch. Verify matching client build identifiers and the no-send path without a network. Keep the existing room service.
