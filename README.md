# Nexify-Core

A dependency-free JavaScript state machine for voice assistants that take turns
listening and speaking. When a user interrupts one question to ask another,
a late response to the first question must never play over the second.
Nexify-Core gives each phase a revision number so your app can reject stale results.

## Try it

From the project directory, use Node.js 22 or newer. No installation, API key,
network connection or microphone is required.

~~~sh
npm test
npm run demo
~~~

The demo simulates two questions. The first reply is ignored. The second starts
playback, then the assistant listens for a follow-up until a timeout.

## Connect a voice app

~~~js
import { initialState, step } from './index.js';

let state = initialState();
state = step(state, 'wake');
const capture = state.revision;
state = step(state, 'transcript', capture);

async function answer(request, play) {
  const turn = state.revision;
  try {
    const audio = await request();
    const next = step(state, 'reply', turn);
    if (next === state) return;
    state = next;
    const playback = state.revision;
    try {
      await play(audio);
      state = step(state, 'ended', playback);
    } catch {
      state = step(state, 'error', playback);
    }
  } catch {
    state = step(state, 'error', turn);
  }
}
~~~

Call answer once on entry to the thinking phase. Supply a request function
returning audio and a play function that resolves when playback actually ends.

| Event | Accepted in | Next phase |
| --- | --- | --- |
| wake | idle | listening |
| transcript | listening | thinking |
| reply | thinking | speaking |
| ended | speaking | listening |
| error or timeout | any active phase | idle |
| interrupt | any unmuted phase | listening with a fresh revision |
| stop | any unmuted phase | idle |
| mute | any phase | muted |
| unmute | muted | idle |

Use one state per conversation. Capture the revision when starting recognition,
a request, playback or a timer. Pass that original value with transcript, reply,
ended, error and timeout. User controls take effect immediately. Ignored events
return the identical object. Discard old callbacks if replacing a whole session.

The host owns devices and timers. Use the listen and speak flags to start or
stop audio. Cancel existing playback before opening the mic on interruption.
On mute, close capture and stop playback. Schedule your own watchdog for each
phase. This module neither records audio nor runs speech recognition.

## Contributing

Include the event sequence, expected phase and a regression test with changes.
Use synthetic events to reproduce bugs. Keep recordings and credentials private.

MIT licensed. See [LICENSE](LICENSE).
