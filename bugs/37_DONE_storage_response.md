# Bug 37 — Storage failure reported as a bad room request

[AI] S2 · 2026-12-28 20:45 +03:00 · 1.5.0 (110). The local relay returned HTTP 400 after a transient database write exception. The client removed the pending move, and replay ended at x 600 instead of 400.

## DONE · 2026-12-28 20:45 +03:00

Hygiene: `node --test tests/rooms.test.mjs` now checks malformed input, the response body and the complete retry log. TWINS: all unexpected exceptions used the same fallback in the worker.

Functional run: `node .work/review150_4db.mjs` ran the HTTP handler and client against SQLite. On 111 the first move returned 503, the retry and release both returned 200 and replay reached x 400.

## Decisions made without the owner

[AI] Parse the incoming JSON separately. Keep the existing status for invalid input and hide storage details behind the retryable status.
