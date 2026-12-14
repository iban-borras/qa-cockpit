import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { foundIn, readRound } from '../src/chaos.mjs';
import { devServerOfUrl } from '../src/devserver.mjs';

test('a race search on a development server says so, from what the rounds saw', (t) => {
  assert.equal(devServerOfUrl('http://127.0.0.1:3100/@vite/client'), 'Vite');
  assert.equal(devServerOfUrl('http://localhost:3000/_next/static/development/_buildManifest.js'), 'Next.js');
  assert.equal(devServerOfUrl('http://localhost:8080/sockjs-node/info'), 'webpack');
  assert.equal(devServerOfUrl('http://127.0.0.1:3100/assets/index-BbPCDsdi.js'), null);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-chaos-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const log = (name, lines) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, `${lines.map((l) => JSON.stringify(l)).join('\n')}\n`);
    return readRound(file);
  };
  const step = (status) => ({ kind: 'step', test: 'T1 · Session', step: '4 · Bernat: sees the call', status, error: status === 'passed' ? null : 'Timeout 15000ms' });
  const zero = log('round-0.jsonl', [step('passed')]);
  const slow = log('round-1.jsonl', [{ kind: 'person', person: 'bernat', profile: { network: 800, pushes: 0, cpu: 1 } }, { kind: 'dev', server: 'Vite' }, step('failed')]);
  assert.equal(zero.devServer, null);
  assert.equal(slow.devServer, 'Vite');
  const found = foundIn([
    { round: 0, seed: null, status: 'passed', ...zero },
    { round: 1, seed: 1942, status: 'failed', ...slow },
  ]);
  assert.equal(found.devServer, 'Vite');
  assert.equal(found.unstable.length, 1);
  // A built front: nothing said.
  assert.equal(foundIn([{ round: 0, seed: null, status: 'passed', ...zero }]).devServer, null);
});
