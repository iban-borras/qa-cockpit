import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { foundIn, profileOf, together } from '../src/chaos.mjs';
import { acquireLock, readLock, StackBusy } from '../src/lock.mjs';
import { sanitizeHar } from '../src/network/sanitize.mjs';
import { followNote, isPending, said } from '../src/notes.mjs';
import { handOff } from '../src/realtime.mjs';

test('a second owner cannot take a live stack, and a released stack is reusable', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-lock-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'qa.lock');
  const take = (who) => acquireLock(file, 'replay', { who, untilExit: false });
  const a = take('Alice');
  assert.throws(() => take('Bob'), StackBusy);
  assert.equal(readLock(file).who, 'Alice');
  a.release();
  const b = take('Bob');
  a.release();
  assert.equal(readLock(file).token, b.token);
  b.release();
  assert.equal(readLock(file), null);
});

test('an action pin moves with its button, never to a different action or person', () => {
  const url = 'http://localhost/chat';
  const frames = (x, label = 'Send', actor = 'bob') => [
    { test: 'T1', step: 'send', actor, seq: 2 },
    { kind: 'action', of: 2, seq: 1, url, marks: [{ kind: 'click', label, url, x, y: 30 }] },
  ];
  const note = { seq: 1, x: 41, y: 31, text: 'Check the button' };
  assert.deepEqual(followNote(note, frames(40), frames(80)), { seq: 1, x: 81, y: 31, anchored: true });
  assert.equal(followNote(note, frames(40), frames(80, 'Delete')), null);
  assert.equal(followNote(note, frames(40), frames(80, 'Send', 'alice')), null);
  // An action added before it in the later run: still the same button, and
  // of two alike, the same one of them.
  const action = (seq, label, x) => ({ kind: 'action', of: 9, seq, url, marks: [{ kind: 'click', label, url, x, y: 30 }] });
  const later = [{ test: 'T1', step: 'send', actor: 'bob', seq: 9 }, action(5, 'Back', 10), action(6, 'Send', 80), action(7, 'Send', 90)];
  assert.deepEqual(followNote(note, frames(40), later), { seq: 6, x: 81, y: 31, anchored: true });
  const twice = [...frames(40), { kind: 'action', of: 2, seq: 3, url, marks: [{ kind: 'click', label: 'Send', url, x: 50, y: 30 }] }];
  assert.deepEqual(followNote({ ...note, seq: 3, x: 51 }, twice, later), { seq: 7, x: 91, y: 31, anchored: true });
  const verify = said(note, { state: 'verify', text: 'Fixed' });
  assert.ok(isPending(verify));
  const closed = said(verify, { state: 'resolved' });
  assert.equal(isPending(closed), false);
  assert.equal(closed.thread[0].text, 'Fixed');
  assert.ok(isPending(said(closed, { state: 'open' })));
});

test('the slow phone demo keeps its seed and separates intermittent and persistent failures', () => {
  assert.deepEqual(profileOf(127, 'alice'), { network: 0, cpu: 1, pushes: 0 });
  assert.deepEqual(profileOf(127, 'bob'), { network: 800, cpu: 1, pushes: 0 });
  const step = (step, status) => ({ test: 'T1', step, status });
  const found = foundIn([
    { round: 0, steps: [step('send', 'passed'), step('read', 'failed')] },
    { round: 1, seed: 127, steps: [step('send', 'failed')] },
    { round: 2, seed: 42, status: 'failed', steps: [], tests: [{ test: 'T1', status: 'timedOut' }] },
  ]);
  assert.deepEqual(found.unstable.map((s) => s.step), ['send']);
  assert.equal(found.unstable[0].failed[0].seed, 127);
  assert.deepEqual(found.always.map((s) => s.step), ['read']);
  assert.equal(found.outside[0].round, 2);
});

test('concurrent actions finish before a failure leaves the step', async () => {
  let done = false;
  await assert.rejects(together(
    async () => { throw Error('failed'); },
    async () => { await new Promise((resolve) => setImmediate(resolve)); done = true; },
  ), /failed/);
  assert.equal(done, true);
});

test('a message obtained from history is distinguished from a live delivery', async () => {
  const event = { t: 120, what: 'server-sent message', pushed: true, carries: ['Hello'] };
  const measure = (got) => handOff({
    actor: 'bob', since: 0, step: 'Read',
    acts: [{ actor: 'alice', t: 100, words: ['Hello'] }],
    from: () => ({ sent: [{ t: 105, what: 'POST /messages' }] }),
    rt: { got }, changes: async () => [{ t: 125, has: true, text: 'Hello' }],
  });
  const live = await measure([event]);
  assert.equal(live.received.ms, 20);
  assert.equal(live.seen.ms, 25);
  const history = await measure([{ t: 119, what: '200 /messages' }]);
  assert.equal(history.live, false);
  assert.equal(history.via, '200 /messages');
});

test('HAR cleanup keeps timing and correlates repeated secrets without storing their values', () => {
  const value = 'demo-value-1234';
  const entry = {
    time: 825, _resourceType: 'fetch',
    request: { url: 'https://example.test/chat', cookies: [{ name: 'sid', value }] },
    response: { content: { mimeType: 'application/json', text: JSON.stringify({ token: value, count: 2 }) } },
  };
  const clean = (bodies) => sanitizeHar({ log: { entries: [structuredClone(entry)] } }, { bodies }).har.log.entries[0];
  assert.equal(clean(false).response.content.text, undefined);
  const result = clean(true);
  assert.equal(result.time, 825);
  assert.ok(!JSON.stringify(result).includes(value));
  const token = result.request.cookies[0].value;
  assert.match(token, /^REDACTED-/);
  assert.deepEqual(JSON.parse(result.response.content.text), { token, count: 2 });
});
