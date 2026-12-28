# Objective state and controls

[AI] Plan 09, phase 1. “Resolve team objectives on simulation ticks.” [Mode evidence](../researches/13_objective_modes.md).

- [x] Replace Hunt in active mode enumeration. Reject invalid durations. Test deadline and threshold on adjacent ticks, with two allies scoring once.
- [x] Exercise simultaneous touch, drop on any death, first legal pickup after a drop and new ownership. Never give a dead unit points. Recheck Immunity and blast ordering.
- [x] Check point ownership, interruption, continuous rates, score and tie. Verify repeatable command snapshots after replay. Keep a single source for simulation rules.
- [x] Verify public state via the command API, CLI and local relay. Simulate late input and compare actual state after rewind. Record owner decisions before a release.
