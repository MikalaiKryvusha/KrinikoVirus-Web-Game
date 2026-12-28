# Research 07 — Scene music transitions

> **Created:** 2026-12-28
> **Parent:** [Music player](../plans/02_music.md)
> **Status:** Playback paths checked on build 42
> **Outbound:** —

[MDN on play](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play) documents the promise and permission failures. A track change can complete after another request. Retire old handlers and check the request identity. [Volume](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/volume) is not writable on every device. [Media element sources](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/createMediaElementSource) allow routing a stream through gain on such devices.

The existing audio element is reused by changing its source. That stops the old music before the incoming audio is audible. Overlap the two envelopes, start the incoming ramp on actual playback, keep the player's saved level separate, and prevent an older fade from starting playback after a pause. The clock must be independent of simulation ticks. Both portable variants inline music.js, but only the standalone edition carries tracks.
