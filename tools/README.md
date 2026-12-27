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

The owner deployment uses Node 24, an existing ffprobe installation and Tailscale Serve on the same host. Run npm run build to refresh the portable edition. The room reads it on each /game request. The server binds to loopback and checks the Tailscale host, owner and upload origin. Never expose the local listener directly. The root page accepts multiple audio files up to 96 MiB each. The private library is under the user's local application data, outside the repository. No uploads go into the portable file or the Git repository.

Use node tests/music-room.mjs for an isolated temporary library. It requires ffprobe, Chromium, Playwright and a built portable file. Use node tests/music-browser.mjs for the player interaction suite. Both tests use silent samples.
