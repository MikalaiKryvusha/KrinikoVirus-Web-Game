# Bug 09 — Arabic help heading under fullscreen control

**Status:** ✅ DONE locally · **Severity:** S2 · **Baseline:** 1.1.0 (33) · **Fixing:** this session

## Repro and evidence

At 568×320 open Arabic Help then Boosts. The text overlapped fullscreen by 20×23 px. Reserve space on the side occupied by the title after mirroring.

TWINS: Help tabs, heading and Author close control use the same corner. Check the text range itself.

## Decisions made without the owner

[AI] Keep fullscreen in its physical location.

## ✅ STATUS: DONE (2026-12-28 13:33 +03:00)

Hygiene: all catalogues match.

Functional run: `node tests/locales-browser.mjs` found no intersection in the Arabic heading after the change. [Report](../testcases/reports/2026-12-28_110.md).
