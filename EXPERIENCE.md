# EXPERIENCE — development lessons

<!-- classes: kuips-capture, movement-inertia, room-clock, birth-drought, enemy-contact, guest-confirmation, svg-insets -->

## Entries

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
