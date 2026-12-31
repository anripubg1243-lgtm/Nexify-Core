import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, step } from '../index.js';

const idle = initialState();
const listening = step(idle, 'wake');
const thinking = step(listening, 'transcript', listening.revision);
const speaking = step(thinking, 'reply', thinking.revision);
const active = [listening, thinking, speaking];

test('follow-up listening begins only after playback ends', () => {
  assert.deepEqual(active.map(s => s.phase), ['listening', 'thinking', 'speaking']);
  assert.equal(speaking.listen, false);
  assert.equal(speaking.speak, true);
  assert.equal(step(speaking, 'ended', speaking.revision).listen, true);
});
test('a cancelled request cannot answer a later question', () => {
  const restart = step(thinking, 'interrupt');
  const current = step(restart, 'transcript', restart.revision);
  assert.equal(step(current, 'reply', thinking.revision), current);
  assert.equal(step(current, 'reply', current.revision).speak, true);
});
test('mute survives wake, stop and playback completion', () => {
  const muted = step(speaking, 'mute');
  for (const e of ['wake','stop','ended','interrupt','timeout','error'])
    assert.equal(step(muted, e, muted.revision), muted);
  assert.equal(step(muted, 'unmute').phase, 'idle');
});
test('stop cancels each phase', () => {
  for (const s of active) assert.equal(step(s, 'stop').phase, 'idle');
});
test('errors and watchdogs recover from every active phase', () => {
  for (const s of active) for (const e of ['timeout','error']) {
    assert.equal(step(s, e, s.revision).phase, 'idle');
    assert.equal(step(s, e, s.revision - 1), s);
  }
});
test('missing tokens and duplicate wakes are ignored', () => {
  for (const s of active) for (const e of ['wake','transcript','reply','ended','timeout','error'])
    assert.equal(step(s, e), s);
});
test('invalid events and out-of-phase callbacks are inert', () => {
  for (const e of ['toString','__proto__','ended','reply'])
    assert.equal(step(listening, e, listening.revision), listening);
});
test('old follow-up timer cannot stop a new listen cycle', () => {
  const follow = step(speaking, 'ended', speaking.revision);
  assert.equal(step(follow, 'timeout', listening.revision), follow);
});
test('each transition preserves mutual exclusion and revision order', () => {
  for (const s of [idle, ...active, step(idle,'mute')]) {
    for (const e of ['wake','stop','interrupt','mute','unmute','transcript','reply','ended','timeout','error']) {
      const out = step(s,e,s.revision);
      assert.ok(Object.isFrozen(out));
      assert.ok(!(out.listen && out.speak));
      assert.equal(out.revision, s.revision + Number(s !== out));
    }
  }
});
