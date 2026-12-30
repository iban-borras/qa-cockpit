// Run against a private copy. In particular, changing the suite and resetting
// the chat must leave a developer's sessions, recordings and notes alone.
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from 'playwright';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const bin = path.resolve(here, '../../../packages/qa-cockpit/bin/qa-cockpit.mjs');

async function port() {
  const server = net.createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const n = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return String(n);
}

async function until(check) {
  for (let i = 0; i < 300; i++) {
    const result = await check();
    if (result) return result;
    await wait(100);
  }
  assert.fail(`Timed out waiting for ${check}`);
}

test('a chat followed by the cockpit, reviewed and played again', async (t) => {
  const temp = path.join(here, '.qa-cockpit');
  fs.mkdirSync(temp, { recursive: true });
  const root = fs.mkdtempSync(path.join(temp, 'check-'));
  const cwd = path.join(root, 'qa');
  const out = path.join(cwd, '.qa-cockpit/out');
  fs.cpSync(path.join(here, '../app'), path.join(root, 'app'), { recursive: true });
  fs.mkdirSync(cwd);
  for (const name of ['recordings', 'setups', 'suites', 'fixtures.mjs', 'sessions.setup.mjs', 'playwright.config.mjs']) {
    fs.cpSync(path.join(here, name), path.join(cwd, name), { recursive: true });
  }
  // Two green recordings cannot vouch for a third suite still being written.
  const tags = path.join(cwd, 'suites/tags.json');
  const group = JSON.parse(fs.readFileSync(tags, 'utf8'));
  group.smoke.suites.push('draft');
  fs.writeFileSync(tags, JSON.stringify(group));
  fs.writeFileSync(path.join(cwd, 'suites/draft.md'), '# Draft\n');
  // Keep the example's own node_modules and lockfile within the project root.
  fs.copyFileSync(path.join(here, 'qa-cockpit.config.mjs'), path.join(cwd, 'example.mjs'));
  const config = path.join(cwd, 'qa-cockpit.config.mjs');
  fs.writeFileSync(config, "import example from './example.mjs';\nexport default { ...example, root: '../../..' };\n");
  const env = { ...process.env, QA_COCKPIT_CONFIG: config, QA_APP_PORT: await port(), QA_WHO: 'test' };
  const cli = async (...args) => (await run(process.execPath, [bin, ...args], { cwd, env, windowsHide: true })).stdout;
  await cli('up');
  let server, browser;
  t.after(async () => {
    await browser?.close();
    server?.kill();
    await cli('down');
    if (t.passed) fs.rmSync(root, { recursive: true, force: true });
    else t.diagnostic(`Test files in ${root}`);
  });
  env.QA_COCKPIT_PORT = await port();
  const url = `http://127.0.0.1:${env.QA_COCKPIT_PORT}`;
  const state = () => fetch(url + '/api/state').then((r) => r.json());
  const action = (action) => fetch(url + '/api/action', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, suite: 'chat', tag: 'smoke' }),
  }).then((r) => r.json());
  server = spawn(process.execPath, [bin, 'cockpit', '--no-open'], { cwd, env, stdio: 'inherit', windowsHide: true });
  await until(() => state().catch(() => null));
  const log = await cli('replay', '--tag', 'smoke', '--languages', 'ca', '--network', '--realtime', '--a11y');
  assert.match(log, /2 green, 0 red/);
  assert.doesNotMatch(log, /Dependencies out of date|Timeout 4000ms/);
  assert.match(log, /sign-in screen has no language menu/);
  assert.match(log, /alice → bob/);
  assert.match(await cli('network'), /\/api\/messages/);
  const first = (await state()).runs.find((r) => r.suite === 'chat');
  assert.equal(first.status, 'passed');
  const frames = fs.readFileSync(path.join(out, 'cockpit', first.id, 'frames.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  assert.ok(frames.some((f) => f.kind === 'action' && f.actor === 'alice' && f.file));
  assert.ok(frames.some((f) => f.actor === 'bob' && f.realtime?.seen));
  // Each part of the run was said as it began (cli.mjs, tellPart): the page
  // shows them, and what the cards wait for before the recording.
  const runMeta = (id) => JSON.parse(fs.readFileSync(path.join(out, 'cockpit', id, 'run.json'), 'utf8'));
  assert.deepEqual([runMeta(first.id).parts, runMeta(first.id).part], [['reset', 'setup', 'replay'], 'replay']);

  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'en-GB' });
  await page.goto(url);
  const card = page.locator('#cast [data-actor="bob"].card');
  await card.waitFor();
  assert.match(await page.locator('#groupStrip .verdict').innerText(), /draft/);
  const table = page.locator('#cast');
  // The cards take what the window leaves them over the log's bar, side by
  // side, and the bar stays in the window, folded or open.
  const logBar = async () => page.locator('#logToggle').boundingBox().then((b) => b.y + b.height);
  const alice = page.locator('#cast [data-actor="alice"].card');
  assert.equal((await alice.boundingBox()).y, (await card.boundingBox()).y);
  assert.ok((await card.boundingBox()).width >= 260);
  assert.ok((await logBar()) <= 900, `the log's bar ends at ${await logBar()}`);
  await page.locator('#logToggle').click();
  assert.ok((await logBar()) <= 900, `the folded log's bar ends at ${await logBar()}`);
  await page.locator('#logToggle').click();
  // A narrow screen: one card to a row, as wide as the table, however tall
  // the window. The cards are fitted again on the window's resize, which
  // comes a frame after the new size: measured at once, they were still the
  // wide window's (on Windows wide enough to pass, on Linux not).
  const asWide = async () => (await card.boundingBox()).width > (await table.boundingBox()).width * 0.95;
  for (const height of [880, 1600]) {
    await page.setViewportSize({ width: 440, height });
    await until(asWide);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await card.getByText('Inspect', { exact: true }).click();
  await page.getByText('3 · Bob: sees it arrive', { exact: true }).first().click();
  await page.locator('#insImg').evaluate((img) => img.decode());
  await page.locator('#insTack').click();
  await page.locator('#insImg').click({ position: { x: 80, y: 100 }, force: true });
  await page.locator('#postitText').fill('Check the live message');
  const notes = path.join(out, 'cockpit', first.id, 'notes.json');
  await until(() => fs.existsSync(notes) && fs.readFileSync(notes, 'utf8').includes('Check the live message'));
  assert.match(await cli('notes', first.id), /Check the live message/);

  const doc = path.join(cwd, 'suites/chat.md');
  const original = fs.readFileSync(doc, 'utf8');
  fs.writeFileSync(doc, original.replace('## Runs', '### T4 · New requirement\n\n## Runs'));
  assert.equal((await action('full')).code, 'stale');
  assert.equal((await action('stamp')).code, 'stale');
  assert.equal((await state()).task, null);
  // A group plays what it can, names the stale suite and does not end green.
  const played = await run(process.execPath, [bin, 'replay', '--tag', 'smoke'], { cwd, env, windowsHide: true }).then(() => null, (e) => e);
  assert.equal(played?.code, 2, played?.stderr);
  assert.match(played.stdout, /chat\s+passed over: its recording is stale/);
  assert.match(played.stdout, /two-languages\s+green/);
  assert.match(played.stdout, /Not checked: chat/);
  assert.match(await cli('reset'), /./);
  assert.match(await cli('setup', 'chat'), /2 passed/);
  const setupRun = runMeta((await state()).runs.find((r) => r.suite === 'chat').id);
  assert.deepEqual([setupRun.kind, setupRun.parts, setupRun.part], ['setup', ['setup'], 'setup']);
  fs.appendFileSync(path.join(root, 'app/public/style.css'), '\n#messages { background: gold }\n');
  assert.match(await cli('replay', 'chat', '--allow-stale', '--changes', first.id), /recording has not: T4/);
  const latest = (await state()).runs.find((r) => r.suite === 'chat');
  assert.notEqual(latest.id, first.id);
  const changes = JSON.parse(fs.readFileSync(path.join(out, 'cockpit', latest.id, 'changes.json'), 'utf8'));
  assert.ok(changes.steps.some((step) => step.actor === 'bob' && step.photo?.regions.length));
  assert.match(await cli('notes', latest.id), /Check the live message/);
  // An agent says the note is fixed: the suite has a note to verify, in the
  // list of suites and on its panel, and the filter shows only it.
  const [pinned] = JSON.parse(fs.readFileSync(notes, 'utf8')).notes;
  await cli('notes', 'verify', pinned.id, 'The message shows at once now');
  assert.deepEqual((await state()).runs.find((r) => r.id === first.id).review, { verify: 1, open: 0 });
  await page.reload();
  await page.locator('#pickerBtn').click();
  await until(() => page.locator('#pickerList [data-name="chat"] .chip.review').isVisible());
  assert.equal(await page.locator('#pickerList [data-name="chat"] .chip.review').innerText(), '1 to verify');
  assert.equal(await page.locator('#pickerList [data-name="two-languages"] .chip.review').count(), 0);
  await page.locator('#pickerReviewBtn').click();
  assert.deepEqual(await page.locator('#pickerList .picker-item').evaluateAll((items) => items.map((i) => i.dataset.name)), ['chat']);
  await page.locator('#pickerReviewBtn').click();
  await page.locator('#pickerList [data-name="chat"]').click();
  assert.equal(await page.locator('#suiteStatus .chip.review').innerText(), '1 to verify');
  assert.equal((await action('stamp')).code, 'stale');
  assert.match(await cli('decide', 'chat'), /^GENERATE/);

  fs.writeFileSync(doc, original.replace('# The chat', '# The chat revisited'));
  await page.reload();
  // The default choice favours a suite with an up-to-date recording.
  await page.locator('#pickerBtn').click();
  await page.locator('#pickerList [data-name="chat"]').click();
  await page.locator('#btnRun').click();
  assert.match(await page.locator('#askText').innerText(), /chat/);
  await page.locator('#askButtons [value="no"]').click();
  assert.equal((await state()).task, null);
  await page.locator('#btnRun').click();
  await page.locator('#askButtons [value="yes"]').click();
  await until(async () => (await state()).task);
  await until(async () => !(await state()).task);
  assert.equal((await action('stamp')).ok, true);
  assert.equal((await cli('decide', 'chat')).trim(), 'REPLAY');
});
