# Bug 36 — A busy room drops an accepted drag sequence

[AI] S2 · 2026-12-28 20:40 +03:00 · 1.5.0 (109) · Fixing this session.

Change the stored revision before each conditional write of a movement command. After six conflicts an active room returned 409, also used to reject orders while paused. The client discarded the move and could not apply the release. Expect a transient response and an ordered retry. The local room fixture reproduced x 600 instead of 400.

## DONE · 2026-12-28 20:43 +03:00

Hygiene: `node --test tests/rooms.test.mjs` distinguishes a busy relay from a paused room. TWINS: other 409 responses correspond to actual rule conflicts.

Functional run: `node --test --test-name-pattern "drag release" .work/review150_3.mjs` injected six conflicting revisions during the real worker's update. Build 110 returned 503 and replay ended at x 400. The ordinary two-client browser session agreed at tick 744.

## Decisions made without the owner

[AI] Report exhausted revision retries as a temporary service failure. Retain the existing retry count, guards and schema.
