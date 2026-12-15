// The worker's side of the cockpit (server/server.mjs). Silent unless
// COCKPIT_URL is set, and never allowed to fail a test: every call here
// swallows its own errors.
//
// Two things travel to the cockpit:
//   - A PHOTO when a step of a recording ends, of every person the step's
//     title names ("8 · Quim, Laia: res" is two), and of every open page when
//     the step fails. A step ends after its own assertions, so the photo is
//     the screen the suite describes, not one half loaded; and a passed
//     step's waits for what its last action asked for (SETTLING). It is the WHOLE
//     page, with where the person was scrolled to. Before it, a photo of each
//     ACTION the step took, the window just before it (see ACTION PHOTOS
//     below), with its click or its typing marked on it (MARKS). The images
//     go to <out>/cockpit/<run>/frames/ on disk; the cockpit gets their paths.
//     With `replay --a11y`, a step's photo brings its screen's accessibility
//     problems too, each a box on it (a11y.mjs); with `--languages`, the
//     same screen in the app's other languages, and what does not fit in
//     them (languages.mjs). With `--realtime`, how long another person's action took to
//     reach this screen: sent, received, seen (realtime.mjs). And when the
//     page came again without the test asking (RELOADS).
//   - A LIVE picture, only while somebody watches that person in the
//     cockpit: a CDP screencast of their page, about four frames a second.
//     The cockpit says who is watched (GET /api/watch); nobody watching costs
//     nothing. Chromium only.
//
// It learns the project from `configure(config)`, which the fixtures and
// the sessions call before anything else here.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { a11yFindings } from './a11y.mjs';
import { lookInLanguages } from './languages.mjs';
import { changeScript, changesSince, handOff, quotedIn, watchRealtime } from './realtime.mjs';

const URL_BASE = process.env.COCKPIT_URL || '';
export const enabled = Boolean(URL_BASE);
// `replay --a11y`: each step's screen looked at as its photo is taken
// (a11y.mjs), each problem told once a run.
const A11Y = process.env.QA_A11Y === '1';
const toldA11y = new Set();
// `replay --languages`: each step's screen in the app's other languages too
// (languages.mjs). Stopped for the rest of the run, with its reason, when a
// screen does not come back the same.
const LANGS = (process.env.QA_LANGUAGES || '').split(',').filter(Boolean);
const toldLangs = new Set();
let langsOff = null;
// `replay --realtime`: how long what one person does takes to reach
// another's screen (realtime.mjs). The actions every person took, the last
// two minutes; and the step that ended before, where a cause may be.
const REALTIME = process.env.QA_REALTIME === '1';
const acts = [];
let lastStep = null;
const RUN = (process.env.COCKPIT_RUN || 'adhoc').replace(/[^\w.-]/g, '_');

// SETTLING (config `photos.settle`): a screen whose data is still on its
// way (a dialog opened, its content asked for) is photographed empty, and
// looks like a bug. Before the photo of a step that passed, each person it
// names waits until their page has made no call of the app's for a moment
// (fetch, XHR, a script loaded on demand: Playwright sees them in the
// browser, whatever the app is written in) and shows none of its «still
// loading» marks; at most `maxMs`, then the photo is taken all the same and
// says what was still going. Not before an action's photo, which shows what
// the person had before them as they acted, and waits only for what the
// action itself waits for (ACTION PHOTOS); not on a failed step, whose
// photo is what the test saw; not while looking for races (`--chaos`), where
// time is what is tried; not with `replay --no-settle`.
const SETTLE_OFF = process.env.QA_SETTLE === '0' || Boolean(process.env.QA_CHAOS || process.env.QA_CHAOS_LOG);
const SETTLE_KINDS = ['fetch', 'xhr', 'script'];
// A call that lasts longer than a wait could (a long poll, a stream) is
// never waited for: by its age, by its address once one has lasted, and
// itself once a wait gave up on it.
const LASTING_MS = 8_000;
const lasting = new Set();
const givenUp = new WeakSet();
const addressOf = (url) => {
  try {
    const u = new URL(url);
    return u.origin + u.pathname;
  } catch {
    return String(url);
  }
};
/**
 * Where a request's time went, from Playwright's timing (each mark from its
 * start, -1 when the browser had none): `queued`, until it began to go out
 * (the browser's queue: a connection free for it); `connect`, opening one
 * (its name, the connection, the handshake); `server`, from sent to its
 * first byte (the network and the server's work); `download`, to its last.
 * Null for a part the browser did not say: a failed one, or one from its
 * cache.
 */
function phasesOf(t) {
  const part = (from, to) => (from >= 0 && to >= from ? Math.round(to - from) : null);
  const opened = [t.domainLookupStart, t.connectStart].find((x) => x >= 0) ?? -1;
  return {
    queued: part(0, opened >= 0 ? opened : t.requestStart),
    connect: opened >= 0 ? part(opened, t.requestStart) : null,
    server: part(t.requestStart, t.responseStart),
    download: part(t.responseStart, t.responseEnd),
  };
}

// A call as a person reads it: its path, never its query (a token may travel there).
const pathOfCall = (url) => {
  try {
    return new URL(url).pathname;
  } catch {
    return String(url).slice(0, 80);
  }
};
const LIVE_INTERVAL_MS = 250;
// The package's own files: a step's location is the first frame outside them.
const PACKAGE_DIR = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// The project, once configured: where photos go, what a location is shown
// relative to, and the people a step title can name.
let CONFIG = null;
let OUT_DIR = null;
let PROJECT_DIR = process.cwd();
let FRAMES_DIR = null;
/** @type {{ id: string, words: string[] }[]} */
let PEOPLE = [];

/** The words a title may use for each person: the id, and the name folded. */
export function peopleWords(cast) {
  return cast.map((p) => ({ id: p.id, words: [...new Set([p.id, fold(p.name)])] }));
}

/** Tell the worker which project it serves (a resolved config). */
export function configure(config) {
  CONFIG = config;
  OUT_DIR = config.paths.out;
  PROJECT_DIR = config.paths.project;
  FRAMES_DIR = path.join(OUT_DIR, 'cockpit', RUN, 'frames');
  PEOPLE = peopleWords(config.cast);
}

