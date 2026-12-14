import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { acquireLock, lockFileOf, readLock, StackBusy } from '../src/lock.mjs';
import { processStack } from '../src/process.mjs';

test('every checkout of one stack shares its lock, and says from which folder it is held', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-locks-'));
  const was = process.env.QA_LOCK_DIR;
  process.env.QA_LOCK_DIR = dir;
  t.after(() => {
    if (was === undefined) delete process.env.QA_LOCK_DIR;
    else process.env.QA_LOCK_DIR = was;
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const config = (stack, project) => ({ stack, paths: { project, out: path.join(project, '.qa-cockpit', 'out') } });
  const one = path.join(dir, 'main', 'qa');
  const other = path.join(dir, 'worktree', 'qa');

  // Two checkouts of a compose project: one stack on the machine's Docker.
  const compose = (project) => ({ name: project, compose: { project } });
  const shared = lockFileOf(config(compose('critkeep-qa'), one));
  assert.equal(lockFileOf(config(compose('critkeep-qa'), other)), shared);
  assert.equal(path.dirname(shared), dir);
  assert.notEqual(lockFileOf(config(compose('another'), one)), shared);

  // A process stack is one on its address: another port is another stack.
  const proc = (port) => processStack({ base: new URL(import.meta.url).href, command: 'node', args: ['app.mjs'], app: `http://127.0.0.1:${port}` });
  assert.equal(lockFileOf(config(proc(4310), one)), lockFileOf(config(proc(4310), other)));
  assert.notEqual(lockFileOf(config(proc(4310), one)), lockFileOf(config(proc(4311), one)));

  // A stack of the project's own making that says nothing keeps its lock in <out>.
  assert.equal(lockFileOf(config({ name: 'own', urls() {} }, one)), path.join(one, '.qa-cockpit', 'out', 'qa.lock'));
  assert.equal(lockFileOf(config({ name: 'own', lockKey: 'compose:critkeep-qa', urls() {} }, one)), shared);

  // Taken from one checkout, refused to the other, which is told the folder.
  const held = acquireLock(shared, 'replay chat', { who: 'Claude', untilExit: false, where: one });
  t.after(() => held.release());
  assert.equal(readLock(shared).where, one);
  assert.throws(
    () => acquireLock(shared, 'reset', { who: 'Codex', untilExit: false, where: other }),
    (e) => e instanceof StackBusy && e.message.includes(`from ${one}`),
  );
  // From the same folder, the folder is not said.
  assert.throws(
    () => acquireLock(shared, 'reset', { who: 'Codex', untilExit: false, where: one }),
    (e) => e instanceof StackBusy && !e.message.includes(', from '),
  );
});
