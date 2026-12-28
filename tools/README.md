# Development and offline play

## Game version and build counter

Set `version` (x.y.z) and `releaseDate` (YYYY-MM-DD) in package.json. Run `npm run build` after game edits and include the generated web/version.js with those edits. The local server also checks the stamp whenever a client loads version.js. Both HTML exports and the static site use that stamp. The counter started from the 14 code revisions through c58a11a.

Each different source snapshot seen by the builder or local game server increments the previous number once. A snapshot includes HTML, CSS, JS, MJS and SQL under web/ and rooms/, with sorted paths and normalized line endings. Multiple edits before one build count together. Rebuilding identical code, changing only the release version, documentation, tests, music files or tools leaves the counter alone. Keep the stamp when building a source ZIP. The version test rejects stale metadata.

Run `node tests/locales-browser.mjs` after building to exercise all 15 languages, both selectors, the author links and offline version. The manual language preference survives reload. Query strings such as `?lang=ar-EG` select the language on entry.

## Running the game

With Node.js 24 run `npm start` in the project root and open the printed address. For offline play run `npm run build` and open `dist/Krinik-O-Virus.html`. The built file contains the game and all six MP3s. No dependency installation is needed for either path.

Для игры без интернета [скачайте архив](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/archive/refs/heads/main.zip) и распакуйте его. Понадобится Node.js 24. В папке проекта выполните `npm run build`. Откройте в браузере `dist/Krinik-O-Virus.html`. В этом файле есть игра и все шесть композиций.

Run npm test for the rules. With Playwright and Chromium available in the project or sibling KUIPS checkout, run npm run browser and node tests/launch.mjs after building. The source of the public website is the web/ subtree. After verification and authorization, publish with `git subtree push --prefix=web origin gh-pages` and check the Pages build and both README links.

# Play from an agent

All three interfaces use the browser's match engine. Each session owns one independent match, with a 1280 × 720 field. The origin is at the top left. The agent plays turquoise. Time advances only on request. Commands expose the current battlefield, site occupancy and results. The player cannot set population, grant points or move individual viruses.

## JavaScript API

```js
import { createSession } from './tools/play.mjs'
const play = createSession()
play('start', {seed: 6, mode: 'last', level: 2, temper: 4})
const view = play('advance', {seconds: 3})
const { x, y } = view.sites[0]
play('place', {x, y})
console.log(play('advance', {seconds: 8}))
```

## CLI

Run `node tools/cli.mjs` and enter one line at a time. Use `quit` to leave. For a script, supply one quoted argument per command.

```sh
node tools/cli.mjs "start 6 last 2 4" "advance 3" "place 420 320" "look" "remove 420 320"
```

## MCP

Use `node` as the command and the absolute path to `tools/mcp.mjs` as the only argument. The local server speaks newline-delimited JSON-RPC over stdio. No port or credentials are required. The server implements initialization, ping, tools/list and tools/call. Each client process starts a separate match. See the [MCP tools specification](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

| Tool | Arguments |
| --- | --- |
| start | Optional integer seed, mode last or time, level and temper from 1 to 5 |
| look | None |
| place, remove | Integer x and y |
| move | Source x and y, destination toX and toY. The old flag stays put on failure. |
| advance | Integer seconds from 1 to 90 |

Invalid commands leave the match intact. A match ends on extinction or at the timed deadline. Start a new match to play again.

## Optional private music room

The owner deployment uses Node 24, an existing ffprobe installation and Tailscale Serve on the same host. Run npm run build to refresh the portable edition. The room reads it on each /game request. The server binds to loopback and checks the Tailscale host, owner and upload origin. Never expose the local listener directly. The root page accepts multiple audio files up to 96 MiB each. The private library is under the user's local application data, outside the repository. Only the six MP3s explicitly selected for the public soundtrack are checked in. The upload directory is never published automatically. The private server reads dist/room.html. The offline build embeds web/music/ in dist/Krinik-O-Virus.html.

Use node tests/music-room.mjs for an isolated temporary library. It requires ffprobe, Chromium, Playwright and a built portable file. Use node tests/music-browser.mjs for the player interaction suite. Both tests use silent samples.

## Colony setup

The optional start argument roster contains 2–4 records. Each has role (human or ai), colour number color (1–8), team (1–4), level and temper (each 1–5). Use at most one human in a command session. Omit the human to follow an AI-only party. A browser can bind several human seats to separate devices. The CLI accepts start followed by a JSON object on one line. The colonies and teamScores fields include all seats and alliances.

start accepts last, time, kills, growth and survival. teamScores is in ticks at 60 Hz for survival. Run node tests/roster-browser.mjs for local seats, unavailable devices and all-AI play. The game room service uses the separate rooms/worker.mjs and D1. A room contains temporary seat claims, starting settings, game time and an ordered input log. It stops accepting requests after two hours. Expired records are purged on the next room creation.

## Optional boosts

Pass `boosts: true` to `start` in the JS API or MCP. In the interactive CLI use `start {"seed":1,"mode":"time","boosts":true}`. The command default is off. A snapshot contains `boosts: null` when off. Otherwise `boosts.effects` lists each active colony and kind once, with coordinates, seconds left and zero-based owner index. `boosts.active` retains the most recent live effect for older callers. `boosts.item` is the available pickup with a null owner. Both singular fields are null when empty. Use the usual flag commands.

After building, run `node tests/boost-browser.mjs` for pickup, stacking, pause and expiry. Use `node tests/online-browser.mjs --local --boosts` for two browsers against the in-memory worker, `--local --legacy` for a missing boost capability, and `--local` for a normal room. Deploy the room worker before updating the game. Rooms compare the source stamp on join, including re-entry. Older clients can still play together. Refresh both clients after an update before creating a new invitation.
