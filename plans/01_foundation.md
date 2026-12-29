# Plan 01 — Start KrinikoVirus
> Created 2026-12-27 22:22 +03:00 · Codex · in progress

[OWNER] Use the working name KrinikoVirus and the public repository MikalaiKryvusha/KrinikoVirus-Web-Game. Hand off to a separate RemoteLLM project after preparation. Keep the game out of KUMM.

- [x] Record the brief in GOAL.md. Study KAIF release assets, KUIPS and the bilingual Krinik Oblivion Mod Pack cover and language controls.
- [x] Finish KAIF adaptation. Check version, registrations, privacy and working tree. Keep credentials, private portraits, voice, machine settings and local decisions out of Git.
- [x] Produce a KUIPS proposal for a first round. First screen starts a match. The arena demonstrates reproduction, losses, collisions, attraction and removal. Instrument frame times and crowded play. No external runtime dependencies.
- [x] Check on desktop and phone layouts with pointer, simulated touch and gamepad input. Verify the browser language, override, blocked storage and reload. Confirm flag 10, refusal of 11, removal and retry.
- [x] Publish an English and Russian README with original artwork, real scope and launch instructions. Verify mobile rendering through GitHub.
- [x] Add KrinikoVirus in RemoteLLM while preserving active chats. The installed API read the new configuration on an isolated loopback port.
- [x] Check live visibility after the queued reload. The service confirmed the project at 2026-12-28 01:51 +03:00. A second read confirmed its name and path.

## Landscape only

### Battle backgrounds and flags · 2026-12-29

[OWNER] 11:31 +03:00. «Давай возьмём D с минимальной яркостью, и фоны из 1.6.1 и 2.0.0 тоже. В начале партии фон выбирается случайным образом из трёх и ставится на партию. И еще в таком стиле пробуй придумать фотонов.» <!-- attribution-ok: current chat, 2026-12-29 11:31 +03:00 -->

[OWNER] 11:36 +03:00. «Еще запрос на фичу: прозрачность флагов притяжения убираем. Их поворотов вправо-влево, невозможность в один пиксель установить и разницы в анимации колебания полотнища - оказалось достаточно, чтобы видеть все флаги. Прозрачность излишняя.» <!-- attribution-ok: current chat, 2026-12-29 11:36 +03:00 -->

[OWNER] 11:37 +03:00. «А белый флаг Capture The Flag пусть всё же умеет анимацией плавно поворачивать полотнища влево, если он оказывается прижат к правой границе экрана» <!-- attribution-ok: current chat, 2026-12-29 11:37 +03:00 -->

[OWNER] 11:42 +03:00. «Ты мне покажи еще варианты фонов, может больше чем три возьмем» <!-- attribution-ok: current chat, 2026-12-29 11:42 +03:00 -->

[OWNER] 11:45 +03:00. «E F I можем брать, но чуть темнее. И ты много всяких узоров рисуешь резких - не нравится. Нужно мягче» <!-- attribution-ok: current chat, 2026-12-29 11:45 +03:00 -->

[OWNER] 11:49 +03:00. «Да, помягче хорошо, можно больше мелких деталей добавить, типа звёздочки, как в 1.6.1 и 2.0.0 фонах» <!-- attribution-ok: current chat, 2026-12-29 11:49 +03:00 -->

[AI] Six equal choices. Use 54% for the gentler E, F and I, and add small cool stars. D remains at 60%. Keep both original renders. Sample a fresh view-only stream from the shared seed. A white flag turns over 260 ms, with 8 units of extra clearance before turning back.

[AI] Supersedes item 3 in [bug 50](../bugs/50_DONE_hidden_flags.md) and the always-right direction of the white flag at the right rim. Keep the opaque fabric, different rhythms, facing, spacing and the score overlay's independent fading. Protect the menu and match simulation. Use [the same field images](../homeworks/08_field.md) on every GPU including the tablet in [bug 49](../bugs/49_backdrop_seam.md).

[OWNER] 12:10 +03:00. «И продолжаем делать, тестировать и релизить игру 2.1.0» <!-- attribution-ok: current chat, 2026-12-29 12:10 +03:00 -->

[OWNER] 12:11 +03:00. «Может в гитхабе нужно фото и гиф материалы обновить на свежие зрелищные?» <!-- attribution-ok: current chat, 2026-12-29 12:11 +03:00 -->

[OWNER] 12:13 +03:00. «Можно будет флагу в Capture The Flag сделать чуть-чуть-чуть инерцию, для плавности его движения? Сейчас он жестко привязан к несущему его вирусу и из-за этого флаг резко дергается с движением вируса» <!-- attribution-ok: current chat, 2026-12-29 12:13 +03:00 -->

[AI] Smooth the white flag in the view for 45 ms, with a maximum offset of 3 field units and an immediate reset on pickup, handoff and drop. Keep the actual flag and the dashed ring on the carrier. Refresh the bilingual gallery and GIF with captures of real games.

