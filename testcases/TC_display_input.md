# Pointer targets and the displayed frame

Source: [plan 26](../plans/26_release_301.md), GOAL on removing flags by touching the cloth, and [blast motion](../plans/21_blast_effects.md). [TESTED: 2026-12-30 · testcases/reports/2026-12-30_301.md]

1. D1 smoke. Click the visible cloth of a stationary flag. The flag disappears. While the Push bends the field, click the pixels of the moving cloth. The flag must still disappear. Repeat with touch.
2. D2 transition. Two flags face away from each other. Remove a neighbour, click the exposed side of the remaining flag during the turn. No new flag appears. Check a steady flag at the rim as a control.
3. D3 resize. Change the aspect ratio during play. Read the centre of the first sprite drawn between ticks. It must stay within one unit of the new position at the resize tick. Check interpolation on an unchanged field and margins in a room separately.
4. D4 regressions. Confirm paused positions, dragging, mixed frame rates, reduced motion and disabled WebGL in the existing browser suites.
5. D5 failed request. In a local room disconnect a simulated controller and abort the first pause. Expect one retry after a successful poll, identical pause snapshots, and one press to resume.
6. D6 hold. Send two Escape keydowns without releasing the key. Expect pause, then play only after release and a separate press.
7. D7 control. Count preparation frames with boosts off and two colonies. Expect two scenes, with no change to the cold first pickup when boosts are on.
