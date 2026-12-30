# BioBomb in a running battle

[Plan 21](../plans/21_blast_effects.md) and [bug 72](../bugs/72_DONE_biobomb_cloud.md). [TESTED: 2026-12-30 · B1–4 in testcases/reports/2026-12-30_biobomb.md]

| Case | Action and expected observation |
|---|---|
| B1 smoke, normal motion | Play → Last Colony → Start with boosts. Observe a real pickup. The centre flares, a warm front travels and green mist remains as the fire cools. Read frames and the number of victims. |
| B2 phases and control | In tests/blast-browser.mjs compare the empty half of the blast with the quiet field. At least 10% of samples should gain a green tint during cooling. The Push and plain rings should fail that colour check. |
| B3 edges | Watch until expiry, pause and resume. No residual tint, front or zoom. A pause holds the picture. |
| B4 variants | Repeat in WebKit. Check reduced motion and disabled WebGL for steady rings. Check first use and a lost graphics context. |
| B5 surrounding game | Run the build, rules, browser and neighbouring boost suites. No new failures or changes to match outcomes. |

[AI] 10% is a regression floor to separate the body of a cloud from isolated sparks. It does not rate the artwork. No physical tablet in this run.
