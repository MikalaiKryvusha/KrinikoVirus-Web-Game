# Research 03 — Author dialog and build identity
> **Created:** 2026-12-28
> **Parent:** Author button request
> **Status:** Reference and links checked
> **Outbound:** —

The sibling KrinikOblivionModPack checkout provides the reference. In KrinikOblivionLauncher, AboutDialog in KrinikOblivionSetup.cs orders the name, role and labelled full URLs, separated by rules, with a corner close control and Escape. KrinikOblivionText.cs gives both spellings of the name. BuildInfo.g.cs confirms the profile. Use the game's own panel, motion and palette. The game repository comes from the current origin. Only the two requested links belong here.

[SemVer](https://semver.org/) gives the release number. [Android versioning](https://developer.android.com/studio/publish/versioning) distinguishes that from an increasing integer. The requested display combines them. The repository has no game release tags. The first test builds matched the MCP server's 0.1.0 until the version and date were specified in [plan 06](../plans/06_author.md). Fourteen commits touched game sources before this change, counted with `git rev-list --first-parent --count c58a11a -- "web/*.js" "web/*.html" "web/*.css" "rooms/*.mjs" "rooms/*.sql"`.
