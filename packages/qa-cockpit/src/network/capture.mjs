// The worker's side of `replay --network`: each person's requests in each
// test, saved as a HAR without its secrets (sanitize.mjs), for
// `qa-cockpit network` to read (report.mjs) and DevTools to draw. Silent
// unless the CLI set QA_NETWORK_DIR, so a replay never pays for it.
//
// In <QA_NETWORK_DIR>/<file>-<test>/ (chat-T1-a-message-reaches-the-other-…,
// one folder per test, its whole title in its name: testKey):
//   - test.json: the test, its file and status, and each step with when it
//     began and ended, on the clock of the requests;
//   - <person>.har: their browser context's requests, from Playwright's own
//     HAR. Each entry says the step it started in (`_qaStep`, an index into
//     `log._qaCockpit.steps`; `_qaAfterStep` when it started after that
//     step had ended, as a call that waits for the user to stop typing
//     does). Its time runs to the response's last byte: Playwright's
//     leaves out the time a request waits for a connection
//     (`timings.blocked` here), which is the time requests sent at once
//     lose to each other; `_qaQueueUnknown` on one whose own request could
//     not be told for sure, which keeps Playwright's time (fixTimes).
//     `log._qaCockpit.inputs` says when the person pressed, typed or chose
//     something: a call that follows was theirs.
//
// Playwright writes its raw HAR into a folder of the system's temporary
// files, read and deleted when the person's context closes: only the clean
// one is ever written to the project.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { testIdOf, testTitleOf } from '../video/script.mjs';
import { machineSecrets, sanitizeHar } from './sanitize.mjs';

const DIR = process.env.QA_NETWORK_DIR || '';
export const enabled = Boolean(DIR);
const BODIES = process.env.QA_NETWORK_BODIES === '1';
// The run's key (sanitize.mjs): the CLI makes one per run and hands it to
// every worker, so a value gets the same id in every test and person. It
// lives in the environment of the run only, never on disk.
const SALT = process.env.QA_NETWORK_SALT || randomBytes(16).toString('hex');

let known = [];
let plain = [];
let projectDir = process.cwd();

/** Tell it the project (a resolved config): its folder, and the secrets it knows. */
export function configure(config) {
  if (!enabled) return;
  projectDir = config.paths.project;
  known = machineSecrets(config);
  plain = config.network.notSecret;
}

/** @type {Map<string, { title: string, file: string, began: number, steps: object[], people: Record<string, object> }>} */
const tests = new Map();

function testOf(testInfo) {
  let t = tests.get(testInfo.testId);
  if (!t) {
    t = {
      title: testInfo.title,
      file: path.relative(projectDir, testInfo.file).split(path.sep).join('/'),
      began: Date.now(),
      steps: [],
      people: {},
    };
    tests.set(testInfo.testId, t);
  }
  return t;
}

const SLUG_MAX = 40;

/** Words for a folder's name: a long one is cut, with a mark of the whole so that two never meet. */
const slug = (s) => {
  const whole = String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  if (whole.length <= SLUG_MAX) return whole || 'test';
  return `${whole.slice(0, SLUG_MAX).replace(/-+$/, '')}-${createHash('sha1').update(whole).digest('hex').slice(0, 6)}`;
};

/**
 * «recordings/chat.spec.mjs», «T1 · Who is here» → chat-T1-who-is-here.
 * The whole title, since a loop may give several tests one id (a T10 on a
 * phone, a tablet and a desk), and each test is a folder of its own; the
 * project's name when the config has several; a repeat or a retry says so.
 */
function testKey(testInfo) {
  const file = path.basename(testInfo.file).replace(/\.(spec|setup|test)\.[cm]?[jt]s$/, '').replace(/\.[cm]?[jt]s$/, '');
  const id = testIdOf(testInfo.title);
  const words = slug(id ? testTitleOf(testInfo.title) : testInfo.title);
  const project = (testInfo.config?.projects?.length ?? 0) > 1 && testInfo.project?.name ? `-${slug(testInfo.project.name)}` : '';
  const repeat = testInfo.repeatEachIndex ? `-repeat${testInfo.repeatEachIndex + 1}` : '';
  const retry = testInfo.retry ? `-retry${testInfo.retry}` : '';
  return `${file}-${id ? `${id}-` : ''}${words}${project}${repeat}${retry}`.replace(/[^\w.-]+/g, '_');
}

// The raw HARs' folders not yet deleted: gone with the worker, whatever
// happened to their context (a page that never opened leaves its context to
// be closed with the browser, which writes the HAR then).
const pending = new Set();
let sweeping = false;

/**
 * A person's browser context is about to open: the options that make
 * Playwright record its HAR, and what `watch` and `saved` need.
 * @param {string} id the person
 * @param {any} testInfo
 */
