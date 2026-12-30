# EXPERIENCE — development lessons

<!-- classes: kuips-capture, movement-inertia, room-clock, birth-drought, enemy-contact, guest-confirmation, svg-insets, picker-rotation, menu-history, archive-eol, marker-visibility, overlay-layout, forward-model, crowd-jitter, optical-centre, scripted-path, skill-scale, rating-noise, trailer-speed, object-shape, engine-tie -->

## Entries

### EXP-0048 · 2026-12-30 · ❌→✅ · #rendering #controls
class: marker-visibility

**Lesson:** A drawn flag can move under a stationary cursor. **Trigger:** changing the camera, flag geometry or interpolation. **Repro:** `node tests/display-input-browser.mjs`. **Mechanization:** mechanized: click the colour of the cloth and sample the first sprite after a resize.

### EXP-0049 · 2026-12-30 · ❌→✅ · #room #pause
class: room-clock

**Lesson:** An automatic pause can fail before the relay receives it. **Trigger:** changing controller-loss handling. **Repro:** `node tests/online-browser.mjs --local --pad-drop`. **Mechanization:** mechanized: drop a request, require a poll, a shared snapshot and one resume.

### EXP-0047 · 2026-12-30 · ❌→✅ · #rendering #shader
class: marker-visibility

**Lesson:** A travelling front can hide missing fire or mist. **Trigger:** changing a multi-stage effect. **Repro:** `node tests/blast-browser.mjs`. **Mechanization:** mechanized: the test checks submitted integer precision, hot and cool pixels, and the empty field at the end.

### EXP-0046 · 2026-12-30 · ❌→✅ · #rendering #performance
class: draw-cost

**Lesson:** Compiling a shader early does not make its first draw free, and a prepared picture still has to be made and uploaded once. Averages and warmed benchmarks hide it. Play a fresh page, log every gap between two frames together with what has just appeared on the field, then paint everything once behind a screen that stands still, with the real picture on top in the same frame. **Repro:** `node tests/blast-browser.mjs`. **Mechanization:** mechanized: the suite counts pictures, uploads and shaders after the first pickup.

### EXP-0045 · 2026-12-30 · ❌→✅ · #ai #delivery
class: engine-tie

**Lesson:** Rounding the goal of a computer player does not keep a room together when the choice between two equal candidates hangs on the last bit of a sine. Round the score before comparing. Browser runs find it by luck, one Hunt in eight. Nudging the last bit of Math in one engine finds it at once. The first fix covered only the loops that looked alike, a sort of two mirrored places had the same fault. List every comparison that picks the best one, whatever its form, and every threshold that values can meet exactly. Nudging Math does not reach the operator `**`, and engines disagree on it for every exponent but two. **Repro:** `node --test --test-name-pattern "last bit" tests/mind.test.mjs`. **Mechanization:** mechanized: the same test.

### EXP-0043 · 2026-12-30 · ✅ · #performance #ai
class: object-shape

**Lesson:** Fields that a virus got later in life gave the array viruses of many shapes, and every access in the physics became a slow lookup. Creating all fields at birth made the whole simulation run twice as fast with the same result to the last virus. Profile with `node --prof` and look for `LoadIC_Megamorphic` before you optimise formulas. **Repro:** compare the hash of a few matches before and after. **Mechanization:** subject-lesson, the comment stands at spawn() in web/match.js.

### EXP-0044 · 2026-12-30 · ❌→✅ · #ai
class: rating-noise

**Lesson:** Forty matches said a new Hunt mind wins 42% where even is 33%. A hundred and sixty said 25%, it was worse. Judge no change of the computer players below two hundred matches, and measure with three and four colonies too, since two hide what several rivals reveal. **Repro:** `node tools/ai-duel.mjs --base HEAD --modes hunt --players 3 --seeds 1-100`. **Mechanization:** mechanized: tools/ai-duel.mjs prints whether the gap exceeds the error.

### EXP-0041 · 2026-12-29 · ❌→✅ · #rendering #recovery
class: draw-cost

