# Krinik-O-Virus — Prototype boundaries

Pointer and gamepad actions share one flag command. Each player owns a separate set of flags. The bot uses the same rules. A fixed simulation step advances a seeded world. At every step the relative strengths of the softened fields bias a random direction sample. Velocity adds persistence. No virus stores a target or receives a dispatch timer. A separate random walk remains active near the poles. The CLI and MCP import the same match module from tools/play.mjs. In-game counters and match outcomes come from the simulation. The renderer only reads world state. Replay checks can vary the seed without a browser.

World units are independent of pixel density. The browser chooses the first supported language, remembers an explicit choice when storage is available and tolerates a denied write. Local human multiplayer, networking, the scoring model and production rendering remain open.

The fullscreen control reads browser state on change events. A pointer gesture owns its own preview and commits an existing flag only on release. The simulation sees the old position until then.

After friendly separation, the grid pairs live opponents within CONTACT_DISTANCE. Both die in that step and each colony earns one kill. The grid skips dead neighbours. Allied colonies can overlap. Combat uses no random draw. The renderer shows the two loss rings.

One HTML audio element handles local file previews, the menu theme and battle music. Music changes on user actions, media events and scene transitions, outside the simulation loop. The music room keeps owner-provided originals and their metadata outside the tree. The game reads the private catalogue on its own origin only at /game. Tests use synthetic silence.

The initial document paints a small loader, preloads modules, activates the style sheet, then displays the menu. The shader runs after the menu is usable. The public edition streams the three included MP3s on demand. The offline HTML inlines them. The private room serves its own small HTML shell and a separate library.

Flag order is canonicalized on placement and movement. A new random direction is sampled by distance alone. Inertia slows resampling and retains velocity between choices. Site position, lifetime and birth chance use their own seeded stream, independent of movement and combat. An empty field recovers sooner.

A unit’s team field is the colony index. Each player’s team is the alliance number (1–4). A human controls only the selected source. An online guest joins one seat. The Sites worker maintains a room clock and ordered command history. Coordinates remain in each browser. Late commands trigger replay from the seed. The SHA-256 digest on a network pause is a diagnostic only. The room service never receives the digest.

The brief state holds tick zero and shows the selected win condition and START. Offline confirmation enters play directly. The room holds an awaiting list for the host device and each invited seat. The last confirmation schedules a shared start. Manual resume cannot override the awaiting list. No field hint area exists.

The local boost preference is stored in kv.boosts. The host supplies the match setting to every device, independently of guest preferences. Old rooms can still start with boosts off. A rewind rebuilds the dedicated item stream from the seed. Pickups resolve after collision and before removal of dead units. The single active effect expires before the next spawn. Wave knockback reuses the contact grid in short steps. Command sessions opt in via start.

The boost guide is a subsection of Help, available with either switch setting. It uses the frame clock while the field and effect timer use simulation ticks. All three share boostart.js and respect reduced motion. The roster uses a native team select. The HUD reserves digit widths and stacks scores in crowded layouts.
