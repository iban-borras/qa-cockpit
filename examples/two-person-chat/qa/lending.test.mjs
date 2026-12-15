// A capture of a person's page lends its frames to the cockpit's live view
// (qa-cockpit/worker: sharedFrames, liveFrame, ownFrames), by the page or by
// the person's name. Against a stand-in cockpit that says Alice is watched
// and keeps the live frames it is sent.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));

async function until(check) {
  for (let i = 0; i < 100; i++) {
    const result = await check();
    if (result) return result;
    await wait(100);
  }
  assert.fail(`Timed out waiting for ${check}`);
}

test('a capture lends its frames to the live view, by its page or by the name', async (t) => {
  const frames = [];
  let polls = 0;
  const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.url === '/api/watch') {
      polls += 1;
      return res.end(JSON.stringify({ actors: ['alice'] }));
    }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      if (req.url === '/api/live/alice') frames.push({ body: Buffer.concat(chunks), headers: req.headers });
      res.end('{}');
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  // Read by the worker as it loads.
  process.env.COCKPIT_URL = `http://127.0.0.1:${server.address().port}`;
  const cockpit = await import('qa-cockpit/worker');
  const temp = path.join(here, '.qa-cockpit');
  fs.mkdirSync(temp, { recursive: true });
  const out = fs.mkdtempSync(path.join(temp, 'lending-'));
  cockpit.configure({ paths: { out, project: out }, cast: [{ id: 'alice', name: 'Alice' }] });
  const browser = await chromium.launch();
  t.after(async () => {
    await browser.close();
    server.close();
    fs.rmSync(out, { recursive: true, force: true });
  });

  const lent = (name) => Buffer.from(`frame-${name}`).toString('base64');
  const shown = (name) => frames.some((f) => f.body.toString() === `frame-${name}`);
  const own = () => frames.filter((f) => f.body[0] === 0xff && f.body[1] === 0xd8).length;
  const twoPolls = async () => {
    const from = polls;
    await until(() => polls >= from + 2);
  };
  // Longer than the live view's 250 ms between frames: a frame it was to
  // show has gone.
  const settle = () => wait(600);

  const context = await browser.newContext({ viewport: { width: 800, height: 600 } });
  const page = await context.newPage();
  await page.setContent('<h1>Alice</h1>');
  await cockpit.register('alice', page);
  await cockpit.sharedFrames(page);
  await twoPolls();
  await page.evaluate(() => (document.body.style.background = '#ddd'));
  await settle();
  assert.equal(own(), 0, 'a shared page takes no screencast of its own');

  cockpit.liveFrame(page, lent('page'), { deviceWidth: 800, deviceHeight: 600, scrollOffsetX: 0, scrollOffsetY: 120 });
  const byPage = await until(() => frames.find((f) => f.body.toString() === 'frame-page'));
  assert.equal(byPage.headers['x-qa-scroll'], '0,120');
  assert.equal(byPage.headers['x-qa-css'], '800x600');
  await settle();
  cockpit.liveFrame('alice', lent('name'));
  await until(() => shown('name'));

  // A tab the app opens: the live view shows the tab, with its own
  // screencast, and the capture of the page she left stays off it.
  const tab = await context.newPage();
  await tab.setContent('<h1>Tab</h1>');
  await cockpit.register('alice', tab);
  await until(() => own() > 0);
  cockpit.liveFrame(page, lent('left'));
  await settle();
  assert.ok(!shown('left'), 'the capture of a page she left is not shown');

  // The tab closes: she is back on her page, its last frame at once, and
  // its capture shows again.
  await tab.close();
  await until(() => shown('left'));
  await twoPolls();
  cockpit.liveFrame(page, lent('back'));
  await until(() => shown('back'));

  // The capture is over: the live view takes its own screencast again.
  cockpit.ownFrames(page);
  await twoPolls();
  const before = own();
  await page.evaluate(() => (document.body.style.background = '#bdb'));
  await until(() => own() > before);
  cockpit.liveFrame(page, lent('after'));
  await settle();
  assert.ok(!shown('after'), 'a frame lent after ownFrames is not shown');
  await cockpit.unregister('alice');
});
