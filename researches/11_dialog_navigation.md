# Browser navigation in the menu

[OWNER] 2026-12-28 14:59 +03:00 · «Свайп "назад" и переход "назад" в браузере должен уметь закрывать диалог как и кнопка [<]»

[AI] Use [same-document history entries](https://developer.mozilla.org/en-US/docs/Web/API/History/pushState) and listen to [popstate](https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event) for browser Back, Forward and native navigation gestures. Preserve link fragments and keep credentials and match state out of history. An in-page touch from the edge handles browsers without a native gesture. It must leave the field, lists, range controls and ordinary taps alone. Avoid fake history entries on the first screen.

Check setup → choice → home, settings → music → settings, help, author, invitation, a rotated touch viewport and browser Forward. Back while playing should pause before a player can leave an active game. Use the existing back action for each accessible dialog. Do not silently confirm a start.
