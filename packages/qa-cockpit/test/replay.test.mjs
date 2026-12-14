import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { resolveConfig } from '../src/config.mjs';
import { coverage, decide, listSuites, recordPass, stampRecording } from '../src/suites.mjs';

const bin = fileURLToPath(new URL('../bin/qa-cockpit.mjs', import.meta.url));

test('a changed suite stops direct, filtered, seeded and full replays before touching the stack, and a group plays only what it can', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-replay-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const write = (file, text) => fs.writeFileSync(path.join(cwd, file), text);
  const file = path.join(cwd, 'qa-cockpit.config.mjs');
  const cli = (...args) => spawnSync(process.execPath, [bin, '--config', file, 'replay', ...args], { cwd, encoding: 'utf8' });
  const full = (...args) => spawnSync(process.execPath, [bin, '--config', file, 'full', ...args], { cwd, encoding: 'utf8' });
  write('qa-cockpit.config.mjs', 'export default { stack: { urls() { throw Error("stack reached"); } } };');
  const config = resolveConfig({ stack: { urls() {} } }, file);
  for (const dir of ['suites', 'recordings', 'setups']) fs.mkdirSync(path.join(cwd, dir));
  const doc = '# Chat\n\n### T1 · Message\n\n## Runs\n\n| Date | Who | Result | Notes |\n|---|---|---|---|\n';
  write('suites/chat.md', doc);
  write('suites/tags.json', JSON.stringify({ smoke: { suites: ['chat'] } }));
  write('setups/chat.setup.mjs', '');
  write('recordings/chat.spec.mjs', "test('T1 · Message', () => {});\n");
  assert.equal(cli('chat').status, 2);
  stampRecording(config, 'chat');
  recordPass(config, 'chat', { who: 'test', result: 'green', notes: '' });
  assert.equal(decide(config, 'chat').verdict, 'REPLAY');
  assert.match(cli('chat').stderr, /stack reached/);

  write('suites/chat.md', doc.replace('## Runs', '### T4 · New requirement\n\n## Runs'));
  assert.equal(decide(config, 'chat').verdict, 'GENERATE');
  assert.equal(listSuites(config)[0].status, 'stale');
  assert.deepEqual(coverage(config, 'chat'), { missing: ['T4'], extra: [] });
  for (const args of [['chat'], ['chat', '-g', 'T1'], ['chat', '--chaos-seed', '127'], ['--tag', 'smoke', '--keep-going']]) {
    const r = cli(...args);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /--allow-stale/);
    assert.doesNotMatch(r.stderr, /stack reached/);
  }
  assert.notEqual(cli('--tag', 'smoke', '--allow-stale').status, 0);
  // A full run is refused before its reset and its setup, not after them.
  const refused = full('chat');
  assert.equal(refused.status, 2, refused.stderr);
  assert.match(refused.stderr, /--allow-stale/);
  assert.doesNotMatch(refused.stderr, /stack reached/);
  // With a suite that can play, the group goes on to it instead of refusing.
  write('suites/other.md', '# Other\n\n### T1 · Other\n');
  write('setups/other.setup.mjs', '');
  write('recordings/other.spec.mjs', "test('T1 · Other', () => {});\n");
  stampRecording(config, 'other');
  write('suites/tags.json', JSON.stringify({ smoke: { suites: ['chat'] }, mixed: { suites: ['chat', 'other'] } }));
  assert.match(cli('--tag', 'mixed').stderr, /stack reached/);
  assert.match(cli('chat', '--allow-stale').stderr, /stack reached/);
  assert.match(full('chat', '--allow-stale').stderr, /stack reached/);
  assert.equal(fs.existsSync(config.paths.out), false);
  assert.equal(decide(config, 'chat').verdict, 'GENERATE');
});
