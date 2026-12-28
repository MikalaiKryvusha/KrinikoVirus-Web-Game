# Bug 11 — Guest cannot rejoin after an immediate departure

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** 1.1.0 (34) · **Fixing:** this session

## Repro and evidence

Hold the host poll, join and leave before the next response. The host still has the invitation but the worker deleted the seat. The next join returned 403. The invitation must work until revoked or replaced by the host, or until the room closes or expires.

TWINS: guest leave, host revoke and replacement are separate paths. Clear the pregame device on guest departure. A host revocation still invalidates the ticket.

## Decisions made without the owner

[AI] Preserve the ticket while releasing only the guest device. No schema change.

## ✅ STATUS: DONE (2026-12-28 13:39 +03:00)

Hygiene: `node --test tests/rooms.test.mjs` passed the join, early departure, retry and revocation sequence after failing the retry on the baseline.

Functional run: two local Chromium profiles, a held host poll and a repeated click on Invite gave the host “Guest joined” after re-entry. [Report](../testcases/reports/2026-12-28_110.md).

### Second path · 2026-12-28 13:43 +03:00

The early departure check did not cover a departure after the host had seen the guest. The browser then replaced the invitation and did not reopen the picker on a fragment-only navigation. Build 35 returned false for both the original link and picker availability. Keep the pending invitation on the host. Watch fragment changes and bind pending UI updates to the current invitation. On build 37, `node tests/online-browser.mjs --local --boosts` joined again in the same tab, using the original link, then reached tick 745 with matching state.

### Delayed departure · 2026-12-28 13:47 +03:00

Delaying the old departure for 1500 ms on build 37 released a newly reclaimed seat because it still had the same device identity. A fresh visit ID now binds commands to a single join. Build 38 rejected the stale exit with 403, kept the guest and matched state at tick 742. Unstamped clients retain the legacy path for their rooms.

### Delayed join · 2026-12-28 13:51 +03:00

The inverse delay on 38 let an old join replace the new visit. The device now issues an increasing join sequence with its persisted identity. The relay rejects older attempts while the newer visit occupies the seat. The new `tests/rooms.test.mjs` case and `node tests/online-browser.mjs --local --boosts` check both network orders on 39.

### Knowledge base — raw search data

[AWS Builders’ Library, late arriving requests](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) describes retaining request knowledge for “the lifetime of the resource, plus an interval”. In this game the invitation outlives the visit. It becomes invalid on replacement, revocation, room closure or expiry.

The guest stores a sequence in sessionStorage. The worker on build 39 compared only the occupied seat. A newer guest could leave before the earlier join arrived, at which point the saved sequence had gone with the seat. Retain the last departed sequence per device in that invitation. Check stale and equal attempts after departure, a fresh guest, an interleaved departure, a later valid return and host revocation. Keep internal device records out of the public reply.

2026-12-28 13:55 +03:00 · The old handler accepted a stale join in the expanded unit test. Build 40 rejected both stale and duplicate attempts, admitted a new guest and later accepted a higher sequence from the old device. The delayed browser path returned 409 for the stale join and reached shared pause at tick 742.

2026-12-28 14:02 +03:00 · Build 41 also rejects an exact duplicate of a departed visit during a match. A fresh visit can reclaim the seat. A link opened while the Author card is visible is handled on return home. Rechecked both on build 42.
