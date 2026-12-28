# Krinik-O-Virus — File map

- In 1.6.2 web/index.html limits the wait for the theme to three seconds. web/music.js shares one high-priority transfer with the background queue and owns player visibility. tools/portable.mjs omits the public fetch in both exports. tests/home-player-browser.mjs, tests/music-queue-browser.mjs and tests/music-swipe-browser.mjs cover fullscreen timing, transfer order, recovery and both card sizes. web/main.js and web/style.css share mode focus through the active DOM button. tests/mode-focus-browser.mjs exercises neutral entry, swiping, mouse, keyboard and controller input.

- web/main.js handles pointer capture and queues live drag positions through web/network.js. web/match.js applies each legal position. tests/drag-browser.mjs compares the swarm with a planted flag and tests/online-browser.mjs checks delivery during the drag. tests/music-settings-browser.mjs covers the library, preview, tooltip and English track titles. tests/results-browser.mjs checks automatic dismissal and panel centring.

- web/match.js owns Hunt selection, scoring and transfer. web/paint.js draws the Queen in the match and the illustrated Modes guide. web/main.js shows the Hunter in the HUD. tests/hunt.test.mjs, tests/hunt-browser.mjs and tests/guide-modes-browser.mjs exercise these paths. rooms/worker.mjs advertises supportsHunt separately from supportsObjectives.

- web/objectives.js tracks the two control points, the neutral flag carrier and each team's score. web/match.js resolves these after movement, contact and pickups. web/main.js draws one meter per alliance and includes objective state in the pause digest. web/paint.js places the gold light at the centre of the moving fabric. tests/objectives.test.mjs and tests/objectives-browser.mjs exercise the two score races.

- web/paint.js draws growth markers and flags over the swarm. web/boostart.js shares the five-second warning between growth sites and pickups. Only rendering reads site lifetime for this cue. tests/browser.mjs and tests/effects-browser.mjs check layering and independent warning phases.

- web/strategy.js estimates public event intervals, forecasts opposing movement and compares routes. web/ai.js scores visible destinations. web/match.js applies at most two AI flags through the same controls as local players. tests/strategy.test.mjs, tests/ai-study.mjs and tests/duels-120.mjs cover the seven levels, five temperaments and paired games.

- GOAL.md, MASTER_PLAN.md, STATUS.md and plans/01_foundation.md track the brief and progress.
- web/ holds the standalone playable KUIPS proposal. index.html and style.css define composition, main.js binds inputs, text.js holds copy, match.js handles rules, ai.js evaluates targets and paint.js draws the world.
- web/boostrules.js shares effect durations, radii and speed between match.js and ai.js. web/boostart.js draws the nine animated pickup, help and countdown icons. web/paint.js draws the seven lesson illustrations and the menu layers. tools/portable.mjs inlines the same artwork offline. tools/cover.mjs takes a still of the menu scene. tests/menu-browser.mjs and tests/readme-browser.mjs check motion and bilingual button geometry.
- web/text.js registers the language names, browser priority and translations from web/east.js and web/world.js. tools/version.mjs maintains web/version.js from package.json and the game sources.
- design/flow-map/ holds the KUIPS manifest, images and library. design/flow-map.html is the generated sheet. README.md uses the game's artwork.
- tools/serve.mjs serves web/ only. tools/check.mjs checks the distribution and text. tools/play.mjs exposes a separate session through tools/cli.mjs and tools/mcp.mjs. tests/ covers simulation, browser and command input.
- .kaif/ contains the deployed framework. npm run kaif:check checks it. See KAIF_FRAMEWORK.md and HOUSE_RULES.md.

- web/music.js handles the player and library. tools/music-room.mjs and tools/music-room.html provide private upload and range playback. The music room reads the current portable build on each request. tests/music-browser.mjs and tests/music-room.mjs cover interaction and the private service.

- web/soundtrack.js lists the public tracks in web/music/. The root README.md contains both languages and both launch buttons. The gh-pages branch is the web/ subtree. Only this subtree is served publicly as the game.

- web/lobby.js sets up participants and devices. web/network.js connects to the game rooms service in rooms/worker.mjs. The matching D1 schema is rooms/0000_rooms.sql. No provider credentials are stored in the repository.
