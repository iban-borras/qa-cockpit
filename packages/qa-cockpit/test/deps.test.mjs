import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { depsStale } from '../src/deps.mjs';

test('npm checks the link and registry versions, even when local source moved on', (t) => {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-deps-'));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  const config = { paths: { project, root: project } };
  const pw = 'node_modules/@playwright/test';
  const link = 'node_modules/local';
  const packages = {
    [pw]: { version: '1.63.0' },
    [link]: { link: true, resolved: '../local' },
    '../local': { version: '0.1.0' },
  };
  const write = (file, data) => fs.writeFileSync(path.join(project, file), JSON.stringify(data));
  fs.mkdirSync(path.join(project, pw), { recursive: true });
  fs.mkdirSync(path.join(project, link));
  write(`${pw}/package.json`, packages[pw]);
  write('package-lock.json', { packages });
  const installed = () => write('node_modules/.package-lock.json', { packages });
  packages['../local'].version = '0.18.0';
  installed();
  assert.equal(depsStale(config), null);
  packages[pw].version = '1.62.0';
  installed();
  assert.match(depsStale(config), /1\.63\.0/);
  packages[pw].version = '1.63.0';
  delete packages[link];
  installed();
  assert.match(depsStale(config), /not linked/);
});