export function harFor(id, testInfo) {
  if (!enabled) return null;
  testOf(testInfo);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-cockpit-har-'));
  pending.add(tmp);
  if (!sweeping) {
    sweeping = true;
    process.on('exit', () => {
      for (const dir of pending) {
        try {
          fs.rmSync(dir, { recursive: true, force: true });
        } catch {
          // The system cleans its temporary files.
        }
      }
    });
  }
  const raw = path.join(tmp, `${id}.har`);
  return {
    id,
    tmp,
    raw,
    finished: [],
    // How many requests of each method and address the context made: the
    // HAR has as many entries for it, in the same order, or none is paired.
    made: new Map(),
    inputs: [],
    options: { recordHar: { path: raw, content: BODIES ? 'embed' : 'omit', mode: 'full' } },
  };
}

const keyOf = (method, url) => {
  try {
    return `${method} ${new URL(url).href}`;
  } catch {
    return `${method} ${url}`;
  }
};

// When the person pressed, typed or chose something, on the page's own
// clock (the requests' clock), kept before a test may fake it: a call that
// follows one of these was the person's doing, not the page waiting for an
// answer to ask the next thing (report.mjs). Times only, never what was
// typed.
function inputScript() {
  const now = Date.now.bind(Date);
  let last = 0;
  const tell = () => {
    const at = now();
    if (at - last < 20) return;
    last = at;
    try {
      window.__qaNetworkInput?.(at);
    } catch {
      // A time missing is a chain less sure.
    }
  };
  for (const type of ['pointerdown', 'click', 'keydown', 'input', 'change', 'submit']) addEventListener(type, tell, true);
}

/**
 * The context is open, no page yet: when each of its requests truly ended,
 * for `saved` to set the HAR's times right (see the top of this file), and
 * when the person acted.
 */
export async function watch(har, context) {
  if (!har) return;
  // Each request is known by its method and address and by how many of
  // the same came before it: Playwright's HAR writes its entries in the
  // order the requests were made, so the nth of an address there is the
  // nth here. Its time alone cannot tell them apart: the same address asked
  // for several times at once leaves at one moment and ends seconds apart.
  /** @type {WeakMap<object, { key: string, n: number }>} */
  const which = new WeakMap();
  context.on('request', (request) => {
    const key = keyOf(request.method(), request.url());
    const n = har.made.get(key) ?? 0;
    har.made.set(key, n + 1);
    which.set(request, { key, n });
  });
  const done = (request) => {
    const id = which.get(request);
    if (!id) return;
    try {
      const t = request.timing();
      // A request that failed before it left (refused, cancelled in its
      // queue) has no start: no time of its own is known.
      const start = t.startTime > 0 ? t.startTime : null;
      const end = start !== null && t.responseEnd >= 0 ? start + t.responseEnd : Date.now();
      // Its wait for the server and its download, which Playwright's HAR
      // writes from this same timing: what tells its entry (fixTimes).
      const part = (from, to) => (from >= 0 && to >= from ? to - from : null);
      if (har.finished.length < 50_000) har.finished.push({ ...id, start, end, wait: part(t.requestStart, t.responseStart), receive: part(t.responseStart, t.responseEnd) });
    } catch {
      // A time missing is Playwright's own, kept.
    }
  };
  context.on('requestfinished', done);
  context.on('requestfailed', done);
  try {
    await context.exposeBinding('__qaNetworkInput', (_source, at) => {
      if (Number.isFinite(at) && har.inputs.length < 20_000) har.inputs.push(at);
    });
    await context.addInitScript(inputScript);
  } catch {
    // Without them, every call that follows another closely counts as waiting for it.
  }
}

/** A step of the recording has ended (fixtures.mjs). */
export function stepRecorded(testInfo, step) {
  if (!enabled) return;
  testOf(testInfo).steps.push(step);
}

// Two readings of one moment, a request's start, may differ by this much:
// the HAR's (when the page asked) and Playwright's (when the browser's
// network began it), which never comes sooner.
const SAME_START_MS = 50;
// The same phase, as the HAR wrote it and as the request's own timing says:
// one number, rounded to a microsecond there.
const SAME_PHASE_MS = 1;

/**
 * Is this record (the nth request of the entry's address, `watch`) the
 * entry's own? When both know its phases: begun on the network no sooner
 * than the page asked, with the very wait for the server and download that
 * Playwright wrote from it, however long it stood in the browser's queue
 * before (a page asking for a hundred files at once: hundreds of ms). When
 * they do not (from the cache, or failed): begun at the same moment.
 */
function itsOwn(f, e, began) {
  if (!f || f.start === null) return false;
  const wait = e.timings?.wait;
  const receive = e.timings?.receive;
  if (Number.isFinite(f.wait) && wait >= 0) {
    return (
      f.start >= began - SAME_START_MS &&
      Math.abs(f.wait - wait) <= SAME_PHASE_MS &&
      (!Number.isFinite(f.receive) || !(receive >= 0) || Math.abs(f.receive - receive) <= SAME_PHASE_MS)
    );
  }
  return Math.abs(f.start - began) <= SAME_START_MS;
}

