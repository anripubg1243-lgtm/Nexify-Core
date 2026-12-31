/**
 * Pure turn coordinator. Keep one state per conversation.
 * Every accepted transition invalidates all callbacks from the previous phase.
 */
function snapshot(phase, revision) {
  return Object.freeze({
    phase, revision,
    listen: phase === 'listening',
    speak: phase === 'speaking'
  });
}

export function initialState() {
  return snapshot('idle', 0);
}

const transitions = new Map([
  ['listening', new Map([['transcript', 'thinking'], ['timeout', 'idle']])],
  ['thinking', new Map([['reply', 'speaking'], ['timeout', 'idle']])],
  ['speaking', new Map([['ended', 'listening'], ['timeout', 'idle']])]
]);

/**
 * User controls are immediate. For asynchronous events, supply the revision
 * captured when the operation started. Ignored events return the same object.
 */
export function step(state, event, revision) {
  const next = phase => snapshot(phase, state.revision + 1);
  if (event === 'mute') return state.phase === 'muted' ? state : next('muted');
  if (state.phase === 'muted') return event === 'unmute' ? next('idle') : state;
  if (event === 'stop') return state.phase === 'idle' ? state : next('idle');
  if (event === 'wake') return state.phase === 'idle' ? next('listening') : state;
  if (event === 'interrupt') return next('listening');
  if (revision !== state.revision) return state;
  if (event === 'error' && state.phase !== 'idle') return next('idle');
  const target = transitions.get(state.phase)?.get(event);
  return target ? next(target) : state;
}
