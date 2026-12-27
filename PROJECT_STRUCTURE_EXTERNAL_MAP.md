# KrinikoVirus — File map

- GOAL.md, MASTER_PLAN.md, STATUS.md and plans/01_foundation.md track the brief and progress.
- web/ holds the standalone playable KUIPS proposal. index.html and style.css define composition, main.js binds inputs, text.js holds copy, match.js handles rules and paint.js draws the world.
- design/flow-map/ holds the KUIPS manifest, images and library. design/flow-map.html is the generated sheet. README.md uses the game's artwork.
- tools/serve.mjs serves web/ only. tools/check.mjs checks the distribution and text. tests/ covers simulation and browser input.
- .kaif/ contains the deployed framework. npm run kaif:check checks it. See KAIF_FRAMEWORK.md and HOUSE_RULES.md.