/**
 * Each entry's time to its last byte, and the wait for a connection in
 * `blocked`. Playwright's HAR starts a request when the page asks for it,
 * and counts its time from when it left the queue: the queue is lost.
 *
 * An entry takes the time of its own request only (`watch`: the nth of its
 * address, `itsOwn`), when the context made as many of that address as the
 * HAR has. Any other, and one with no start (failed before it left), keeps
 * Playwright's time, and `_qaQueueUnknown` says its queue is not in it: a
 * time borrowed from another request of the same address could be seconds
 * off either way.
 */
function fixTimes(har, finished, made = new Map()) {
  /** @type {Map<string, Map<number, { start: number | null, end: number, wait?: number | null, receive?: number | null }>>} */
  const byKey = new Map();
  for (const f of finished) {
    if (!Number.isInteger(f.n)) continue;
    if (!byKey.has(f.key)) byKey.set(f.key, new Map());
    byKey.get(f.key).set(f.n, f);
  }
  // A WebSocket is no request of the page's (no `request` event): left out
  // of the count, as it is of `made`.
  const entries = (har.log?.entries ?? []).filter((e) => e._resourceType !== 'websocket');
  const inHar = new Map();
  for (const e of entries) {
    const key = keyOf(e.request?.method, e.request?.url);
    inHar.set(key, (inHar.get(key) ?? 0) + 1);
  }
  const seen = new Map();
  for (const e of entries) {
    const key = keyOf(e.request?.method, e.request?.url);
    const n = seen.get(key) ?? 0;
    seen.set(key, n + 1);
    // A stream (EventSource) is open until the page closes: its time is how
    // long it stayed, already.
    if (e._resourceType === 'eventsource') continue;
    const f = inHar.get(key) === made.get(key) ? byKey.get(key)?.get(n) : null;
    const began = Date.parse(e.startedDateTime);
    if (!itsOwn(f, e, began)) {
      e._qaQueueUnknown = true;
      continue;
    }
    const total = Math.round(f.end - began);
    if (!(total >= 0)) continue;
    const t = (e.timings ??= {});
    // Playwright counts a TLS handshake for plain HTTP too (the time to its
    // connection's end, from a start of -1): there is none.
    if (!/^(https|wss):/i.test(e.request?.url ?? '')) t.ssl = -1;
    const phases = ['dns', 'connect', 'send', 'wait', 'receive'].reduce((sum, k) => sum + (t[k] > 0 ? t[k] : 0), 0);
    t.blocked = Math.max(0, Math.round(total - phases));
    e.time = Math.max(total, Math.round(phases));
  }
}

/** Each entry's step: the last one that began before it (or with it). */
function placeSteps(har, steps) {
  const order = steps.map((s, i) => ({ ...s, i })).sort((a, b) => a.began - b.began);
  for (const e of har.log?.entries ?? []) {
    const t = Date.parse(e.startedDateTime);
    let at = null;
    for (const s of order) {
      if (s.began <= t) at = s;
      else break;
    }
    e._qaStep = at ? at.i : null;
    if (at && t > at.ended) e._qaAfterStep = true;
  }
}

/**
 * The person's context has closed, and Playwright has written its HAR:
 * cleaned, set right and placed in its steps, it goes to the run's folder;
 * the raw one is deleted, whatever happens.
 * @param {ReturnType<typeof harFor>} har
 * @param {{ testInfo: any, device?: object | null }} where
 */
export async function saved(har, { testInfo, device = null }) {
  if (!har) return;
  try {
    const t = testOf(testInfo);
    const dir = path.join(DIR, testKey(testInfo));
    fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(har.raw)) {
      const log = JSON.parse(fs.readFileSync(har.raw, 'utf8'));
      fixTimes(log, har.finished, har.made);
      placeSteps(log, t.steps);
      // Before the cleaning, so that it reaches these too.
      log.log._qaCockpit = { test: t.title, file: t.file, person: har.id, device, steps: t.steps, inputs: har.inputs };
      const { secrets } = sanitizeHar(log, { salt: SALT, known, bodies: BODIES, plain });
      fs.writeFileSync(path.join(dir, `${har.id}.har`), `${JSON.stringify(log, null, 2)}\n`);
      t.people[har.id] = { har: `${har.id}.har`, device, requests: log.log?.entries?.length ?? 0, secrets };
    }
    fs.writeFileSync(
      path.join(dir, 'test.json'),
      `${JSON.stringify(
        {
          test: t.title,
          id: testIdOf(t.title),
          file: t.file,
          status: testInfo.status,
          began: t.began,
          ended: Date.now(),
          steps: t.steps,
          people: t.people,
        },
        null,
        2,
      )}\n`,
    );
  } catch (e) {
    // A HAR missing is a look missing, never a red run.
    console.error(`qa-cockpit: the network of ${har.id} in «${testInfo.title}» was not saved (${e instanceof Error ? e.message : e}).`);
  } finally {
    discard(har);
  }
}

/** The raw HAR's folder, gone (also when the context never opened). */
export function discard(har) {
  if (!har) return;
  try {
    fs.rmSync(har.tmp, { recursive: true, force: true });
    pending.delete(har.tmp);
  } catch {
    // The system cleans its temporary files.
  }
}
