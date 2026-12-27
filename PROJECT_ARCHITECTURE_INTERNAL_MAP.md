# KrinikoVirus — Prototype boundaries

Pointer and gamepad actions share one flag command. Each player owns a separate set of flags. The bot uses the same rules. A fixed simulation step advances a seeded world. In-game counters and match outcomes come from the simulation. The renderer only reads world state. Replay checks can vary the seed without a browser.

World units are independent of pixel density. The browser chooses the first supported language, remembers an explicit choice when storage is available and tolerates a denied write. Local human multiplayer, networking, the scoring model and production rendering remain open.
