# Bug 53 — Back discarded the entire match report

**Status:** ✅ DONE · **Severity:** S2 · **Version/build:** 2.2.0 (199), local · **When/context:** 2026-12-29 14:18 +03:00, independent review
**Fixing:** this session

## Goal and acceptance

Keep the completed game visible when Back dismisses a detail. After two nested visits the rematch button still opens a fresh briefing. A guest returns to the summary and retains guestPlay.

## Repro and forensics

Finish Harvest on the local Chromium build, tap a player and navigate back with the browser. At 568×320, the previous state was lose with the details visible. Back returned to home. Expected lose with the details hidden. See [the run](../testcases/reports/2026-12-29_220.md).

## Cause and fix

The keyboard and controller called report.back(). The browser popstate handler skipped that check. Consume nested navigation first and use menuHistory('play') to restore the entry. The existing guest branch retains the invitation fragment.

TWINS: searched popstate and backAction in web/ — one browser handler and one edge gesture. Dragging the graph near the edge also triggered Back, see EXP-0029.

Hygiene: compared the local probes on 199 and 200.
Functional run: `node tests/timeline-browser.mjs` and `node tests/online-browser.mjs --local --results` passed on 200.

## Decisions made without the owner

[AI] Back follows the same order as Escape, closing help, player details or a secondary tab before leaving the summary.

## ✅ STATUS: DONE (2026-12-29 14:21 +03:00)
