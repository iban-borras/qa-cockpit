// What a run's notes leave, and to whom (notes.mjs, reviewTally): the list
// of suites marks those with notes to verify, and leaves out the notes
// pinned before notes could be closed and untouched since.
import assert from 'node:assert/strict';
import test from 'node:test';
import { FOLLOW_SINCE, reviewTally } from '../src/notes.mjs';

const note = (state, createdAt = '2026-12-20T10:00:00.000Z', text = 'Look at this') => ({
  id: `n-${Math.random().toString(36).slice(2, 8)}`,
  seq: 1,
  actor: 'alice',
  x: 10,
  y: 10,
  text,
  createdAt,
  updatedAt: createdAt,
  ...(state ? { state } : {}),
});

test('notes to verify and open, the closed and the unwritten left out', () => {
  const notes = [note('verify'), note('verify'), note(null), note('resolved'), note('dismissed'), note('verify', undefined, '  ')];
  assert.deepEqual(reviewTally(notes), { verify: 2, open: 1 });
});

test('notes pinned before notes could be closed say nothing, unless answered since', () => {
  const before = new Date(Date.parse(FOLLOW_SINCE) - 86_400_000).toISOString();
  const answered = { ...note('verify', before), thread: [{ id: 't-1', at: '2026-12-10T09:00:00.000Z', by: 'Claude', text: 'Fixed', state: 'verify' }] };
  assert.deepEqual(reviewTally([note(null, before), note('verify', before)]), { verify: 0, open: 0 });
  assert.deepEqual(reviewTally([answered, note(null, before)]), { verify: 1, open: 0 });
  assert.deepEqual(reviewTally([note('verify', FOLLOW_SINCE)]), { verify: 1, open: 0 });
});
