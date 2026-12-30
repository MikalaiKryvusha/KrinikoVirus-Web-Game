# Development and offline play

## Game version and build counter

Set `version` (x.y.z) and `releaseDate` (YYYY-MM-DD) in package.json. Run `npm run build` after game edits and include the generated web/version.js with those edits. The local server also checks the stamp whenever a client loads version.js. Both HTML exports and the static site use that stamp. The counter started from the 14 code revisions through c58a11a.

Each different source snapshot seen by the builder or local game server increments the previous number once. A snapshot includes HTML, CSS, JS, MJS and SQL under web/ and rooms/, with sorted paths and normalized line endings. Multiple edits before one build count together. Rebuilding identical code, changing only the release version, documentation, tests, music files or tools leaves the counter alone. Keep the stamp when building a source ZIP. The version test rejects stale metadata.

Run `node tests/locales-browser.mjs` after building to exercise all 15 languages, both selectors, the author links and offline version. The manual language preference survives reload. Query strings such as `?lang=ar-EG` select the language on entry.

Run `node tests/fps-browser.mjs` to check the frame rate selector, local persistence, real menu draws and controlled display traces. Append `--webkit` for WebKit. `node tests/online-browser.mjs --local --results` compares a 30 FPS host with a guest targeting 120 FPS.

## Running the game

The JS and MCP start actions accept target for domination and ctf. Choose 50, 100, 150, 200, 250 or 300. The default is 100. In hunt the snapshot exposes dna before collection and queen afterwards. Deathmatch retains the identifier last.

For offline play, [download Krinik-O-Virus 3.2.0](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/download/v3.2.0/Krinik-O-Virus-3.2.0.html) and open the HTML file in a browser. All fourteen tracks are included. Online invitations require the published game and an internet connection.

To run from source, unpack the [main branch archive](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/archive/refs/heads/main.zip). Check `web/version.js` for its build. With Node.js 24 run `npm start` in the project folder and open the printed address. Run `npm run build` to recreate `dist/Krinik-O-Virus.html`. Neither command requires a package installation.

Для игры без интернета [скачайте Krinik-O-Virus 3.2.0](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/releases/download/v3.2.0/Krinik-O-Virus-3.2.0.html) и откройте HTML-файл в браузере. В него входят все четырнадцать композиций. Для приглашения друзей по сети откройте опубликованную игру с подключением к интернету.

Для запуска из исходников распакуйте [архив ветки main](https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game/archive/refs/heads/main.zip). Номер сборки указан в `web/version.js`. Установите Node.js 24, выполните `npm start` в папке игры и откройте адрес из терминала. Команда `npm run build` соберёт автономный файл `dist/Krinik-O-Virus.html`.

Run npm test for the rules. With Playwright and Chromium available in the project or sibling KUIPS checkout, run npm run browser and node tests/launch.mjs after building. The source of the public website is the web/ subtree. After verification and authorization, publish with `git subtree push --prefix=web origin gh-pages` and check the Pages build and both README links.

## Watching the computer players

`node tools/ai-log.mjs --mode last --levels 7,4 --seeds 1-10` plays whole matches without a browser and prints what each level did. The tables show results, growth, flags, how far a prediction was from what came true, and how often a level used each technique. Add `--explain 25` to see the options weighed in the first decision after that second, or `--log .work/match.jsonl` to keep every decision.

`node tools/ai-duel.mjs --base HEAD --modes hunt --players 3 --seeds 1-100` rotates the new player through every seat against the baseline. Count only victories declared by the engine. A draw or timeout is reported separately. Use the same rules in both versions, reserve fresh maps for confirmation, and run with two, three and four colonies. [Protocol and results](../testcases/reports/2026-12-30_320.md).

`node tools/ai-ladder.mjs --modes hunt --seeds 6001-6010` lets every level meet every other on the same maps with swapped seats and fits one rating per level. `--pairs 7:4,7:1` measures chosen pairs, `--players 4` fills a match with four levels, `--core` points to another copy of the game. Keep maps used for tuning apart from maps used for the final numbers. About 1700 matches take six minutes on eight workers.

All skills of the levels stand in one table, web/skills.js.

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
| start | Optional seed, mode, level (1–7), temper (1–5), minutes (1–10 for timed modes), boosts and roster |
| look | None |
| place, remove | Integer x and y |
| move | Source x and y, destination toX and toY. The old flag stays put on failure. |
| advance | Integer seconds from 1 to 90 |

Invalid commands leave the match intact. A match ends on extinction or at the timed deadline. Start a new match to play again.

## Optional private music room

The owner deployment uses Node 24, an existing ffprobe installation and Tailscale Serve on the same host. Run npm run build to refresh the portable edition. The room reads it on each /game request. The server binds to loopback and checks the Tailscale host, owner and upload origin. Never expose the local listener directly. The root page accepts multiple audio files up to 96 MiB each. The private library is under the user's local application data, outside the repository. Only the fourteen MP3s selected for 3.2.0 are checked in. The upload directory is never published automatically. The private server reads dist/room.html. The offline build embeds web/music/ in dist/Krinik-O-Virus.html.

Use node tests/music-room.mjs for an isolated temporary library. It requires ffprobe, Chromium, Playwright and a built portable file. Use node tests/music-browser.mjs for the player interaction suite. Both tests use silent samples.

## Colony setup

The optional start argument roster contains 2–4 records. Each has role (human or ai), colour number color (1–8), team (1–4), level (1–7) and temper (1–5). Use at most one human in a command session. Omit the human to follow an AI-only party. A browser can bind several human seats to separate devices. The CLI accepts start followed by a JSON object on one line. The colonies and teamScores fields include all seats and alliances.

