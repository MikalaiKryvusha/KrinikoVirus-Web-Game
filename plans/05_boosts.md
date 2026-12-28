# Plan 05 — Optional map boosts

> **Created:** 2026-12-28
> **Parent:** [Map boosts](../ideas/02_map_boosts.md) and the request to switch them on or off
> **Status:** Verified locally 2026-12-28 11:21 +03:00. [Run report](../testcases/reports/2026-12-28_boosts.md)
> **Outbound:** Public game and room deployment require approval.

## Goal and acceptance

Offer a choice between the existing game and a race for a temporary item. The host chooses before the round. The guest sees that choice. With boosts off, the seeded simulation must match 067dea0.

INTENT: the old roster and room had no boost setting. The requested switch controls the pickups in idea 02.

- [x] Check the KUIPS proposal and place a persistent switch in setup. Test English and Russian, narrow screens, gamepad and a new round.
- [x] Resolve a single reachable pickup after normal combat. Verify spawn, expiry, retry, contested contact, speed, hunger, wave, AI and unchanged site sequence.
- [x] Show the pickup and remaining effect on the field. Check the portable build and the command interface.
- [x] Carry the host setting through the room and replay. Verify two clients, a late command, a disabled round and fallback for older rooms.

## Decisions made without the owner

Use the proposed colony-wide rush and food reserve, with a local wave. The setting is initially off and available in all modes. Try the suggested timings and keep movement, collision and score unchanged when it is off.

## Follow-up — controls and boost art

- [x] Move boost explanations to How to play and leave START in the rules dialog. Animate each boost in the guide, field and timer.
- [x] Give the team selector a downward chevron and a selectable list. Animate opening controls and panels. Respect reduced motion.
- [x] Reserve stable metric positions across digit boundaries on two and four-colony displays.

See [references](../researches/02_boost_guide.md) and [verification](../testcases/reports/2026-12-28_guide.md).
