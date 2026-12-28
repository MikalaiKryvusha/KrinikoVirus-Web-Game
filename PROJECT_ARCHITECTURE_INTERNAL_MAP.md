# Krinik-O-Virus — Prototype boundaries

Pointer and gamepad actions share one flag command. Each player owns a separate set of flags. The bot uses the same rules. A fixed simulation step advances a seeded world. At every step the relative strengths of the softened fields bias a random direction sample. Velocity adds persistence. No virus stores a target or receives a dispatch timer. A separate random walk remains active near the poles. The CLI and MCP import the same match module from tools/play.mjs. In-game counters and match outcomes come from the simulation. The renderer only reads world state. Replay checks can vary the seed without a browser.

World units are independent of pixel density. The browser chooses the first supported language, remembers an explicit choice when storage is available and tolerates a denied write. The two selectors share languageNames, the saved locale and one render path. Arabic changes the reading direction of the panels. The battlefield, URLs and version number retain their physical order.

The fullscreen control reads browser state on change events. A pointer gesture owns its own preview and commits an existing flag only on release. The simulation sees the old position until then.

After friendly separation, engage uses the grid at a coarser scale to find the nearest enemy within 44 units. All local approach vectors are computed before movement. The fine grid then pairs live opponents within 12 units. Each unshielded participant dies. Only actual losses give the opponent credit. The grid skips dead neighbours. Allied colonies can overlap. Combat uses no random draw.

One HTML audio element handles local file previews, the menu theme and battle music. Music changes on user actions, media events and scene transitions, outside the simulation loop. The music room keeps owner-provided originals and their metadata outside the tree. The game reads the private catalogue on its own origin only at /game. Tests use synthetic silence.

The initial document paints a small loader, preloads modules, activates the style sheet, then displays the menu. The shader runs after the menu is usable. The public edition streams the six included MP3s on demand. The offline HTML inlines them. The private room serves its own small HTML shell and a separate library.

Flag order is canonicalized on placement and movement. A new random direction is sampled by distance alone. Inertia slows resampling and retains velocity between choices. Site position, lifetime and birth chance use their own seeded stream, independent of movement and combat. An empty field recovers sooner.

A unit’s team field is the colony index. Each player’s team is the alliance number (1–4). A human controls only the selected source. An online guest joins one seat. The Sites worker maintains a room clock and ordered command history. Coordinates remain in each browser. Late commands trigger replay from the seed. The SHA-256 digest on a network pause is a diagnostic only. The room service never receives the digest.

The brief state holds tick zero and shows the selected win condition and START. Offline confirmation enters play directly. The room holds an awaiting list for the host device and each invited seat. The last confirmation schedules a shared start. Manual resume cannot override the awaiting list. No field hint area exists.

The host retains an invitation when a guest leaves before the match. The guest can reopen the same fragment in the current tab. The guest device key and join sequence persist for reloads. Each invitation retains the last departed sequence per device. A separate visit ID prevents delayed commands, including leave, from affecting a newer visit. See [retry scenarios](bugs/11_DONE_guest_retry.md).

The host sets kv.boosts for local setup and sends the selected rule to guests, who see it before confirmation. The relay compares the source stamp on join and re-entry. Old rooms accept old clients. A rewind rebuilds the separate pickup and fear streams from the seed. Pickups resolve after contact among survivors. Each colony has one slot per kind in boosts.effects. Repeats extend the deadline and reset the countdown ring. Wave and BioBomb use the contact grid for short pushes. Command sessions opt in via start.

Help shows seven independent lessons with illustrations from paint.js. Its boost grid scrolls while the description stays below it. The guide uses the frame clock while the field and bottom-left rings use simulation ticks. All three share boostart.js and respect reduced motion. Seven timed effects last 20 seconds each. Immunity protects existing and newborn viruses from enemies. Only Autophagy protects against hunger. The renderer caches a translucent crest. The roster uses a native team select. The HUD reserves digit widths and stacks scores in crowded layouts.

The Author dialog reads the release version and build from web/version.js. tools/version.mjs computes an identity for game and room code. It updates the tracked stamp when the build runs or the development server serves that module. The portable builder embeds the same catalogue, stamp and scripts. See tools/README.md for the counter contract.
