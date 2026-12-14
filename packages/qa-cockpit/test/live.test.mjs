import assert from 'node:assert/strict';
import test from 'node:test';
import { followNote, photoKeys } from '../src/notes.mjs';

test('a note on a live picture follows to the photo of its step, roughly, and a step photo keeps its place', () => {
  const step = (seq, title) => ({ seq, actor: 'alice', test: 'T1', step: title, status: 'passed', marks: [] });
  // The live picture held during step 2 (server.mjs, holdLive): half the
  // window's CSS pixels, the page scrolled down 300.
  const live = { seq: 2, kind: 'live', actor: 'alice', test: 'T1', step: '2 · Alice: reads', status: 'live', marks: [], image: { width: 800, height: 450 }, css: { width: 1600, height: 900 }, scroll: { x: 0, y: 300 } };
  const from = [step(1, '1 · Alice: opens'), live, step(3, '2 · Alice: reads')];
  const to = [step(1, '1 · Alice: opens'), step(2, '2 · Alice: reads')];
  // Not a step's photo: the step photos are numbered as if it were not there.
  assert.equal(photoKeys(from).keyOf.has(2), false);
  assert.deepEqual(followNote({ seq: 2, x: 100, y: 50 }, from, to), { seq: 2, x: 200, y: 400, anchored: false });
  assert.equal(followNote({ seq: 3, x: 10, y: 10 }, from, to).seq, 2);
  // Held between two steps: it follows nowhere, and is said to be missing.
  const between = { ...live, seq: 4, step: '' };
  assert.equal(followNote({ seq: 4, x: 1, y: 1 }, [...from, between], to), null);
});
