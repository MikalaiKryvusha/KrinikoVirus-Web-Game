# Working agreements

## Opening a new project chat

[OWNER] 2026-12-28 22:25 +03:00. «ТОЛЬКО В РЕЖИМЕ АВТО ПОЛНОМ, С ОЧЕНЬ СИЛЬНЫМИ УСИЛИЯМИ, НИКАКИЕ ДРУГИЕ РЕЖИМЫ НЕ ДОПУСКАЮТСЯ». <!-- attribution-ok: current chat, 2026-12-28 22:25 +03:00 -->

[OWNER] 2026-12-28 22:26 +03:00. «АВТО, И никогда Авто в проекте!!!!» «Всегда и только ВСЕГДА "АВТО"» <!-- attribution-ok: current chat, 2026-12-28 22:26 +03:00 -->

Every agent opening a new Krinik-O-Virus chat, including a handover, must always select **«АВТО»** (full access) and **«Очень высокие»** reasoning effort (`xhigh`). **«Авто в проекте» is forbidden.** Check both settings before creating the chat. No other combination is allowed. If either setting cannot be selected or verified, do not create the chat. Report the blocker to Nikolai. Creating a chat in another mode is a serious violation of the owner's instructions.

## Project conventions

### Evidence for stronger computer players

[OWNER] 2026-12-30 13:05 +03:00. «Улучшения - доказательный ФАКТ! СТАТИСТИКА должна доказывать на многих прогонах симуляциях, что ИИ с доработкой стал выигрывать ЧАЩЕ.» «Для всего проекта этот критерий фиксируй!» <!-- attribution-ok: current chat, 2026-12-30 13:05 +03:00 -->

Every claimed increase in AI strength across this project must demonstrate more
wins against the previous AI in many simulated matches before release. Withhold
an unproven change from a release that promises stronger AI.

[AI] Before tuning, specify the reference build, target mode, population, primary
win criterion and fresh confirmation maps. Hold game rules, seats, personalities,
levels and initial conditions constant within each comparison. Rotate which side
uses the new brain. Count actual victories, losses, draws and timeouts separately.
Never turn a timeout into a victory. Report sample size, effect and uncertainty
at the map level. Use a separate tuning set. An inconclusive result does not pass.
Retain the commands, seed ranges, candidate identity and counts. Check two, three
and four colonies, and limit the claim to the tested conditions.

### Text and interface

1. For promotional captions, verify both languages through web search and submit the full RU and EN lists to Google Gemini for editorial review. Read mode names and score labels from the shipped game catalogue. Keep the owner's approved slogans verbatim. Check suggestions against the source before applying them. Record the sources and any check that could not run.

