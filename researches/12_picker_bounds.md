# Select placement on a rotated field

[OWNER] 2026-12-28 15:02 +03:00 · «Смотри, чтобы выпадайки были "Умными" и не вылазили за пределы экрана, чтобы могли менять направление открытия, чтобы помещаться на экране»

[AI] [MDN picker positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/%3A%3Apicker) describes the implicit anchor and top layer. The game rotates the landscape stage in portrait. A top layer popup needs the same rotation, with the physical viewport coordinates of the control as its origin. Use the larger space along the landscape vertical axis, cap list height there, and reserve an edge margin. Measure opening, last option selection and rotation on Chromium. Keep OS pickers on engines without base-select.
