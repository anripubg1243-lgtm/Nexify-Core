import { initialState, step } from '../index.js';

let state = initialState();
function send(event, revision) {
  const before = state;
  state = step(state, event, revision);
  console.log(event, '=>', state.phase, state === before ? '(ignored)' : '');
}

send('wake');
send('transcript', state.revision);
const oldRequest = state.revision;
send('interrupt');
send('transcript', state.revision);
const newRequest = state.revision;
send('reply', oldRequest);
send('reply', newRequest);
send('ended', state.revision);
send('timeout', state.revision);
