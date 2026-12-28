# Bug 38 — An HTTP timeout breaks a drag chain

[AI] S2 · 2026-12-28 20:48 +03:00 · 1.5.0 (111) · Fixing this session.

## Repro and expected result

Return 408 on the first guest move before forwarding it to the worker. Then release at a new position. The room must record the move before release. Ordinary request/reply loss, a 503, storage exceptions and compare-and-swap conflicts have checks. The HTTP client still treats every response below 500 as final.

## Knowledge base — raw search data

- [RFC 9110 §15.5.9](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.9) on HTTP 408 — “If the client has an outstanding request in transit, it MAY repeat that request.”
- [RFC 8470 §5.2](https://www.rfc-editor.org/rfc/rfc8470.html#section-5.2) on 425 — “A user agent SHOULD retry automatically”.
- [RFC 6585 §4](https://www.rfc-editor.org/rfc/rfc6585.html#section-4) defines temporary rate limiting and permits a Retry-After header. A full command history has no room for another command even after a delay.

## Cause and plan

[AI] Command 954.5 → 805 was discarded before storage, so replay ignored the 805 → 759 release. Both clients agreed on the wrong position. Earlier changes protected the order of retries, transient storage failures and 5xx statuses. The status range in web/network.js still cleared the queue on timeout. Exercise 408, 425 and transient 429 in the same position, including the final coordinates. Distinguish the worker's permanent history limit from rate limiting. Retain the same key and respect the server's wait interval for rate limits.

## DONE · 2026-12-28 20:50 +03:00

Hygiene: `node --test tests/rooms.test.mjs` passed all 19 room checks. TWINS: HTTP 425 and transient 429 shared the same terminal status branch. The worker now identifies a full history explicitly.

Functional run: `node .work/review150_5.mjs --local --hunt` injected HTTP 408. Both moves starting at x 954.5 and 805 reached the log in order. The second move finished at 759. Host and guest matched at tick 446.

## Decisions made without the owner

[AI] Observe Retry-After when exposed to the browser. Apply a one-second default for temporary rate limiting. Keep rule and identity rejections terminal. The project's own 429 is a full history and carries no retry interval. A proxy generating its own cross-origin response must expose the header. In Chromium a three-second interval produced a 3010 ms delay when exposed and 1010 ms otherwise.