start accepts last, time, domination, ctf, growth, survival and hunt. Omit minutes for last, domination and ctf. The four timed modes default to five minutes. Use e.g. `start 6 growth 3 4 9` for nine minutes or pass `minutes: 9` in the JS or MCP call. The snapshot reports limitSeconds, zero for untimed modes. In domination and ctf the objective snapshot contains the target, scores and rates by team, plus the locations and owners of the control points or the flag. Pass the rounded coordinates to place or move. New modes require supportsObjectives from the room service. The relay advertises supportsMinutes. Older relays allow the default only. teamScores is in ticks at 60 Hz for survival. Run node tests/roster-browser.mjs for local seats, unavailable devices and all-AI play. The game room service uses the separate rooms/worker.mjs and D1. A room contains temporary seat claims, starting settings, game time and an ordered input log. It stops accepting requests after two hours. Expired records are purged on the next room creation.

## Optional boosts

Pass `boosts: true` to `start` in the JS API or MCP. In the interactive CLI use `start {"seed":1,"mode":"time","boosts":true}`. The command default is off. A snapshot contains `boosts: null` when off. Otherwise `boosts.effects` lists each active colony and kind once, with coordinates, seconds left and zero-based owner index. `boosts.active` retains the most recent live effect for older callers. `boosts.item` is the available pickup with a null owner. Both singular fields are null when empty. Use the usual flag commands.

After building, run `node tests/boost-browser.mjs` for pickup, stacking, pause and expiry. Use `node tests/online-browser.mjs --local --boosts` for two browsers against the in-memory worker, `--local --legacy` for a missing boost capability, and `--local` for a normal room. Deploy the room worker before updating the game. Rooms compare the source stamp on join, including re-entry. Use matching game builds on all devices. Refresh both clients after an update before creating a new invitation.

## 2.2.0 acceptance

[Release and package verification](../testcases/reports/2026-12-29_220_public.md) · [independent review](../reports/KAIF_AUDIT/2026-12-29_game_SUMMARY.md) · [gameplay checks](../testcases/reports/2026-12-29_rules220.md).

Run `node tests/fps-browser.mjs`, `node tests/timeline-browser.mjs`, `node tests/room-start-browser.mjs` and `node tests/online-browser.mjs --local --ctf --boosts`. The Capture the Flag scenario selects 250 and verifies that the room and briefing agree. Sites version 9 adds supportsTargets. A new host requires this feature for a non-default target. Older rooms retain the 100-point default.

## 2.1.0 acceptance

Run `node tests/battle-art-browser.mjs`, `node tests/looks-browser.mjs` and `node tests/overlap-browser.mjs`. Check shared field selection and re-entry with `node tests/online-browser.mjs --local --ctf --boosts`. See [the full set](../testcases/TC_battle_art.md). Use `node tools/gallery.mjs` for the README captures or pass a selection of names such as `swarm domination ctf`.

## 2.0.0 acceptance

Run `node tests/home-player-browser.mjs`, `node tests/music-queue-browser.mjs`, `node tests/music-swipe-browser.mjs` and `node tests/mode-focus-browser.mjs` after the build. Repeat each with `--public` after Pages deploys. The [startup cases](../testcases/TC_200.md) and [regressions](../testcases/TC_music_160.md) cover fullscreen timing, serial delivery, recovery, touch gestures and single focus. Every module and the stylesheet carry the release number as a cache key in web/index.html. The build stops when a key is missing or stale, and when two modules declare one name, because the offline file joins them in one scope. `node tests/launch.mjs` checks the requested URLs. Run `node tests/music-queue-browser.mjs --stall --slow` to interrupt the menu theme for three minutes and then test continuous progress. Run `node tests/music-browser.mjs` and `node tests/music-room.mjs` to check the private library.

## 1.5.0 acceptance

Run `node tests/music-settings-browser.mjs`, `node tests/results-browser.mjs`, `node tests/locales-browser.mjs` and `node tests/drag-browser.mjs` after the build. The [music and menu cases](../testcases/TC_music_settings.md) cover all 15 catalogues. The [flag cases](../testcases/TC_drag.md) compare a moving flag with a planted one and check delivery before release.

Start Hunt with `node tools/cli.mjs "start 101 hunt 4 3 1" "place 640 360" "advance 20"`. The snapshot reports the current Queen's rounded x and y, zero-based player index and team. Each colony reports all kills in kills and its Hunter points in metric. The allied sum appears in teamScores. The network relay must advertise supportsHunt. The retired kills mode is no longer a valid start command.

After `npm run build`, run `npm test`, `npm run browser`, `node tests/hunt-browser.mjs`, `node tests/guide-modes-browser.mjs` and `node tests/objectives-browser.mjs`. Verify rooms with `node tests/online-browser.mjs --local --boosts --hunt` and repeat with --domination and --ctf in place of --hunt. The worker must be updated before Pages. Recheck both downloads after publishing. [Release notes](../releases/1.5.0.md).

## 1.2.0 acceptance

[Local runs and exact commands](../testcases/reports/2026-12-28_120.md) · [AI decision matrix](../testcases/reports/2026-12-28_120_play.md) · [Balance study](../testcases/reports/2026-12-28_120_duels.md).

Run `node tests/online-browser.mjs --local --waiting` to leave a shared start after the host confirms. Intelligence defaults to 4, temperament to 3. Upgrade the room worker before using levels 6–7. The old relay accepts at most level 5. The private HTML, web files and portable edition must share the generated gameBuild.