/** @type {Map<string, { actor: string, page: import('@playwright/test').Page, cdp?: any, latest?: string, lastSent: number, timer?: NodeJS.Timeout, marks: any[], requests: any[], acting: boolean, shot: any }>} */
const pages = new Map();
// The same entries by what an action is taken through: a page, its mouse,
// its keyboard (ACTION PHOTOS).
const entries = new WeakMap();
// The browser contexts whose pages tell their clicks (register).
const marking = new WeakSet();
let poller = null;
// The steps of a recording now open: actions are photographed only inside one.
let openSteps = 0;
// The titles of the steps open now, the innermost last: an action's step.
const stepTitles = [];
// The time this worker's photos have taken, all told: a step's own time is
// its time without them (the app's and the recording's), and theirs is said
// apart. Taken as the clock runs, photos side by side counted once.
let photosMs = 0;
let busy = 0;
let busySince = 0;

/** Run fn, its time counted as the photos'. */
async function photoTime(fn) {
  if (busy++ === 0) busySince = Date.now();
  try {
    return await fn();
  } finally {
    if (--busy === 0) photosMs += Date.now() - busySince;
  }
}

/** Lowercase, no accents: «Ningú» and «ningu» are one word. */
function fold(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The people a step title names before its colon: «3 · Alice: picks Bob» → alice.
 * @param {string} title
 * @param {{ id: string, words: string[] }[]} [people] the configured cast by default
 */
export function peopleIn(title, people = PEOPLE) {
  const head = fold(title).split(':')[0];
  return people.filter((p) => p.words.some((w) => new RegExp(`\\b${escapeRe(w)}\\b`).test(head))).map((p) => p.id);
}

function stripAnsi(s) {
  return String(s ?? '').replace(/\u001b\[[0-9;]*[A-Za-z]/g, '');
}

async function post(route, body, headers = { 'Content-Type': 'application/json' }) {
  try {
    await fetch(`${URL_BASE}${route}`, {
      method: 'POST',
      headers,
      body: headers['Content-Type'] === 'application/json' ? JSON.stringify(body) : body,
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    // The cockpit may be gone; the run goes on.
  }
}

/**
 * A call of the package's own on a person's page, kept out of the test's
 * trace and report: Playwright's internal calls are in neither, and a photo
 * is none of the recording's actions. Made inside a call of the recording's
 * (Playwright's `clear` fills through one), it would be traced as that
 * call: it fails instead. With a Playwright that has no such thing, a plain
 * call.
 * @template T
 * @param {any} page
 * @param {() => Promise<T>} fn
 * @returns {Promise<T>}
 */
export function quietly(page, fn) {
  if (typeof page._wrapApiCall !== 'function') return fn();
  return page._wrapApiCall(async (zone) => {
    if (zone && zone.internal === false) throw new Error('Inside a call of the recording.');
    return await fn();
  }, { internal: true });
}

const newPhotoFile = (actor) => path.join(FRAMES_DIR, `${Date.now()}-${actor}-${Math.random().toString(36).slice(2, 6)}.jpg`);

// Chromium takes a page longer than its window by setting the device's
// size again for the photo, and the touch screen is lost on the way: the
// photo paints the page as with a mouse (`pointer: fine`, a control sized
// for a finger at its mouse size), and the page stays so after it, its
// taps lost to the rest of the test. No photo of the whole page keeps it
// (one in a window as long as the page would stretch what is sized to the
// window, and move what is fixed to its foot), so the touch screen is
// told again after it, and the frame says how the photo was painted.
const cdpOf = new WeakMap();

async function retouch(page, points) {
  try {
    if (page.context().browser()?.browserType().name() !== 'chromium') return;
    let cdp = cdpOf.get(page);
    if (!cdp) {
      cdp = await page.context().newCDPSession(page);
      cdpOf.set(page, cdp);
    }
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: points });
  } catch {
    // The page went, or its browser has none: nothing to give back.
  }
}

/**
 * A photo of the whole page, and where the person was looking. `fine`:
 * a touch screen's page, painted as with a mouse (above).
 */
async function wholePhoto(page, file) {
  const at = await page
    .evaluate(() => ({ x: scrollX, y: scrollY, touch: matchMedia('(pointer: coarse)').matches ? navigator.maxTouchPoints || 1 : 0 }))
    .catch(() => ({ x: 0, y: 0, touch: 0 }));
  await page.screenshot({ path: file, type: 'jpeg', quality: 60, scale: 'css', fullPage: true, timeout: 8_000 });
  // A page within its window is taken as it is, touch and all.
  const fine = at.touch > 0 && !(await page.evaluate(() => matchMedia('(pointer: coarse)').matches).catch(() => true));
  if (fine) await retouch(page, at.touch);
  return { scroll: { x: at.x, y: at.y }, fine };
}

/**
 * What changes on a screen by itself (a clock, a date, an avatar): the
 * boxes of the config's `changes.mask` selectors, at the photo's pixels (the
 * page's, `inPage`, or the window's), so that a comparison with an earlier
 * run leaves them out (changes.mjs).
 */
async function masksOf(page, inPage) {
  const sels = CONFIG?.changes?.mask ?? [];
  if (!sels.length) return [];
  return quietly(page, () =>
    page.evaluate(
      ([selectors, whole]) => {
        const out = [];
        for (const s of selectors) {
          let els = [];
          try {
            els = document.querySelectorAll(s);
          } catch {
            continue;
          }
          for (const el of els) {
            const r = el.getBoundingClientRect();
            if (r.width && r.height) out.push({ x: r.left + (whole ? scrollX : 0), y: r.top + (whole ? scrollY : 0), w: r.width, h: r.height });
          }
        }
        return out.slice(0, 50);
      },
      [sels, inPage],
    ),
  ).catch(() => []);
}
const relOut = (abs) => path.relative(OUT_DIR, abs).split(path.sep).join('/');
const forget = (shots) => shots.forEach((s) => fs.rm(s.file, { force: true }, () => {}));

/**
 * Until a person's page has settled, for its step's photo (SETTLING): from
 * the step's end (`from`), `quietMs` without a call of the app's beginning
 * or ending and none still going, then none of its «still loading» marks
 * shown. How long it took and for how many calls; at `maxMs`, what was
 * still going too.
 */
async function settle(entry, from) {
  const S = CONFIG?.photos?.settle;
  if (!S || SETTLE_OFF || !entry?.inflight || entry.page.isClosed()) return null;
  const start = Date.now();
  const waitedFor = new Set();
  for (;;) {
    const now = Date.now();
    const going = [...entry.inflight].filter(([r, at]) => now - at < LASTING_MS && !givenUp.has(r) && !lasting.has(addressOf(r.url())));
    for (const [r] of going) waitedFor.add(r);
    let busy = null;
    if (!going.length && now - Math.max(entry.lastCall, from) >= S.quietMs) {
      busy = await busyMark(entry.page, S.busy);
      if (!busy) return { ms: Date.now() - start, calls: waitedFor.size };
    }
    if (Date.now() - start >= S.maxMs || entry.page.isClosed()) {
      for (const [r] of going) givenUp.add(r);
      return {
        ms: Date.now() - start,
        calls: waitedFor.size,
        going: going.slice(0, 5).map(([r]) => `${r.method()} ${pathOfCall(r.url())}`),
        busy,
      };
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

/** The first of the config's «still loading» selectors the page shows, or null. */
async function busyMark(page, selectors) {
  if (!selectors?.length) return null;
  return quietly(page, () =>
    page.evaluate((list) => {
      const shown = (el) => {
        if (typeof el.checkVisibility === 'function') return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      for (const sel of list) {
        try {
          if ([...document.querySelectorAll(sel)].some(shown)) return sel;
        } catch {
          // A selector the browser does not take: never shown.
        }
      }
      return null;
    }, selectors),
  ).catch(() => null);
}

/**
 * Photograph one page and tell the cockpit: its photo, and before it the
 * photos of the actions that marked something since the last one.
 * @param {{ actor: string, page: import('@playwright/test').Page, step: string, status: string, test?: string, error?: string, location?: string, outputDir?: string, marks?: any[] }} f
 */
export async function photo(f) {
  if (!enabled || !OUT_DIR) return;
  // The step's actions, numbered in the order they came. One with a photo
  // of its own goes with it (the cockpit draws it at the window's pixels,
  // `vx`, `vy`); one without (outside the actions photographed: the app's
  // own click, the mouse pressed by hand) stays on the step's.
  const marks = (f.marks ?? []).map((m, i) => ({ ...m, n: i + 1 }));
  const shots = [...new Set(marks.map((m) => m.shot).filter(Boolean))];
  const plain = ({ shot, ...m }) => m;
  if (f.page.isClosed()) return forget(shots);
  await photoTime(async () => {
    try {
      fs.mkdirSync(FRAMES_DIR, { recursive: true });
      const file = newPhotoFile(f.actor);
      const t = Date.now();
      // Chromium takes a full page beyond the viewport without resizing it,
      // so the page under test never sees its window change (its touch
      // screen aside: wholePhoto).
      const { scroll, fine } = await quietly(f.page, () => wholePhoto(f.page, file));
      const masks = await masksOf(f.page, true);
      // The same screen's accessibility, as boxes on this photo.
      const findings = A11Y ? await quietly(f.page, () => a11yFindings(f.page, scroll, toldA11y)).catch(() => []) : [];
      // The same screen in the app's other languages, when the step passed.
      const tour = f.tour && f.status === 'passed' ? await languagesOf(f) : null;
      if (tour?.baseKeys?.length) findings.push(...tour.baseKeys);
      await post('/api/frame', {
        run: RUN,
        actor: f.actor,
        test: f.test ?? '',
        step: f.step,
        status: f.status,
        error: f.error ? stripAnsi(f.error).slice(0, 4000) : null,
        url: f.page.url(),
        file: relOut(file),
        location: f.location ?? null,
        outputDir: f.outputDir ? relOut(f.outputDir) : null,
        viewport: f.page.viewportSize(),
        scroll,
        // A touch screen's page, painted as with a mouse (wholePhoto).
        pointerFine: fine,
        marks: marks.filter((m) => !m.shot).map(plain),
        shots: shots.map((s) => ({
          file: relOut(s.file),
          url: s.url,
          viewport: s.viewport,
          masks: s.masks ?? [],
          time: new Date(s.time).toISOString(),
          marks: marks.filter((m) => m.shot === s).map(plain),
        })),
        masks,
        requests: f.requests ?? [],
        // What the page said went wrong while the step went: its errors.
        console: f.console ?? [],
        findings,
        // The language the step's own photo is in, and the others it was looked at in.
        langOwn: tour?.own ?? null,
        langs: tour?.shots.map((s) => ({ lang: s.lang, file: relOut(s.file), scroll: s.scroll, changed: s.changed, findings: s.findings })) ?? [],
        langsSkipped: tour?.skipped ?? null,
        langsStopped: tour?.broken ?? null,
        realtime: f.realtime ?? null,
        // How the photo waited for its page to settle, and what it did not.
        settle: f.settle ?? null,
        // When the page came again without the test asking (RELOADS).
        reloads: f.reloads ?? [],
        // The device the person plays on: its name and kind, for the card.
        device: f.device ?? null,
        // The step's start and how long it took, the photos aside: where a
        // slow screen shows up. Then theirs: the ones in the step, and this.
        began: f.began ? new Date(f.began).toISOString() : null,
        ms: Number.isFinite(f.ms) ? f.ms : null,
        photosMs: (f.photosMs ?? 0) + Date.now() - t,
        time: new Date().toISOString(),
      });
    } catch {
      // A photo that fails is a photo missing, never a red run; the photos
      // of its actions go with it.
      forget(shots);
    }
  });
}

/**
 * A step's screen in the app's other languages (`replay --languages`,
 * languages.mjs): each a photo of its own, looked at against the suite's
 * own. While the language changes, nothing the person's page does is the
 * step's: no mark, no action's photo, no request.
 */
async function languagesOf(f) {
  const entry = pages.get(f.actor);
  if (!LANGS.length || langsOff || !CONFIG?.languages || !entry) return null;
  const person = CONFIG.cast.find((p) => p.id === f.actor) ?? { id: f.actor, name: f.actor };
  entry.touring = true;
  try {
    const tour = await quietly(f.page, () =>
      lookInLanguages({
        config: CONFIG,
        page: f.page,
        person,
        langs: LANGS,
        told: toldLangs,
        shoot: async (lang) => {
          const file = newPhotoFile(`${f.actor}-${lang}`);
          const { scroll } = await wholePhoto(f.page, file);
          return { file, scroll };
        },
      }),
    );
    // A screen that did not come back: no more languages in this run.
    if (tour.broken) langsOff = tour.broken;
    return tour;
  } catch (e) {
    langsOff = String(e?.message ?? e).split('\n')[0].slice(0, 160);
    return { own: null, shots: [], skipped: null, broken: langsOff, baseKeys: [] };
  } finally {
    entry.touring = false;
  }
}

/**
 * A step of a recording begins: its actions are photographed from now.
 * Returns the photos' clock, for its end to tell their time apart.
 */
export function stepBegan(title = null) {
  if (enabled) {
    openSteps += 1;
    stepTitles.push(title);
  }
  return photosMs;
}

/**
 * A step of a recording has ended.
 * @param {{ title: string, status: 'passed'|'failed', error?: unknown, began?: number, photosFrom?: number, test: string, location?: string, outputDir?: string }} s
 */
export async function stepEnded(s) {
  if (!enabled) return;
  openSteps = Math.max(0, openSteps - 1);
  const open = stepTitles.lastIndexOf(s.title);
  if (open !== -1) stepTitles.splice(open, 1);
  const ended = Date.now();
  // The photos taken in the step: its actions', a step's within it.
  const inside = Number.isFinite(s.photosFrom) ? Math.max(0, photosMs - s.photosFrom) : 0;
  const named = peopleIn(s.title).filter((p) => pages.has(p));
  const who = s.status === 'failed' ? [...pages.keys()] : named;
  const error = s.error instanceof Error ? s.error.message : s.error ? String(s.error) : undefined;
  // The hand-offs it ends with (`--realtime`, realtime.mjs): somebody it
  // names who did nothing since another person acted, in this step or the
  // one before it in the same test.
  const since = lastStep?.test === s.test ? lastStep.began : (s.began ?? ended);
  lastStep = { test: s.test, began: s.began ?? ended };
  const handOffs = new Map();
  if (REALTIME && s.status === 'passed') {
    for (const actor of named) {
      const entry = pages.get(actor);
      if (!entry?.rt) continue;
      const changes = (after, words) => quietly(entry.page, () => entry.page.evaluate(changesSince, [after, words])).catch(() => []);
      const h = await handOff({ actor, acts, since, rt: entry.rt, from: (a) => pages.get(a)?.rt, changes, step: s.title }).catch(() => null);
      if (h) handOffs.set(actor, h);
    }
  }
  await Promise.all(
    who.map(async (actor) => {
      try {
        let entry = pages.get(actor);
        // A passed step's people wait for what its last action asked for; the
        // calls that answer meanwhile are the step's (SETTLING).
        let settled = null;
        if (s.status === 'passed' && named.includes(actor)) {
          settled = await photoTime(() => settle(entry, ended));
          // A tab of the app's that closed while it waited (found in
          // CritKeep: a support visit that ran out): the person is back on
          // their page before it, and the photo is of what they see now.
          if (pages.get(actor) !== entry) {
            entry = pages.get(actor);
            settled = entry ? await photoTime(() => settle(entry, ended)) : null;
          }
        }
        if (!entry) return;
        await photo({
          actor,
          page: entry.page,
          device: entry.device,
          // What this person clicked and typed since their last photo, and
          // the requests their page made meanwhile.
          marks: entry.marks.splice(0),
          requests: entry.requests.splice(0),
          console: entry.console.splice(0),
          reloads: entry.reloads.splice(0),
          step: s.title,
          // Somebody the failed step does not name is photographed as context.
          status: named.includes(actor) ? s.status : 'context',
          // The people it names, in the app's other languages too (`--languages`).
          tour: named.includes(actor),
          realtime: handOffs.get(actor) ?? null,
          settle: settled,
          test: s.test,
          error,
          location: s.location,
          outputDir: s.outputDir,
          began: s.began,
          ms: s.began ? Math.max(0, ended - s.began - inside) : null,
          photosMs: inside,
        });
      } catch {
        // A photo that fails is a photo missing, never a red run: the error
        // its test tells is the step's own.
      }
    }),
  );
}

// MARKS: every real click and the first keystroke in a field, as the page
// sees them, told to this worker through a binding (it outlives the
// page's navigations, which a variable in the page would not). Positions
// in the document, the frame of the full-page photo, and in the window,
// the frame of an action's photo; a click that navigated away keeps the
// URL it happened on.
function markScript() {
  const recent = new WeakMap();
  const label = (el) => {
    const t =
      el?.closest?.('button, a, [role="button"], [role="menuitem"], [role="tab"], [role="option"], [role="checkbox"], label, summary, input, select, textarea') ??
      el;
    // A field is named by its label, never by what was typed in it (a
    // password would travel otherwise).
    const field = /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName ?? '');
    const text = field
      ? t.getAttribute('aria-label') || t.labels?.[0]?.innerText || t.placeholder || t.name || t.id || t.type
      : t?.getAttribute?.('aria-label') || t?.innerText || t?.tagName || '';
    return String(text).replace(/\s+/g, ' ').trim().slice(0, 60);
  };
  const tell = (kind, el, x, y) => {
    try {
      window.__qaCockpitMark?.({
        kind,
        x: Math.round(x + scrollX),
        y: Math.round(y + scrollY),
        vx: Math.round(x),
        vy: Math.round(y),
        url: location.href,
        label: label(el),
        // When, on the page's own clock (`--realtime`).
        t: Date.now(),
      });
    } catch {
      // The cockpit is a luxury.
    }
  };
  const centre = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  addEventListener(
    'click',
    (e) => {
      // A click from the keyboard carries no position: the element's centre.
      const [x, y] = e.detail === 0 || (e.clientX === 0 && e.clientY === 0) ? centre(e.target) : [e.clientX, e.clientY];
      tell('click', e.target, x, y);
    },
    true,
  );
  addEventListener(
    'input',
    (e) => {
      const el = e.target;
      const now = Date.now();
      // A radio, a checkbox or a select fires `input` too, but it was a
      // click, and the click is marked already: typing is text only.
      const typing = el?.isContentEditable || el?.tagName === 'TEXTAREA' || (el?.tagName === 'INPUT' && !/^(checkbox|radio|range|color|file|button|submit|reset|image)$/i.test(el.type));
      if (!typing || !el.getBoundingClientRect || now - (recent.get(el) ?? 0) < 3000) return;
      recent.set(el, now);
      const r = el.getBoundingClientRect();
      tell('type', el, r.left + Math.min(28, r.width / 2), r.top + r.height / 2);
    },
    true,
  );
}

// RELOADS: a page that comes again without the test asking, which no
// photo shows. Found in CritKeep: another session saved the app's
// translations while a suite ran, its development server reloaded the page
// in the middle of a click, and the test waited five minutes for a button
// that was gone; only the server's log said why. Chromium tells each
// navigation the page itself asks for, and why: «reload» for
// `location.reload()` (what Vite, webpack and Next call) and
// `history.go(0)`; never for Playwright's `page.reload()`, which the
// browser makes, nor for a link, a form or an address set. Each one of the
// main frame goes with the person's next photo.
async function watchReloads(entry) {
  const { page } = entry;
  try {
    const cdp = await quietly(page, () => page.context().newCDPSession(page));
    await quietly(page, () => cdp.send('Page.enable'));
    // The main frame keeps its id from one document to the next.
    const main = (await quietly(page, () => cdp.send('Page.getFrameTree'))).frameTree.frame.id;
    cdp.on('Page.frameRequestedNavigation', (e) => {
      // The cockpit's own change of language may reload: not the step's.
      if (e.frameId !== main || e.reason !== 'reload' || entry.touring || entry.reloads.length >= 20) return;
      entry.reloads.push({ at: Date.now(), path: pathOfCall(e.url).slice(0, 200) });
    });
  } catch {
    // Not told, then: the photos still come.
  }
}

// ACTION PHOTOS: the window just before each action of a step (a click, a
// field filled, a key pressed), so that the action's mark lies on what it
// was done to. The step's own photo comes after the step's checks: a modal
// opened and closed in between is gone from it, and its clicks drawn there
// point at nothing (found in CritKeep: five clicks in three modals,
// floating over the list behind them). The target is brought into view as
// the action itself would (else the photo shows the screen before that
// scroll), and the action then has nothing left to scroll. All of it as
// Playwright's internal calls: no trace and no report shows them. A photo
// whose action marked nothing (Escape, Tab) is deleted.
//
// The recordings stay as they are: Playwright's own actions are wrapped,
// once per worker, at the Frame, which a Locator's and a Page's go
// through, and at the keyboard and the mouse.

// How long the target may take to come before its action's photo is given
// up: the action then waits on its own, and fails with its own error if it
// never comes. An action with a timeout of its own waits no longer than it.
const BEFORE_MS = 5_000;
// The actions wrapped, and what their target must be first, as Playwright
// waits for it: seen and «enabled» (its pointer actions), seen and
// «editable» (`fill`), or only «there» (a key pressed on it).
const FRAME_ACTIONS = { click: 'enabled', dblclick: 'enabled', tap: 'enabled', check: 'enabled', uncheck: 'enabled', fill: 'editable', press: 'there', type: 'there' };
let photographing = false;

function installActionPhotos(page) {
  if (photographing) return;
  photographing = true;
  const optionsIn = (args) => args.slice(1).find((a) => a && typeof a === 'object' && !Array.isArray(a)) ?? {};
  const frame = Object.getPrototypeOf(page.mainFrame());
  for (const [name, need] of Object.entries(FRAME_ACTIONS)) {
    wrapAction(frame, name, (f) => entries.get(f.page?.()), (entry, f, args) =>
      ready(entry, f, f.locator(args[0]).first(), need, optionsIn(args)),
    );
  }
  // A Locator's `clear` fills inside a call of Playwright's own, where no
  // photo can be taken unseen (`quietly`): it is photographed here, before
  // that call, and its fill goes straight through. So is the mouse's
  // `dblclick`, which clicks inside one.
  wrapAction(Object.getPrototypeOf(page.locator('html')), 'clear', (l) => entries.get(l.page?.()), (entry, l, args) =>
    ready(entry, l._frame, l.first(), 'editable', args[0] ?? {}),
  );
  for (const name of ['click', 'dblclick']) wrapAction(Object.getPrototypeOf(page.mouse), name, (m) => entries.get(m));
  for (const name of ['press', 'type', 'insertText']) wrapAction(Object.getPrototypeOf(page.keyboard), name, (k) => entries.get(k));
}

/**
 * One of Playwright's actions, photographed first when it is taken on a
 * person's page inside a step: the photo is `entry.shot` while it lasts,
 * and the marks that come meanwhile are on it.
 */
function wrapAction(proto, name, entryOf, prepare) {
  const original = proto?.[name];
  if (typeof original !== 'function') return;
  proto[name] = async function photographed(...args) {
    const entry = entryOf(this);
    // Nobody's page, outside a step, inside another action (a `setChecked`
    // checks through `check`), or the cockpit's own change of language: as
    // Playwright takes it.
    if (!entry || entry.acting || entry.touring || openSteps === 0) return original.apply(this, args);
    entry.acting = true;
    try {
      entry.shot = await shoot(entry, () => prepare?.(entry, this, args));
      // An action somebody else's screen may answer: its time, its label
      // when its mark comes, and the words its step quotes (what travels).
      if (REALTIME) {
        const step = stepTitles.at(-1) ?? null;
        acts.push({ actor: entry.actor, t: Date.now(), name, shot: entry.shot, step, words: quotedIn(step) });
        while (acts.length && acts[0].t < Date.now() - 120_000) acts.shift();
      }
      return await original.apply(this, args);
    } finally {
      const shot = entry.shot;
      entry.shot = null;
      entry.acting = false;
      if (shot && !shot.marked) forget([shot]);
    }
  };
}

/**
 * An action's target as the action itself will have it: visible and
 * enabled (or editable) when it waits for that, and scrolled into view.
 * Throws when it is not, in time: no photo then. False: an action that is
 * not taken (a trial).
 */
async function ready(entry, frame, target, need, options) {
  if (options.trial) return false;
  const limit = timeoutOf(frame, options);
  const timeout = limit > 0 ? Math.min(limit, BEFORE_MS) : BEFORE_MS;
  const seen = need !== 'there' && !options.force;
  const until = Date.now() + timeout;
  // As Playwright tells it, whose action waits for it; a target it cannot
  // tell (`fill` on what takes no text) is the action's own error to give.
  const usable = () =>
    (need === 'editable' ? target.isEditable({ timeout: Math.max(1, until - Date.now()) }) : target.isEnabled({ timeout: Math.max(1, until - Date.now()) })).catch(() => true);
  await quietly(entry.page, async () => {
    // The target as it is now, without waiting: most often there, seen and
    // in view, and this one look is all the photo asks of it.
    let where = await photoTime(() => target.evaluateAll(whereIs));
    // Not there yet, or not seen: the action would wait for it all the
    // same, and that wait is the app's time, not the photo's.
    if (where === 'absent' || (seen && where === 'hidden')) {
      await target.waitFor({ state: seen ? 'visible' : 'attached', timeout });
      where = await photoTime(() => target.evaluateAll(whereIs));
    }
    // Seen but off for now: a dialog's button waiting on what the dialog
    // loads (found in CritKeep: «Fes-me'n una còpia», photographed with
    // the dialog empty, then clicked once it had filled). The action waits
    // for it, so the photo does too; meanwhile the page may have moved it.
    if (seen && !(await photoTime(usable))) {
      do {
        if (Date.now() >= until) throw new Error('The target stayed disabled: no photo, the action waits on its own.');
        await new Promise((resolve) => setTimeout(resolve, 50));
      } while (!(await usable()));
      where = await photoTime(() => target.evaluateAll(whereIs));
    }
    // Where Playwright's own scroll would bring it, so that it scrolls no
    // more. That scroll first waits for the target to stand still for two
    // frames (33 ms, twice the photo): only when the target is not wholly
    // in view already. A target nobody can see (a key pressed on a hidden
    // field) is not scrolled to.
    if (where === 'out' && options.scroll !== 'none') await target.scrollIntoViewIfNeeded({ timeout });
  });
}

/**
 * In the page, the target's element: its whole box in view («in»), or not
 * («out»); «hidden» when nobody sees it, as Playwright tells (no box,
 * `visibility`, a closed `<details>`...), and «absent» when there is none.
 */
function whereIs([el]) {
  if (!el) return 'absent';
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height || getComputedStyle(el).visibility !== 'visible' || el.checkVisibility?.() === false) return 'hidden';
  // In a frame, Playwright scrolls the frame too: its own way, always.
  if (window.top !== window) return 'out';
  if (r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) return 'out';
  // Inside every box that clips it (a modal's scrolling body), not under its edge.
  for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (!/auto|scroll|hidden|clip/.test(s.overflowX + s.overflowY)) continue;
    const b = p.getBoundingClientRect();
    const top = b.top + p.clientTop;
    const left = b.left + p.clientLeft;
    if (r.top < top || r.left < left || r.bottom > top + p.clientHeight || r.right > left + p.clientWidth) return 'out';
  }
  return 'in';
}

/** An action's own timeout, as Playwright works it out: 0 for none (Playwright Test's default). */
function timeoutOf(frame, options) {
  if (typeof options.timeout === 'number') return options.timeout;
  try {
    const t = frame?._timeout?.(options);
    const ms = typeof t === 'number' ? t : t?.timeout;
    if (Number.isFinite(ms)) return ms;
  } catch {
    // Another Playwright's: none, then.
  }
  return 0;
}

/** The window now, for the action about to be taken; null when there is none. */
async function shoot(entry, prepare) {
  try {
    if ((await prepare()) === false || entry.page.isClosed()) return null;
    fs.mkdirSync(FRAMES_DIR, { recursive: true });
    const file = newPhotoFile(entry.actor);
    // The window as it is: not even the caret hidden, which a photo of
    // Playwright's does by touching every field's style.
    await photoTime(() =>
      quietly(entry.page, () => entry.page.screenshot({ path: file, type: 'jpeg', quality: 60, scale: 'css', caret: 'initial', timeout: BEFORE_MS })),
    );
    const masks = await photoTime(() => masksOf(entry.page, false));
    return { file, url: entry.page.url(), viewport: entry.page.viewportSize(), masks, time: Date.now(), marked: false };
  } catch {
    // No photo for this action: its mark stays on the step's.
    return null;
  }
}

/**
 * A person's page exists: it can now be photographed, marked and watched.
 * @param {string} actor
 * @param {any} page
 * @param {{ name: string, kind: string, width?: number, height?: number } | null} [device]
 */
export async function register(actor, page, device = null) {
  if (!enabled) return;
  const now = pages.get(actor);
  if (now?.page === page) return;
  // A page this person played on already (back from a tab the app opened,
  // which is still open): the same entry again.
  const known = entries.get(page);
  if (known?.actor === actor && !page.isClosed()) {
    pages.set(actor, known);
    if (now) await moveOn(now, known);
    return;
  }
  const entry = { actor, page, device: device ?? now?.device ?? null, lastSent: 0, marks: [], requests: [], console: [], reloads: [], acting: false, shot: null, inflight: new Map(), lastCall: 0, back: null };
  pages.set(actor, entry);
  // A tab the app opened, which the person goes on in (a support visit, a
  // link to another window): their page before it is where they are back
  // on when it closes.
  if (now && !now.page.isClosed()) {
    entry.back = now;
    await moveOn(now, entry);
  }
  for (const by of [page, page.mouse, page.keyboard]) entries.set(by, entry);
  installActionPhotos(page);
  // The page's own requests (the app's API calls and its page loads), with
  // how long each took: a step slow because of the app, not because of the
  // recording's own waits, shows here.
  const kept = (request) => ['fetch', 'xhr', 'document'].includes(request.resourceType());
  const keep = (request, status) => {
    // The cockpit's own change of language fetches what it needs: not the step's.
    if (entry.touring) return;
    const type = request.resourceType();
    const t = request.timing();
    let where = request.url();
    try {
      const u = new URL(where);
      where = u.pathname + u.search;
    } catch {
      // Kept as it came.
    }
    if (entry.requests.length < 200) {
      entry.requests.push({
        // A page load is the front's own server (a dev server under test,
        // static files in production); `api` is the app's backend.
        kind: type === 'document' ? 'page' : 'api',
        method: request.method(),
        path: where.slice(0, 200),
        status,
        ms: t.responseEnd >= 0 ? Math.round(t.responseEnd) : null,
        at: t.startTime > 0 ? Math.round(t.startTime) : Date.now(),
        // Where its time went (`phasesOf`): a call slow in the browser's
        // queue is not one slow in the server.
        ...phasesOf(t),
      });
    }
  };
  // What the page says went wrong: its console's errors and what it threw.
  const said = (level, text) => {
    if (!entry.touring && entry.console.length < 20) entry.console.push({ level, text: String(text ?? '').slice(0, 300), at: Date.now() });
  };
  page.on('console', (m) => (m.type() === 'error' ? said('error', m.text()) : undefined));
  page.on('pageerror', (err) => said('exception', err?.message ?? err));
  page.on('requestfinished', (request) => {
    // Its status is one more call to the browser: only for the ones kept,
    // not for each of a development server's hundreds of modules.
    if (!kept(request)) return;
    request
      .response()
      .then((response) => keep(request, response?.status() ?? 0))
      .catch(() => {});
  });
  page.on('requestfailed', (request) => {
    if (kept(request)) keep(request, 0);
  });
  // The app's calls going now, and when one last began or ended: what a
  // step's photo waits for (SETTLING). The config's `ignore` never counts
  // (an analytics beacon, a poll), nor what the cockpit's own change of
  // language asks for.
  const ignore = CONFIG?.photos?.settle?.ignore ?? [];
  const counted = (request) =>
    !entry.touring &&
    SETTLE_KINDS.includes(request.resourceType()) &&
    !ignore.some((x) => (x instanceof RegExp ? x.test(request.url()) : request.url().includes(String(x))));
  page.on('request', (request) => {
    if (!counted(request)) return;
    entry.inflight.set(request, Date.now());
    entry.lastCall = Date.now();
  });
  const callEnded = (request) => {
    const began = entry.inflight.get(request);
    if (began === undefined) return;
    entry.inflight.delete(request);
    entry.lastCall = Date.now();
    if (Date.now() - began >= LASTING_MS) lasting.add(addressOf(request.url()));
  };
  page.on('requestfinished', callEnded);
  page.on('requestfailed', callEnded);
  try {
    // Once a context: a tab the app opens is in its person's context and
    // tells its clicks there too, each to the entry of its own page (none
    // for a tab nobody registered).
    const context = page.context();
    if (!marking.has(context)) {
      marking.add(context);
      await context.exposeBinding('__qaCockpitMark', (source, mark) => {
        const entry = entries.get(source.page);
        // The clicks of the cockpit's own change of language are not the step's.
        if (!entry || entry.marks.length >= 100 || entry.touring) return;
        // One click, one mark: a label clicked clicks its field too, and a
        // double click is two, at the same point within a moment, in the
        // same action (two of the recording's, on one button, are two).
        const last = entry.marks.at(-1);
        const again = last?.kind === 'click' && last.shot === entry.shot && last.vx === mark.vx && last.vy === mark.vy;
        if (mark.kind === 'click' && again && Date.now() - last.at < 300) return;
        // Made by the action being photographed: on its photo. Playwright
        // delivers it before the action returns.
        const shot = entry.shot;
        if (shot) shot.marked = true;
        // When it came, from this clock: the step's start is on it too.
        entry.marks.push({ ...mark, at: Date.now(), shot });
        // The action it marks, timed now: the click itself, not its waits.
        const act = REALTIME && shot ? acts.findLast((a) => a.actor === entry.actor && a.shot === shot) : null;
        if (act && !act.label) Object.assign(act, { label: mark.label, t: Number.isFinite(mark.t) ? mark.t : Date.now() });
      });
      await context.addInitScript(markScript);
      if (REALTIME) await quietly(page, () => context.addInitScript(changeScript));
    }
    if (REALTIME) {
      entry.rt = { sent: [], got: [] };
      await watchRealtime(page, entry.rt, quietly, () => [...new Set(acts.flatMap((a) => a.words ?? []))]);
    }
  } catch {
    // Without marks the photos still come.
  }
  await watchReloads(entry);
  page.once('close', () => void closed(actor, entry));
  if (!poller) {
    poller = setInterval(() => void pollWatch(), 1_000);
    poller.unref();
  }
}

/**
 * A person goes on from one of their pages to another (a tab the app
 * opened, or back from it): what the one gathered for their next photo goes
 * along. The photos of its actions, its calls, what it said, its reloads;
 * not its marks without a photo of their own, which are drawn on the step's
 * photo, of the other page now. Its live view stops: the poll starts the
 * other's.
 */
async function moveOn(from, to) {
  to.marks.push(...from.marks.splice(0).filter((m) => m.shot));
  to.requests.push(...from.requests.splice(0));
  to.console.push(...from.console.splice(0));
  to.reloads.push(...from.reloads.splice(0));
  await stopLive(from);
  // Back on a page a capture films, while somebody watches: its last frame
  // at once, not the tab's until the page paints again.
  if (to.shared && to.watched && to.lastShared) {
    to.latest = to.lastShared;
    sendLive(to.actor, to);
  }
}

/**
 * A person's page has closed by itself while their test goes on (a tab the
 * app opened, which it shuts or the step does): they are back on their page
 * before it, if it is still open, and the step they are in goes on.
 */
async function closed(actor, entry) {
  if (pages.get(actor) !== entry) return drop(entry);
  let back = entry.back;
  while (back?.page.isClosed()) back = back.back;
  if (back) {
    pages.set(actor, back);
    return moveOn(entry, back);
  }
  pages.delete(actor);
  await drop(entry);
  stopPolling();
}

/** A page nobody plays on any more: the photos of its actions that no step's photo took along, which nobody sees, and its live view. */
async function drop(entry) {
  forget([...new Set(entry.marks.map((m) => m.shot).filter(Boolean))]);
  entry.marks = [];
  await stopLive(entry);
}

function stopPolling() {
  if (pages.size === 0 && poller) {
    clearInterval(poller);
    poller = null;
  }
}

/** A person's test is over: their page is nobody's (fixtures.mjs). */
export async function unregister(actor) {
  const entry = pages.get(actor);
  if (!entry) return;
  pages.delete(actor);
  await drop(entry);
  // Nobody's page left: the test is over, and no step of it is open (one
  // cut short by a timeout never said it ended). Only here: a page that
  // closes by itself (closed) leaves the test going on.
  if (pages.size === 0) {
    openSteps = 0;
    stepTitles.length = 0;
  }
  stopPolling();
}

async function pollWatch() {
  let watched = [];
  try {
    const r = await fetch(`${URL_BASE}/api/watch`, { signal: AbortSignal.timeout(2_000) });
    watched = (await r.json()).actors ?? [];
  } catch {
    return;
  }
  for (const [actor, entry] of pages) {
    const want = watched.includes(actor);
    if (entry.shared) {
      // A video's capture paints this person already: its frames, not a
      // screencast of our own (two on one page starve each other).
      if (want && !entry.watched && entry.lastShared) {
        entry.latest = entry.lastShared;
        sendLive(actor, entry);
      }
      entry.watched = want;
      continue;
    }
    if (want && !entry.cdp) await startLive(actor, entry);
    else if (!want && entry.cdp) await stopLive(entry);
  }
}

async function startLive(actor, entry) {
  try {
    const cdp = await entry.page.context().newCDPSession(entry.page);
    entry.cdp = cdp;
    cdp.on('Page.screencastFrame', (f) => {
      cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
      entry.latest = f.data;
      entry.latestMeta = f.metadata;
      const wait = LIVE_INTERVAL_MS - (Date.now() - entry.lastSent);
      if (wait <= 0) sendLive(actor, entry);
      else if (!entry.timer) entry.timer = setTimeout(() => sendLive(actor, entry), wait);
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 55, maxWidth: 1280, maxHeight: 900 });
    // A screencast only sends when the page paints: a person standing still
    // would show nothing. One picture now, so the watcher sees them at once.
    const now = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 55 });
    entry.latest ??= now.data;
    if (!entry.timer) sendLive(actor, entry);
  } catch {
    entry.cdp = undefined;
  }
}

/**
 * The page a capture films (sharedFrames, liveFrame, ownFrames): by the
 * person's name, their page now; by the page itself, that page's, whoever
 * plays on it. A capture's code that has the page and not the name passes
 * the page.
 * @param {string | import('@playwright/test').Page} who
 */
function filmed(who) {
  return typeof who === 'string' ? pages.get(who) : entries.get(who);
}

/**
 * This person's frames come from a capture of the page: a video's
 * (fixtures.mjs), or a project's own, filming its clips with the page's
 * screencast. The live view shows that capture's frames (liveFrame) and
 * takes no screencast of its own: two on one page starve each other of
 * frames. One already going stops. `ownFrames` gives it back.
 * @param {string | import('@playwright/test').Page} who the person, or the page filmed
 */
export async function sharedFrames(who) {
  const entry = filmed(who);
  if (!entry) return;
  entry.shared = true;
  if (entry.cdp) {
    // Somebody was watching: the capture's frames go to them now.
    entry.watched = true;
    await stopLive(entry);
  }
}

/**
 * The capture is over: the live view takes its own screencast again,
 * when somebody watches (pollWatch).
 * @param {string | import('@playwright/test').Page} who the person, or the page filmed
 */
export function ownFrames(who) {
  const entry = filmed(who);
  if (!entry) return;
  entry.shared = false;
  entry.watched = false;
  entry.lastShared = undefined;
}

/**
 * A frame of the capture (base64 JPEG, as CDP's `Page.screencastFrame`
 * gives it), the live view's while somebody watches; its `metadata` too,
 * when there is one, for a note pinned on it (where the page was scrolled
 * to, its window).
 * @param {string | import('@playwright/test').Page} who the person, or the page filmed
 * @param {string} frame
 * @param {any} [metadata]
 */
export function liveFrame(who, frame, metadata) {
  const entry = filmed(who);
  if (!entry) return;
  entry.lastShared = frame;
  // A page the person has left for a tab the app opened: the live view
  // shows the tab. Its last frame is kept for when they are back.
  if (!entry.watched || pages.get(entry.actor) !== entry) return;
  entry.latest = frame;
  entry.latestMeta = metadata;
  const wait = LIVE_INTERVAL_MS - (Date.now() - entry.lastSent);
  if (wait <= 0) sendLive(entry.actor, entry);
  else if (!entry.timer) entry.timer = setTimeout(() => sendLive(entry.actor, entry), wait);
}

function sendLive(actor, entry) {
  entry.timer = undefined;
  if (!entry.latest) return;
  const frame = Buffer.from(entry.latest, 'base64');
  const m = entry.latestMeta;
  entry.latest = undefined;
  entry.latestMeta = undefined;
  entry.lastSent = Date.now();
  // Where the page is, for a note pinned on this picture (server.mjs,
  // holdLive): its address, and from the screencast where it was scrolled
  // to and its window in CSS pixels.
  const headers = { 'Content-Type': 'image/jpeg' };
  try {
    headers['X-QA-URL'] = encodeURIComponent(entry.page.url());
  } catch {
    // A page closing: no address.
  }
  if (m && m.deviceWidth > 0) {
    headers['X-QA-Scroll'] = `${Math.round(m.scrollOffsetX ?? 0)},${Math.round(m.scrollOffsetY ?? 0)}`;
    headers['X-QA-CSS'] = `${Math.round(m.deviceWidth)}x${Math.round(m.deviceHeight)}`;
  }
  void post(`/api/live/${actor}`, frame, headers);
}

async function stopLive(entry) {
  if (entry.timer) clearTimeout(entry.timer);
  entry.timer = undefined;
  const cdp = entry.cdp;
  entry.cdp = undefined;
  if (!cdp) return;
  try {
    await cdp.send('Page.stopScreencast');
    await cdp.detach();
  } catch {
    // The page may already be closed.
  }
}

/**
 * Where a step was written: the first frame of the stack outside this
 * package, so a wrapped `test.step` still reports the recording's line and
 * not the fixtures'.
 * @returns {{ file: string, line: number, column: number } | undefined}
 */
export function callerLocation() {
  const lines = (new Error().stack ?? '').split('\n').slice(1);
  for (const line of lines) {
    // «at fn (C:\x\y.ts:12:3)», «at /x/y.ts:12:3» or a file:// URL (spaces as %20).
    const m = /((?:file:\/\/\/?)?(?:[A-Za-z]:)?[\\/][^():]*?):(\d+):(\d+)\)?\s*$/.exec(line.trim());
    if (!m) continue;
    const file = m[1].startsWith('file:') ? fileURLToPath(m[1]) : m[1];
    if (/node_modules|^node:/.test(file) || path.resolve(file).startsWith(PACKAGE_DIR + path.sep)) continue;
    return { file, line: Number(m[2]), column: Number(m[3]) };
  }
  return undefined;
}

/** A location as the cockpit shows it: relative to the project, forward slashes. */
export function showLocation(loc) {
  if (!loc) return undefined;
  return `${path.relative(PROJECT_DIR, loc.file).split(path.sep).join('/')}:${loc.line}`;
}
