# Audit 01 · Interface and copy (2026-12-29)

**Mechanism.** A visible label can separate from its rule, geometry or source when its surroundings change. Baseline 4cf673f for the old copy, current 208–210 for the interface. New, reviewed against bugs 05, 09, 50 and EXP-0022, 0030. Dedup attestation: searched README, tests, bugs and EXPERIENCE for the literal values and affected labels.

| ID | Quote and finding | Reproduction and correction | Fit criterion and boundaries |
|---|---|---|---|
| F63 | README.md:133,277 at 4cf673f, “The other seven tracks” | Count the menu theme separately from the other nine. Correct the two language halves. | `node tests/launch.mjs` plays all ten titles. Keep the catalogue unchanged. |
| F64 | web/paint.js:384, “f.side=!f.white&&Math.abs(b.facing)<.06?.06*b.side:b.facing” | At the middle of a 260 ms reversal, changing the team changed zero pixels. Compress a panel around the pole and share its centreline with the glyph. | `node tests/looks-browser.mjs` observes a positive digit scale above .61 throughout. Keep reversals, physical position and handedness. |
| F65 | web/text.js:57, “Первый вирус, коснувшийся спирали ДНК в центре поля, становится Королевой.” | The briefing omitted succession. Harvest gave no winning condition in RU. Explain both before play. | `node tests/brief-browser.mjs` and the RU walkthrough show the criteria in the briefing. Preserve the rules. |
| F66 | web/resultwords.js:105, “losses:'Bajas'” | Spanish player detail showed Bajas 179 and Bajas 25 for different metrics. Use Pérdidas for losses. | `node --test tests/version.test.mjs` checks distinct words in every locale. Preserve numbers. |
| F67 | web/style.css:458, “grid-template-columns:32px 23% 1fr 54px” | At 750×744 the title overlapped the explanation by 8.97 px. Bound the title by its intrinsic minimum. | `node .work/uireview159-square.mjs` now shows 12 px of space. Keep the phone layout. |

All five were actionable, confirmed independently and addressed locally. The two briefing omissions share a cause. No physical device coverage is inferred from the browser runs.
