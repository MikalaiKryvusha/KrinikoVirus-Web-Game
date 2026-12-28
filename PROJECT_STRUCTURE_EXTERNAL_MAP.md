# Krinik-O-Virus — File map

- GOAL.md, MASTER_PLAN.md, STATUS.md and plans/01_foundation.md track the brief and progress.
- web/ holds the standalone playable KUIPS proposal. index.html and style.css define composition, main.js binds inputs, text.js holds copy, match.js handles rules, ai.js evaluates targets and paint.js draws the world.
- web/boostart.js draws the animated pickup, help and countdown icons. tools/portable.mjs inlines the same artwork offline.
- design/flow-map/ holds the KUIPS manifest, images and library. design/flow-map.html is the generated sheet. README.md uses the game's artwork.
- tools/serve.mjs serves web/ only. tools/check.mjs checks the distribution and text. tools/play.mjs exposes a separate session through tools/cli.mjs and tools/mcp.mjs. tests/ covers simulation, browser and command input.
- .kaif/ contains the deployed framework. npm run kaif:check checks it. See KAIF_FRAMEWORK.md and HOUSE_RULES.md.

- web/music.js handles the player and library. tools/music-room.mjs and tools/music-room.html provide private upload and range playback. The music room reads the current portable build on each request. tests/music-browser.mjs and tests/music-room.mjs cover interaction and the private service.

- web/soundtrack.js lists the public tracks in web/music/. The root README.md contains both languages and both launch buttons. The gh-pages branch is the web/ subtree. Only this subtree is served publicly as the game.

- web/lobby.js sets up participants and devices. web/network.js connects to the game rooms service in rooms/worker.mjs. The matching D1 schema is rooms/0000_rooms.sql. No provider credentials are stored in the repository.
