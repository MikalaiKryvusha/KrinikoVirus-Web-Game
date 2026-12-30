# Plan 26 — Krinik-O-Virus 3.0.1

> **Created:** 2026-12-30
> **Parent:** [Blast effects](21_blast_effects.md)
> **Status:** Released and verified 2026-12-30 10:42 +03:00
> **Outbound:** GitHub release, offline HTML and Pages

AUTH: [OWNER] 2026-12-30 10:05 +03:00 «Чиним, выпускаем релиз 3.0.1» «Ревьювь дальше, может еще баги и неоптимальный код найдётся» <!-- attribution-ok: current chat, 2026-12-30 10:05 +03:00 -->

## Goal and acceptance

Restore the BioBomb on screen and check adjacent play before publishing 3.0.1. The release tag, online page and downloaded game must show the same build. Both languages link to the new download. Keep the existing rules, 15 locales and room service.

- [x] Restore fire, mist and sparks. Run the [battle cases](../testcases/TC_biobomb.md).
- [x] Review the rendering and play sessions. Reproduce findings before changing code. Measure the effect of any optimization.
- [x] Update both README links, notes and cached assets. Rebuild the static entry, standalone file and affected design sheets.
- [x] Run Node and browser suites, both graphics paths, a local room and a clean rebuild. Verify the candidate against the claims in the notes.
- [x] Publish the same commit, its web subtree and the HTML. Verify the public release, cached upgrade, both play buttons, a room and the download.

Highest risks are a missing shader, an old cached module and a stale download. Guard them with pixel checks, versioned requests and a byte comparison with the tagged rebuild.

## Decisions made without the owner

[AI] Used the previous neutral patch title format and one HTML asset. Kept the service as published, its source did not change. [Release verification](../testcases/reports/2026-12-30_301_public.md).