- [x] Choose with equal probability from the shared match seed. Keep D at the gallery minimum of 60%, both releases at 100%. A rematch draws again and may repeat.
- [x] Keep all flags opaque, including during a drag. Exercise the [battle checks](../testcases/TC_battle_art.md) and offline builds.
- [x] Compare additional proposals separately at 60%. Include E, F and I after the owner's selection and refinements.

[OWNER] 22:36. Use landscape exclusively. [OWNER] 22:41. Show landscape directly, with no rotation prompt or forced pause. Test transformed coordinates and live rotation in the same round. Test 844×390 and 1280×800. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 1759, 2612 -->

[OWNER] 22:37. Render the battlefield across the whole viewport. Check exact canvas bounds, corner placement, hit testing through each readout and the pause button. Do not reserve bars for the HUD. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 1880 -->

## Menu and scarcity

[OWNER] 22:42–22:43. Clean landscape menu with separate settings. Delay the first site, then keep growth sites scarce. Remove bright halos and lifetime rings. [AI] Check the first 179 ticks, first spawn at 180, gaps of 14–20 seconds and at most two sites, with independent lifetime and position. Verify menu, setup, settings, help, pause and return in both languages.

## AI difficulty

[OWNER] 22:30. Supply an intelligence scale. [AI] Five proposed levels change thinking time and target selection, with identical physics, scoring and growth. Test the lowest, middle and highest settings, all intermediate settings, invalid input, storage failures and replay.

[OWNER] Independent personality scale. [AI] Five attitudes to risk, from defensive to aggressive. Compare all 25 choices on identical maps and verify that personality changes target selection without altering reaction cadence or the game rules.

## Movement and KISS

[OWNER] 22:32. Adapt the KARMA theory as interacting simple rules with emergent behaviour. Keep a project digest. [OWNER] 22:52. Superseding 22:38 after play, slow migration and attenuate Brownian motion, make viruses smaller and increase population. [AI] Target 44 units per second, 110 initial units, 720 per side, 12 seconds to test a 380-unit journey. Check net progress and transverse dispersion separately. [AI] Spread friendly neighbours so the colony stays visible under attraction.

## Agent play and initiative

[OWNER] 22:55–22:56. Supply API, CLI and MCP play, play through them and assess the experience. Exercise the same match logic, no privileged flag settings. [OWNER] With a new flag at another growth site the colony must be able to split while the old flag remains. A naive strongest-field choice sent zero of 289 residents to a second site at four distances. [AI] Compare random steps with persistence. [OWNER] 23:01. A thin stream leaves the original swarm gradually. [AI] The owner rejected the scheduled departure approach at 23:02. Each step samples flag direction by gravity and inertia. No assignments or quota. [OWNER] 23:03. A sufficiently distant flag can receive no visitors. Check removal and replanting, equal pulls, old site retention and migration cost.

## Flag choice

[OWNER] Up to ten removable attraction flags per player. Interview 001 covers two simultaneous destinations. [OWNER] 22:26. Consider the gravitational pull of every friendly flag. [OWNER] 22:41. At a fork favour the stronger flag. Apply the later probability decision above. Brownian motion breaks a symmetric tie. Check an off-axis third flag, an exact pole, removal of the last flag and a failed placement followed by retry. [AI] Use a broad, smooth field, keep nearby colonies mobile and limit speed after summation. Tune by play. No final balance, visual identity, network architecture, new tool installation or release in this pass.

[OWNER] 22:47. No flag counter, no circles. Verify motion at the free end, a fixed pole and removal. Use «Игра против ИИ».

## Fullscreen and tempo

[OWNER] 23:21–23:22. Top-right fullscreen toggle and slower motion. Matches currently end too quickly. [AI] Compare the same ten maps with a pilot who holds the nearest point against a balanced level-three opponent. Measure first contact and extinction. Verify organic dispersal and growth, both languages, mobile rotation, pause, denial, retry and browser exit. Preserve equal contact losses and the timed mode.

[OWNER] 23:24. Viruses should survive longer in combat. Keep mutual kills, test a brush, sustained contact, separation, multiple opponents and retry. Validate the rules and observed round durations across seeds. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 5772 -->

[OWNER] 28 December 2026. Supersedes the 23:24 contact rule. Resolve each enemy collision as one immediate mutual kill. Keep allies safe. [Cases](../testcases/TC_contact.md). <!-- attribution-ok: 28 Dec 2026, RemoteLLM request after Resume, enemy swarms mixing -->

[OWNER] 23:29. Enlarge touch removal and allow hold, drag and release. [AI] Test 36 CSS pixels, nearest choice, ten occupied slots, held preview, release, interruption, cancellation and rotated touch. Old influence stays until release.

## Evidence

See [browser, simulation and interface checks](../reports/01_foundation.md).

[AI] 23:31. Fullscreen, slower pacing, contact risk and the flag gesture are implemented. [Measurements and checks](../reports/02_controls_and_pace.md). The earlier travel and population measurements describe the first build.

[OWNER] 23:33. Remove the post-placement removal hint. Check both locales and preserve the ten-flag warning and help. Prepare ten original Gemini prompts individually, with the owner’s musical reference in GOAL.md. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 6449, 6460 -->
