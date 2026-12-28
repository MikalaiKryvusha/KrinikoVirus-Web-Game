# Research 07 — Scene music transitions

> **Created:** 2026-12-28
> **Parent:** [Music player](../plans/02_music.md)
> **Status:** Playback paths checked on build 42
> **Outbound:** —

## 1.6.0 · Browser delivery

[AI] The [playing event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/playing_event) can recur after a delay. As of 1.6.1 start the menu card deadline at the first audible playback and renew it only on actual interaction. In the 113 probe a media seek caused waiting and playing even though the same song continued.

The eight shipped MP3s total 28,365,300 bytes. [Response.blob](https://developer.mozilla.org/en-US/docs/Web/API/Response/blob) resolves after reading the body. Wait for that before starting the next transfer. [Object URLs](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/blob) let the media element read the completed recording throughout the document lifetime. The offline edition already carries data URLs. Keep the private, potentially unbounded upload catalogue and its range requests separate from this fixed set.

[AI] [Range requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests) and [Content-Range](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Range) describe partial responses. The 21:51 and 21:55 instructions require preserving the bytes from interrupted reads. Read the response stream in chunks. Request bytes from the first missing offset and check the returned 206 interval. A 200 response starts at zero. Verify total length and, in secure contexts, SHA-256 against the packaged file before playback. Reset a three-minute inactivity timer after each chunk.

[MDN on play](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/play) documents the promise and permission failures. A track change can complete after another request. Retire old handlers and check the request identity. [Volume](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/volume) is not writable on every device. [Media element sources](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/createMediaElementSource) allow routing a stream through gain on such devices.

The existing audio element is reused by changing its source. That stops the old music before the incoming audio is audible. Overlap the two envelopes, start the incoming ramp on actual playback, keep the player's saved level separate, and prevent an older fade from starting playback after a pause. The clock must be independent of simulation ticks. Both portable variants inline music.js, but only the standalone edition carries tracks.