**Lesson:** WEBGL_lose_context takes one context and leaves every 2D canvas intact. When the graphics process of the browser really ends, the prepared pictures go blank too, and a fresh context copies blank pictures. Keep prepared canvases on a shelf that `contextrestored` of the visible canvas clears, and test with `Browser.crashGpuProcess` of the DevTools protocol. Ask `isContextLost()` at the start of a frame, the event comes later. **Repro:** `node tests/recovery-browser.mjs`. **Mechanization:** mechanized: the same suite.

### EXP-0042 · 2026-12-29 · ❌→✅ · #ai
class: forward-model

**Lesson:** A model of whole groups hides the one virus that matters. The owner saw a Grandmaster drive its Queen away alone. Give the Queen and the flag carrier a group of their own as soon as they leave the swarm, then the plan values their guards by itself. **Repro:** `node --test tests/hunt.test.mjs tests/mind.test.mjs`. **Mechanization:** mechanized: the same tests.

### EXP-0039 · 2026-12-29 · ❌→✅ · #sound #audio
class: small-speaker

**Lesson:** Equal loudness by bending peaks makes pure tones rattle on a tablet, and a heart at 45 to 80 Hz only makes its membrane flap. Keep tonal sounds free of saturation, cut them below 85 Hz, put the body of a beat between 90 and 600 Hz. A lone smooth pressure pulse is heard as a bass drum, struck partials as bells, sliding tones as a blaster. **Repro:** `node design/sounds/build.mjs`, `clean:true` in a recipe. **Mechanization:** mechanized: render() never bends a recipe marked clean and cuts its bass.

### EXP-0040 · 2026-12-29 · ❌→✅ · #delivery #demo
class: slow-link

**Lesson:** The offline file starts only when all 52 MB have arrived. Over a relayed Tailscale link the owner saw an endless loading screen, while every local check was instant. Publish separate files and test the page at 3 Mbit/s. **Repro:** `node tools/preview.mjs`, then throttle the network. **Mechanization:** mechanized: tools/preview.mjs publishes separate files.

### EXP-0038 · 2026-12-29 · ✅ · #rendering #performance #shader
class: draw-cost

**Lesson:** Before rewriting effects as shaders, put a batch behind the calls they already make. An object with drawImage(), globalAlpha and globalCompositeOperation fills one instance buffer, the effects stay untouched and the old path stays as the fallback. 8873 commands became 3, a frame 10 to 20 times cheaper. Light that adds needs its own layer. Avoid rest parameters and DOM getters in a call that runs ten thousand times a frame. **Repro:** `node tests/swarm-browser.mjs`. **Mechanization:** mechanized: both ways are compared and the commands counted.

### EXP-0036 · 2026-12-29 · ❌→✅ · #rendering #performance
class: draw-cost

**Lesson:** Copying prepared pictures is cheap only while the picture stays the same. Alternating between the pictures of four colonies cost 37 ms a frame, colony after colony 16 ms. Measure on an idle machine, one page per case, and drain the GPU through a tiny second canvas. Reading the main canvas makes Chrome fall back to software. **Repro:** 2880 viruses, tests/auras-browser.mjs scene. **Mechanization:** mechanized: carriers() draws by colony, tests/swarm-browser.mjs counts the commands.

### EXP-0037 · 2026-12-29 · ✅ · #video #demo
class: staged-scene

**Lesson:** A staged blast missed the crowd, since the scout died before the pickup counted. Search real matches for the moment instead, replay the map in the page and assert the same tick. **Repro:** `node design/blasts/find.mjs`, then record.mjs. **Mechanization:** mechanized: record.mjs stops when the blast differs.

### EXP-0035 · 2026-12-29 · ❌→✅ · #rendering #shader
class: marker-visibility

**Lesson:** A shader that fails to compile falls back to the plain drawing without a word. The picture looked plausible and only the changed shape gave it away. Judge a new effect by the profile of its rim and an eightfold amplified crop, a plain screenshot hides contours of one or two steps. **Repro:** `node tests/looks-browser.mjs`. **Mechanization:** mechanized: the aura case checks that the shader ran and that its rim has no step.

### EXP-0034 · 2026-12-29 · ❌→✅ · #interface #browser
class: overlay-layout