[OWNER] 2026-12-29 13:27–13:28 +03:00 · [Trailer wording and provenance](plans/16_trailer_realtime.md#текст-в-кадре). <!-- attribution-ok: current chat, 2026-12-29 13:27 and 13:28 +03:00 -->

[OWNER] 2026-12-28 18:24 +03:00. «Через gh cli работаем!» Use GitHub CLI (`gh`) for GitHub operations in this project. <!-- attribution-ok: current chat, 2026-12-28 18:24 +03:00 -->

[OWNER] 28 December 2026. The game is Krinik-O-Virus. Keep the existing repository slug and local folder. The project lives in its own folder and RemoteLLM entry. Use Russian in chat. Write internal technical documents and code comments in English. Keep player text in both languages and extend through the catalogue. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 9328, 346, 451 -->

- Read GOAL.md and the current plan. Consult the KUIPS sheet and its library before UI work. Keep proposals separate from approved designs. Confirm decisions with the owner. Search for new development tools and get agreement before installing anything.
- Draw our own vectors and textures, implement shaders and sound. Music is a separate Gemini prompt workflow. Preserve attribution. KAIF-LICENSE covers KAIF only. A license for the game has not been chosen.
- Use the common machine voice policy at D:/work/_devtools/silero_tts/VOICE_RULES.md on the owner's machine. Never check in private voice files or local connection details. Use direct HTTPS links verified in a phone viewport.
- Protect frame time. Test changed features through real input, with boundaries, failed actions and retries. Record the device and workload. Never infer hardware results from emulation.
- Use the public KAIF writing portrait locally as AUTHOR_STYLOMETRY.md. Keep it ignored. Check public copy with npm run build.

[OWNER] 2026-12-28 15:58 +03:00. Keep the two matching README headers, approved English and Russian slogans and short descriptions, language anchors, launch URLs, soundtrack attribution and project links. Use actual play for gallery images and motion. The compact game tags describe the game. Leave open-source claims out while the game licence is undecided. See the [common task rules](AGENT_GUIDE.md#before-every-task--checklist). <!-- attribution-ok: current chat, approval and clarifications 1–7 -->

[OWNER] 2026-12-30 00:57 +03:00. Never invite anybody to host the game on another site, neither in the README nor in release notes nor anywhere else on GitHub. «Убери везде на гитхабе текст про "разместить игру на вашем сайте". Мы не призываем к этому. И в релизноутсах такого больше не пиши, и в ридми не пиши.» [AI] Removed from the notes 1.2.0 to 2.2.0 on 30 December 2026. Before publishing run `git grep -n -i "own site\|своём сайте\|web\.zip" -- README.md releases`, it must find nothing. <!-- attribution-ok: current chat, 2026-12-30 00:57 +03:00 -->

[AI] The address of the private page never enters a tracked file, everything in main goes to GitHub. Write the folder, dist/instagram/…, and send the link in the chat. tests/readme.test.mjs looks for such addresses.

[OWNER] 2026-12-28 18:23 +03:00. «Облако тегов ты так и не сделал в репозиторий проекта. А я просил сделать.» [AI] Maintain the GitHub Topics in the repository About section in addition to the compact README tags. <!-- attribution-ok: current chat, 2026-12-28 18:23 +03:00 -->

[OWNER] 2026-12-29 00:57 +03:00. Centre every sign, digit, letter and icon by its optical weight. Measure the centre of the inked area, not the bounding box, and place that point in the middle. tests/centre-browser.mjs measures the marks in the score, the results and on the field. <!-- attribution-ok: current chat, 2026-12-29 00:57 +03:00 -->

[OWNER] 2026-12-29 02:35 +03:00. Work on 2.0.0 runs under strict independent review. Give a fresh reviewer large slices, builds and batches of changes, not every single edit. Verify small edits yourself and collect them into a batch. Repeat until a round is clean. «Не каждую готовую правку, а крупные срезы, билды, пачки» <!-- attribution-ok: current chat, 2026-12-29 02:35 +03:00 -->

[OWNER] 2026-12-29 22:13 and 22:20 +03:00. One judge at a time, and only for a large slice of work. Read its report, fix, then start the next fresh one. Never run several in parallel and never call one for a small edit. This holds for every chat of the project. «Только один ревьювер за раз» «Отсудил, читаешь, чинишь, новый запускаешь» «Запиши в правилах проекта, один судья за раз на крупные срезы работы» <!-- attribution-ok: current chat, 2026-12-29 22:13 and 22:20 +03:00 -->

[OWNER] 2026-12-29 22:55 +03:00. Describe a mode to the player by its idea and its rules, never by how it is built. Say what the fight is about, what earns the win and what the rivals will do. Simple words, as one player tells another. «Не технические данные режима поясняем, а идею и правила режима для игрока.» «Просто, идею, а не механики» His own examples and the short descriptions he dictated word for word stand in [plan 24](plans/24_mode_texts.md). Ask Google Gemini for a draft and check it against them. <!-- attribution-ok: current chat, 2026-12-29 22:55 +03:00 -->

[OWNER] 2026-12-30 00:27–00:28 +03:00. A computer player sees and knows exactly what the player sees on the screen: the sizes of all colonies, the scores, the clock, the carried boosts, the warnings. No level guesses a number that the screen shows. «Игрок видит эти цифры и знает размеры колоний, значит и ИИ должен знать размеры колониц точно» «Что видит игрок на экрана, то и должен видеть и знать ИИ» «То что видно публично на экране - доступная к знанию информация» <!-- attribution-ok: current chat, 2026-12-30 00:27–00:29 +03:00 -->

[OWNER] 2026-12-30 00:37 +03:00. Whenever a rule of the game changes or a new one is added, the computer players are taught it in the same change. «Заводим за правило проекта: каждый раз когда правила меняются, дополняются - ОБЯЗАТЕЛЬНО ДОРАБАТЫВАТЬ ИИ ПОД НОВЫЕ ПРАВИЛА.» <!-- attribution-ok: current chat, 2026-12-30 00:37 +03:00 -->

[AI] The steps, all before the commit that changes a rule or adds a sign to the screen:

1. Name what the player now sees and what now decides, and find it in botTurn() of web/match.js, web/ai.js, imagine() and value() of web/mind.js. Numbers that both sides use stand once in web/boostrules.js or web/objectives.js.
2. Teach the players. Everybody can see it, how often, how soon and how well a level uses it stands in web/skills.js.
3. Add a test that fails while the players do not know the rule.
4. Measure with tools/ai-ladder.mjs and with `node tools/ai-duel.mjs --base HEAD --players 3 --seeds 1-100` against the previous mind, also with two and four colonies. A change that plays worse stays out.

[OWNER] 2026-12-30 00:39 +03:00. «И давай заведём под это хук» <!-- attribution-ok: current chat, 2026-12-30 00:39 +03:00 --> [AI] tools/hooks/ai-follows-rules.mjs stops a commit that changes web/match.js, web/objectives.js or web/boostrules.js without the computer players and a test. When no rule changed, add the line `AI: ` with the reason to the commit message. tests/hooks.test.mjs proves it. A new rule file goes into its RULES list. In Codex approve the hook once in Settings → Hooks.

[OWNER] 2026-12-29 17:37–17:38 +03:00. «Нужно использовать DRY» «для консистентсности использовать те же элементы, что в других местах игры уже реализованы и используются. Делать их универсальными, адаптивными» <!-- attribution-ok: current chat, 2026-12-29 17:37 and 17:38 +03:00 -->

[AI] Before drawing any control, look for it in web/controls.js and the «Shared controls» block of web/style.css. A list goes into `.scrollPane`, an explanation into `.infoButton` + `.infoTip`, a mode symbol comes from `modeIcon()`. If a screen needs a new variant, extend the shared control and move every screen to it in the same change. `node tests/shared-controls-browser.mjs` compares the controls between screens and fails on a native scroll bar.

[OWNER] 2026-12-29 19:59 +03:00. Draw with a single command wherever a single command can do it. Many calls choke mobile GPUs. Anything that repeats per virus goes into one instanced WebGL 2 call, not into a loop of drawImage. Verbatim, sources and measurements in [research 19](researches/19_gpu_swarm.md). <!-- attribution-ok: current chat, 2026-12-29 19:59 +03:00 -->

## Stands, environments and devices

Run `node tests/display-input-browser.mjs` (also `--webkit`) to click the cloth during a Push and a turn, and to observe the first frame after resize. `node tests/online-browser.mjs --local --pad-drop` interrupts automatic pause when a simulated controller disconnects. Run room tests separately.

`node design/gpu/build.mjs` builds the page that measures how many viruses a device draws at 60 frames a second in three ways. `node tools/boost-worth.mjs --seeds 1-60 --mode last` measures what each pickup is worth. `node design/blasts/find.mjs` names maps and moments with telling blasts.

Run `node tests/room-start-browser.mjs` to delay invitation creation and Start against the local worker. `node tests/online-browser.mjs --local --ctf --boosts` checks the 250-point room, rejoin and pause. `node tools/gallery.mjs swarm` checks 108 distinct frames before encoding.

Use `node tests/fps-browser.mjs` and `node tests/fps-browser.mjs --webkit` to check the display preference, actual canvas calls and simulation invariants. The controlled 120 Hz trace measures the renderer, not a physical display.

Run `node tests/timeline-browser.mjs` (also with `--webkit`) for the final report, including the seed 4 KUIPS scenario. Run `node tests/online-browser.mjs --local --results` for two browsers with the local worker clock rewound and advanced to the end of a one-minute game.

This checkout used Node 24 and the existing sibling KUIPS 1.3.1 checkout. Run npm start and open the address it prints. Use npm test and npm run browser. The browser test can use Playwright installed in the project or in KUIPS. No dependencies are required to play. Keep device verification separate from browser emulation.

[OWNER] 28 December 2026 00:14. Open each language section of the single root README with the genre, goal and the way the player controls the colony. Keep the play action prominent. Describe the game as a whole. Leave update notes and implementation details in the project history and developer guide. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 9838 -->

[OWNER] 28 December 2026 00:15. Both README sections repeat the same complete header. Match the cover, title, localized genre, language controls and play button placement. Compare both language sections of KOMP, KUIPS and KrinikCam when revisiting the layout. <!-- attribution-ok: Krinik-O-Virus founding conversation, 27–28 Dec 2026, private RemoteLLM entry 9890 -->

[OWNER] 2026-12-28. Maintain all 15 game locales and both selectors. Increment the build number when game code changes. <!-- attribution-ok: RemoteLLM entries 923, 1053, 1062, 1073 and 1074 -->

[AI] Run `npm run build` after game source changes and commit the generated web/version.js with those changes. See [the build counter](tools/README.md) and [language coverage](researches/04_game_languages.md).

## Environment dossier

Taken 2026-12-28. Refresh after four weeks with the probes below.

| Fact | Value | Probe |
|---|---|---|
| OS and capacity | Windows 11 Pro 10.0.26200, 16 logical processors, 33,341,600 KiB visible | `Get-CimInstance Win32_OperatingSystem`, `[Environment]::ProcessorCount` |
| Consoles | Windows PowerShell 5.1 and PowerShell 7.7.1 use ru-RU, output 65001 and ANSI 1251 in the tool. cmd reported 866. Git Bash 5.2.21 uses C.UTF-8. | `Get-Culture`, `[Console]::OutputEncoding`, `chcp`, `locale` |
| tar, curl and find | System32 in cmd and PowerShell except curl aliases Invoke-WebRequest in 5.1. Git Bash uses /usr/bin for tar and find and /mingw64/bin for curl. | `where.exe`, `Get-Command`, `type` |
| Build and packages | Node 24.15.0, npm 10.8.2, Git 2.43.0.windows.1 in all four shells | `node -v`, `npm -v`, `git --version` |
| Git | autocrlf true, manager helper | `git config --get core.autocrlf`, `git config --get credential.helper` |
| Browser tooling | [EXP-0001](EXPERIENCE.md#exp-0001--2026-12-27----kuips) | `node ../KUIPS/bin/kuips.mjs check` |
