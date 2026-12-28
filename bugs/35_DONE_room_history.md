# Bug 35 — Live drags exhaust the room command budget

[AI] S2 · 2026-12-28 20:37 +03:00 · 1.5.0 (108). Fixing this session.

The room rejected command 2501 at second 501 of a ten-minute match. Four players sampling every 200 ms need 12,000 intermediate moves over ten minutes. Preserve cursor, replay, deduplication and the public message shape. The [D1 row limit](https://developers.cloudflare.com/d1/platform/limits/) is 2,000,000 bytes. Keep the current table and allow old entries to coexist with more compact samples.

## DONE · 2026-12-28 20:39 +03:00

Hygiene: `node --test tests/rooms.test.mjs` seeded a mixed history of one old entry and 12,000 compact movement samples. The next move, duplicate suppression and full replay passed. TWINS: checked both the deduplication scan and the reply cursor for assumptions about stored objects.

Functional run: `node .work/review150_2_cap.mjs` failed on 2501 and 2502 on 108. Both commands were accepted on 109. The long history is a seeded boundary check. No real-time ten-minute load trial was run.

## Decisions made without the owner

[AI] Use compact arrays for new log entries, cap commands at 16,000 and bound serialized room state at 1,900,000 bytes. The browser continues to receive objects.