**Lesson:** Styles bound to ids (#musicInfo) invite a copy on the next screen. Bind a control to a class at birth and compare its computed style between screens. Two test servers started right after an edit also race for web/version.js, so run `npm run build` before parallel suites. **Repro:** `node tests/shared-controls-browser.mjs`. **Mechanization:** mechanized: equal hints and no native bars.

### EXP-0031 · 2026-12-29 · ❌→✅ · #rendering #clock
class: room-clock

**Lesson:** Count canvas draws and simulation steps separately. A half-millisecond tolerance dropped frames on integer clocks. A slow launch also lowered the first refresh estimate. **Repro:** `node --test tests/frames.test.mjs`, `node tests/fps-browser.mjs`. **Mechanization:** mechanized: phase shifts and 1 and 2 ms quantization, startup recovery, identical matches at three rates.

### EXP-0032 · 2026-12-29 · ❌→✅ · #drag #pause
class: movement-inertia

**Lesson:** Redrawing a pause before cancelling a drag freezes the lifted flag at the wrong position. **Repro:** `node tests/drag-browser.mjs`. **Mechanization:** mechanized: the held-drag pause checks the actual pole and rendered flag.

### EXP-0033 · 2026-12-29 · ❌→✅ · #results #browser
class: overlay-layout

**Lesson:** Mounting a legend resizes the plot vertically. Wait for both dimensions of the SVG viewBox before reading its paths. **Repro:** `node tests/online-browser.mjs --local --results`. **Mechanization:** mechanized: the room and timeline fixtures.

### EXP-0030 · 2026-12-29 · ❌→✅ · #layout #results
class: overlay-layout

**Lesson:** Four zero scores fit where four Survival records clipped the fourth button and end of the plot. Exercise all team names at once with full-length values. **Repro:** `node tests/timeline-browser.mjs`. **Mechanization:** mechanized: both chart states in 15 locales.

### EXP-0029 · 2026-12-29 · ❌→✅ · #touch #results
class: menu-history

**Lesson:** A custom slider can start inside the 26 px Back zone. Check the active tab after touchend, as well as the readout during a drag. **Repro:** `node tests/timeline-browser.mjs`. **Mechanization:** mechanized: Chromium touch dispatch at 568×320.

### EXP-0028 · 2026-12-29 · ✅ · #results #room #layout
class: overlay-layout

**Lesson:** Scope shared score table styling by state. The old visible-table selector shrank the new panel and clipped Korean survival records. A shared pause digest also excludes the local report, so compare both clients' event ticks and curves after rewinding.
**Repro:** `node tests/results-browser.mjs`, `node tests/online-browser.mjs --local --results`.
**Mechanization:** mechanized: both browser scripts, plus tests/timeline-browser.mjs for the four-team case.

### EXP-0027 · 2026-12-29 · ❌ · #video #movement
class: trailer-speed

**Lesson:** The original trailer passed timing and frame-difference checks but Bloom squeezed 23 seconds of play into 3.43 seconds. Inspect simulation time as well as export time. Pick an event that fits the shot, then use one game tick per frame at 60 fps. See [scenario 16](plans/16_trailer_realtime.md).
**Repro:** `node design/trailer/render.mjs --stills` checks the tick sequence and the actual events of every scene.
**Trigger:** Planning or editing gameplay in a trailer. **Not for:** graphics, scorecards and intentional stills.
**Mechanization:** mechanized: design/trailer/render.mjs

### EXP-0026 · 2026-12-29 · ✅ · #ai #measurement
class: rating-noise

**Lesson:** The same brains rated on two sets of maps gave −312…258 and −173…163. Matches on one map are not independent, so the printed error is too small. Compare two brains on the same maps, fit one rating to all pairs of levels at once, and use forty maps for a number that gets published. At the top a single knob hardly matters, ten variants of the Grandmaster all stayed within ±7%.
**Repro:** `node tools/ai-ladder.mjs --modes last --seeds 6101-6108`, then `--seeds 8001-8010`.
**Mechanization:** mechanized: tools/ai-ladder.mjs.

### EXP-0025 · 2026-12-29 · ✅ · #ai
class: skill-scale

**Lesson:** Skills that switch on at a level hide in comparisons all over the code. Keep every curve in one table, let a yes-or-no technique happen with the frequency and the neatness of the level, hold each draw for some seconds and derive it from public numbers so that rooms stay in step. Curves that rise slowly at first and faster near the top give equal steps of strength.
**Repro:** `node --test tests/skills.test.mjs`, `node tools/ai-log.mjs --levels 7,5,3,1`.
**Mechanization:** mechanized: tests/skills.test.mjs refuses a comparison of a level with a number.

### EXP-0024 · 2026-12-29 · ❌→✅ · #ai
class: forward-model

**Lesson:** A constant for the end of a match beside a logarithm for sizes made extinction look better than a small colony. Put decided ends far beyond the range of the running score, and test the most outnumbered position. Fit the speed of a fight on continuations of real matches with frozen flags, staged duels alone gave more than twice the true rate.
**Repro:** `node --test --test-name-pattern "own end|two swarms" tests/mind.test.mjs`. See [bug 52](bugs/52_DONE_ai_doom.md).
**Mechanization:** mechanized: the same tests.

### EXP-0023 · 2026-12-29 · ❌→✅ · #browser #tests
class: scripted-path

**Lesson:** A browser check that waits a fixed number of frames encodes one path of the swarm. Any change of spacing or of the computer player breaks it. Follow the event and assert the rule. Pick maps by a headless search when a pickup has to be reachable. Several test servers may run together only while web/ matches its build stamp.
**Repro:** `node tests/hunt-browser.mjs`, `node tests/boost-browser.mjs`.
**Mechanization:** mechanized: both scripts follow events since 2.0.0.

### EXP-0022 · 2026-12-29 · ✅ · #layout
class: optical-centre

**Lesson:** An inline SVG without a size overflows a small grid cell and pushes its ink off centre. Compare the centroid of the drawn ink with the drawn circle, not with the layout box, because a composited layer can snap by half a pixel.
**Repro:** `node tests/centre-browser.mjs`.
**Mechanization:** mechanized: the same script.

### EXP-0021 · 2026-12-29 · ❌→✅ · #movement
class: crowd-jitter

**Lesson:** One almost full correction per pair throws a dense crowd back and forth. Three passes of a quarter correction over the same pairs keep the radius and calm the core sixfold, at the same cost.
**Repro:** the table in testcases/reports/2026-12-29_200.md.
**Mechanization:** subject-lesson

### EXP-0020 · 2026-12-29 · ❌→✅ · #ai
class: forward-model

**Lesson:** Tuning weights of a utility score hit a ceiling, every ablation stayed inside the noise. A forward model of whole groups with the constants of the game foretold sizes within x1.23 and chose the better move in 24 of 24 boost duels without a rule about boosts. Validate the model against real play first, then let it decide. Look on until a fight settles. Judge strength on at least 80 matches a pair, 24 matches carry ±20 points.
**Repro:** `node --test tests/mind.test.mjs`, `node tools/ai-log.mjs --mode last --levels 7,4 --seeds 1-10 --explain 25`.
**Mechanization:** mechanized: tests/mind.test.mjs and tools/ai-log.mjs.

### EXP-0019 · 2026-12-28 · ❌→✅ · #music #browser
class: overlay-layout

**Lesson:** A playback request and the first audible frame can be far apart. A player can open and dismiss the card manually in that interval. Keep the dismissal with the selected recording across retries.
**Repro:** `node tests/music-swipe-browser.mjs` holds the battle song, presses M, swipes and releases the response. Build 128 showed the record again. On 129 it happened after a skip or rating change. On 130 all three paths kept the card hidden.
**Mechanization:** mechanized: [pending swipe](tests/music-swipe-browser.mjs) and [denied autoplay, gain and first presentation](tests/home-player-browser.mjs).

### EXP-0018 · 2026-12-28 · ❌→✅ · #music #browser
class: overlay-layout

**Lesson:** A late playing event can restart the presentation timer. Wait past dismissal, induce a real media wait and resume, then check whether the player remains offscreen.
**Repro:** `node tests/home-player-browser.mjs`.
**Mechanization:** mechanized: [fullscreen and repeated resume](tests/home-player-browser.mjs), [failed transfer and user cancellation](tests/music-queue-browser.mjs).

### EXP-0017 · 2026-12-28 · ❌→✅ · #room #drag
class: room-clock

**Lesson:** Two clients may agree on an incorrect final position. Drop intermediate commands and responses, force a revision race and inject a storage exception. Check the replayed position against the user's release point.
**Repro:** `node --test tests/rooms.test.mjs`.
**Mechanization:** mechanized: [ordered retries, old clients and long-history checks](tests/rooms.test.mjs).

### EXP-0016 · 2026-12-28 · ❌→✅ · #music #browser
class: overlay-layout

**Lesson:** Compare the same panel before, during and after a floating widget appears. Testing for non-overlap alone missed a 59 px displacement and a permanently visible record.
**Repro:** `node tests/results-browser.mjs` and `node tests/music-settings-browser.mjs`.
**Mechanization:** mechanized: [panel centre and idle dismissal](tests/results-browser.mjs) and [fixed controls during preview](tests/music-settings-browser.mjs).

### EXP-0015 · 2026-12-28 · ❌→✅ · #browser #rendering
class: marker-visibility

**Lesson:** Compare an opaque part of the site, pole and cloth against an empty-field reference. On build 71 the swarm changed the gold sample to teal while leaving the pole intact. Vary only the expiry of a single site to detect opacity leaking to neighbours.
**Repro:** `npm run browser` and `node tests/effects-browser.mjs`.
**Mechanization:** mechanized: [dense-swarm checks](tests/browser.mjs) and [independent warnings](tests/effects-browser.mjs) cover both cases.

### EXP-0014 · 2026-12-28 16:55 +03:00 · #release #git
class: archive-eol

**Lesson:** Windows line ending conversion affected a ZIP made with git archive. Compare every uncompressed entry with its Git blob and the downloaded artifact with the upload. See the [release report](testcases/reports/2026-12-28_120_public.md).
**Mechanization:** mechanized: `git -c core.autocrlf=false archive --format=zip --output=dist/game-web.zip v1.2.0:web` preserves line endings. Substitute the intended tag and output for a new release. Verify the 1.2.0 release ZIP with the command below. Check Pages separately with `git diff --exit-code --quiet v1.2.0:web 'origin/gh-pages^{tree}'`.

```powershell
python.exe -c "import subprocess as sp, zipfile as z; a=z.ZipFile('dist/release-1.2.0/Krinik-O-Virus-1.2.0-web.zip'); files=sp.check_output(['git','ls-tree','-r','--name-only','v1.2.0:web']).decode().splitlines(); assert sorted(files)==sorted(n for n in a.namelist() if not n.endswith('/')); assert all(a.read(n)==sp.check_output(['git','show','v1.2.0:web/'+n]) for n in files); print(len(files))"
```

### EXP-0013 · 2026-12-28 15:50 +03:00 · #movement #combat
class: enemy-contact

**Lesson:** A gap between defenders is a valid route. Only actual contact should kill. The pursuit behaviour in EXP-0007 was removed by the owner's 15:20 correction. Compare identical noise and flag paths with an opponent 32 and 500 units away.
**Mechanization:** mechanized: `node --test tests/front.test.mjs` checks both the clear gap and the cost of crossing defenders on the actual path.

### EXP-0012 · 2026-12-28 15:13 +03:00 · #controls #browser
class: menu-history

**Lesson:** A single Back is insufficient evidence. Exercise Back, resume and Back again beyond the depth of the menu. Tap immediately after a swipe.
**Mechanization:** mechanized: `node tests/navigation-browser.mjs` runs this in two orientations.

### EXP-0011 · 2026-12-28 15:13 +03:00 · #controls #touch
class: picker-rotation

**Lesson:** An open select can focus an OPTION. On rotation, resolve the owning SELECT before measuring its bounding box. Transparent colour pickers also need a clipped hit area.
**Mechanization:** mechanized: `node tests/pickers-browser.mjs` keeps the picker open during rotation. `node tests/interface-browser.mjs` taps the adjacent team picker.

### EXP-0010 · 2026-12-28 · ❌→✅ · #readme #layout
class: svg-insets

**Lesson:** A centred outer button can hide an off-centre face. Measure the rendered rim at all four edges.
**Mechanization:** mechanized: `node tests/readme-browser.mjs` checks two languages at three widths.

### EXP-0009 · 2026-12-28 · ❌→✅ · #network #gamepad
class: guest-confirmation

**Lesson:** A held button spans frames while all confirmation buttons may be disabled. Skip focus traversal when the list is empty.
**Mechanization:** mechanized: `node tests/online-browser.mjs --local --boosts` holds A across a delayed response.

### EXP-0008 · 2026-12-28 · ❌→✅ · #boosts #combat
class: enemy-contact

**Lesson:** A pulse must resolve only newly touching pairs. Rechecking the entire field can spend a distant survivor's protection twice.
**Mechanization:** mechanized: `node --test tests/boosts.test.mjs` checks pulse isolation and final state after knockback.

### EXP-0007 · 2026-12-28 · ❌→✅ · #combat #movement
class: enemy-contact

**Lesson:** A contact-distance check misses passages between defenders. Count surrounded survivors and test the same gap with a lone scout and a stronger column.
**Repro:** `node --test tests/front.test.mjs`
**Mechanization:** mechanized: `tests/front.test.mjs` checks penetration, cost and close-range pursuit.

### EXP-0006 · 2026-12-28 · ❌→✅ · #combat #boosts
class: enemy-contact

**Lesson:** Contact leaves dead units in the list until compaction. Ignore them when choosing a reachable spawn point, awarding items and applying a wave.
**Repro:** `node --test --test-name-pattern "pair lost" tests/boosts.test.mjs`
**Mechanization:** mechanized: `tests/boosts.test.mjs` checks a three-team spawn with one surviving side in range.

### EXP-0005 · 2026-12-28 · ❌→✅ · #combat #movement
class: enemy-contact

**Lesson:** Equal kill counts can hide living enemies in contact. Check all surviving enemy pairs after each step of a flag-driven encounter. Group by colony, since births append to the unit list.
**Repro:** `node --test --test-name-pattern "two swarms" tests/rules.test.mjs`
**Mechanization:** mechanized: `tests/rules.test.mjs` catches the old rule at tick 572.

### EXP-0004 · 2026-12-28 · ❌→✅ · #growth #recovery
class: birth-drought

**Lesson:** A small colony could stay at a site without a birth for more than five seconds. A per-colony occupancy deadline caps the wait at two seconds. Reset it on vacancy and do not bypass the population cap.
**Repro:** `node --test tests/roster.test.mjs`
**Mechanization:** mechanized: `tests/roster.test.mjs` exercises one, two and six residents and interruption.

### EXP-0003 · 2026-12-28 · ❌→✅ · #network #pause
class: room-clock

**Lesson:** A local pause previously left the guest playing. Equal counters alone also missed a clock difference. Pause via the relay, repaint the counters and compare the tick and the unit-state digest at both clients.
**Repro:** `node tests/online-browser.mjs --public` creates a real temporary room on the published service. The offline protocol test is `node --test tests/rooms.test.mjs`.
**Mechanization:** mechanized: `tests/online-browser.mjs` checks invitation recovery, acknowledgement, input and synchronized pause.

### EXP-0002 · 2026-12-28 · ❌→✅ · #movement #stochastic
class: movement-inertia

**Lesson:** A directional multiplier raised to the fifth power could overwhelm a threefold distance advantage. Test the same fork both from rest and with a full opposing velocity. Reverse insertion and move a flag to reproduce the same configuration. Keep a separate generator for site events so match comparisons use the same resource sequence.
**Repro:** `node --test tests/rules.test.mjs`
**Mechanization:** mechanized: `tests/rules.test.mjs` compares the fork and insertion orders.

### EXP-0001 · 2026-12-27 · ✅ · #kuips
class: kuips-capture

**Lesson:** The existing KUIPS checkout provides both its CLI and Playwright. Use it without adding dependencies to the game. Regenerate the sheet from the playable proposal so the controls and images stay together.
**Repro:** See design/README.md. Run `node ../KUIPS/bin/kuips.mjs check`.
**Mechanization:** subject-lesson
