// The cockpit's page. The server is the source of truth (GET /api/state,
// then server-sent events); this file only draws it, in the reader's
// language (i18n.js).
//
// What is on screen is always the suite that is picked:
//   - the PICKER lists every suite with whether it can run, what it tests
//     and who plays in it; picking one shows its newest run, or its cast
//     waiting when it never ran;
//   - the TABLE: one card per person, and a timeline over every step of the
//     run; scrubbing it shows everybody's screen at that moment;
//   - the INSPECTOR of one person: their steps, their photos, and their
//     browser LIVE while the run goes (an MJPEG stream the server relays);
//   - the TRACE of a test, Playwright's own viewer, for every click.

import { LANGS, applyI18n, endonym, getLang, langLabel, listOf, locale, preferLang, quote, setGlobals, setLang, t, tn } from './i18n.js';
import { languageName } from './lang-names.js';

const $ = (id) => document.getElementById(id);

// Lucide icons, inlined: no emoji, no CDN.
const ICONS = {
  // The kinds of device a person plays on (devices.mjs): an allegory on the
  // card, never the device's outline.
  dev_phone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
  dev_tablet: '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><line x1="12" x2="12.01" y1="18" y2="18"/>',
  dev_laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
  dev_desktop: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3"/>',
  pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
  stop: '<rect width="14" height="14" x="5" y="5" rx="2"/>',
  first: '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" x2="5" y1="19" y2="5"/>',
  last: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
  prev: '<path d="m15 18-6-6 6-6"/>',
  next: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
  listChecks: '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
  rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  fileText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  dot: '<circle cx="12" cy="12" r="4"/>',
  languages: '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
  radio: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
  a11y: '<circle cx="16" cy="4" r="1"/><path d="m18 19 1-7-6 1"/><path d="m5 8 3-3 5.5 3-2.36 3.5"/><path d="M4.24 14.5a5 5 0 0 0 6.88 6"/><path d="M13.76 17.5a5 5 0 0 0-6.88-6"/>',
  // A round of a search for races (`replay --chaos`): a die.
  dice: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M16 8h.01"/><path d="M8 8h.01"/><path d="M8 16h.01"/><path d="M16 16h.01"/><path d="M12 12h.01"/>',
  // Changes from an earlier run: two things compared.
  compare: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><path d="M11 18H8a2 2 0 0 1-2-2V9"/>',
  // A report from «Play as»: a flag on what went wrong.
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>',
  hourglass: '<path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/>',
  // A note's thread: a reply sent; a note dismissed.
  send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  // A note that follows from an earlier run.
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
};
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const withIcon = (el, name, text = '') => (el.innerHTML = icon(name) + (text ? `<span>${esc(text)}</span>` : ''));

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const hhmmss = (iso) => (iso ? new Date(iso).toLocaleTimeString(locale(), { hour12: false }) : '');
const when = (iso, second = false) =>
  iso
    ? new Date(iso).toLocaleString(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', ...(second ? { second: '2-digit' } : {}), hour12: false })
    : '';
/** When a run started, to the second if another of its suite started in the same minute: two runs never read the same. */
const runWhen = (x) => {
  const label = when(x.startedAt);
  const twin = (S.state?.runs ?? []).some((y) => y.id !== x.id && (y.suite ?? null) === (x.suite ?? null) && when(y.startedAt) === label);
  return twin ? when(x.startedAt, true) : label;
};
const pathOf = (url) => {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url || '';
  }
};
const testShort = (t) => (t === 'Sessions' ? 'S' : String(t ?? '').split(' · ')[0].split(':')[0].trim().slice(0, 6));
const stepShort = (s) => {
  const head = String(s ?? '').split(' · ')[0].trim();
  return /^[\w]{1,4}$/.test(head) && head !== s ? head : '';
};
const frameLabel = (f) => [testShort(f.test), stepShort(f.step)].filter(Boolean).join('·');
const stepText = (f) => (stepShort(f.step) ? f.step.slice(f.step.indexOf(' · ') + 3) : f.step);
const frameUrl = (f) => `/out/${f.file}`;
// The photo of an ACTION (worker.mjs): the window just before a click, a
// field typed in or a key pressed, with its mark; it belongs to the step
// photographed after it (`of`). Its number is the action's in the step.
const isAction = (f) => f?.kind === 'action';
/** A live picture a person held to pin a note on (server.mjs, holdLive): a
 *  photo of the run, of the step going then, but not a step's own. */
const isLiveShot = (f) => f?.kind === 'live';
/** A photo that is not a step's own: an action's, or a live picture. */
const isSide = (f) => isAction(f) || isLiveShot(f);
const actionNo = (f) => f?.marks?.[0]?.n ?? '';
const actionsOf = (step) => S.frames.filter((x) => x.of === step.seq);
// A mark's number: its action's in the step; in a run from before, its
// place among the marks drawn.
const markNo = (m, i) => m.n ?? i + 1;
const verbOf = (m) => t(m.kind === 'type' ? 'mark.type' : m.kind === 'key' ? 'mark.key' : m.kind === 'pick' ? 'mark.pick' : 'mark.click');
/** How long after its step began a mark came: where a slow screen shows. */
function sinceStep(f, m) {
  if (!Number.isFinite(m?.at) || !f.began) return '';
  const d = m.at - Date.parse(f.began);
  return `${d < 0 ? '-' : '+'}${fmtDur(Math.abs(d))}`;
}

// A person's device: the one of the photo on screen (a suite may put them on
// another than their usual one), else the usual one the config gives them.
const deviceOf = (p, f) => f?.device ?? p?.device ?? null;
const deviceHtml = (d) =>
  d
    ? `<span class="dev" data-tip="${esc(`${d.name}${d.width ? ` · ${d.width}×${d.height}` : ''}`)}">${icon(`dev_${d.kind}` in ICONS ? `dev_${d.kind}` : 'dev_desktop', 'sm')}${esc(d.name)}</span>`
    : '';
const lastDeviceOf = (actor) => S.frames.findLast((f) => f.actor === actor && f.device)?.device ?? S.state?.cast.find((c) => c.id === actor)?.device ?? null;

/** Under a card's name: the device on a line of its own, then the badge and
 *  the email, so no line starts with a separator. */
function whoLines(p, f) {
  const d = deviceOf(p, f);
  const rest = [p.badge, p.email].filter(Boolean).map(esc).join(' · ');
  return `${d ? `<span>${deviceHtml(d)}</span>` : ''}${rest ? `<span>${rest}</span>` : ''}`;
}

/** The inspector's subtitle: the device on a line of its own, then the
 *  suite and the badge. Never a line that starts with a separator. The
 *  device is the photo's on screen: a session is saved on the cast's (a
 *  laptop, unless it says), and a suite may then put the person on a phone. */
function insSubHtml(actor, f = null) {
  const p = S.state.cast.find((c) => c.id === actor);
  const d = f?.device ?? lastDeviceOf(actor);
  const rest = [S.run?.suite ?? S.suite ?? '', p?.badge ?? ''].filter(Boolean).map(esc).join(' · ');
  // A round of a search for races: how its seed slowed this person.
  const slowed = S.run?.chaos?.people?.[actor];
  return (
    `${d ? `<span class="line">${deviceHtml(d)}</span>` : ''}${rest ? `<span class="line">${rest}</span>` : ''}` +
    `${slowed ? `<span class="line slowed">${icon('dice', 'sm')}${esc(slowText(slowed))}</span>` : ''}`
  );
}

// The card shows what the person had on screen: their whole viewport, fitted
// into the card (16:9) and centred, so a laptop fills it and a phone stands
// in the middle, every card the same size. The photo is the whole page (at
// CSS scale), so it is scaled and moved to that window; the page's width is
// taken as the viewport's.
function viewportStyle(f) {
  const vp = f.viewport;
  if (!vp?.width || !vp?.height) return '';
  const k = Math.min(1 / vp.width, 0.5625 / vp.height); // the card's width is 1
  const sx = f.scroll?.x ?? 0;
  const sy = f.scroll?.y ?? 0;
  const left = ((1 - vp.width * k) / 2 - sx * k) * 100;
  const top = ((1 - (vp.height * k) / 0.5625) / 2 - (sy * k) / 0.5625) * 100;
  return `width:${(vp.width * k * 100).toFixed(3)}%;left:${left.toFixed(3)}%;top:${top.toFixed(3)}%`;
}

/** A duration as a person reads it: «0,4 s», «12 s», «2 min 05 s». */
function fmtDur(ms) {
  if (!Number.isFinite(ms)) return '';
  const s = Math.max(0, ms) / 1000;
  if (s < 10) return `${s.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  if (s < 60) return `${Math.floor(s)} s`;
  return `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;
}
// A step this long is worth a look: it is painted amber in the inspector.
const SLOW_STEP_MS = 10_000;
/** Words as a suite's document writes them, as HTML: **bold**, *slanted*,
 *  `code`, and a link's words (it is not followed from here). */
function inlineMd(text) {
  return String(text ?? '')
    .split(/(`[^`]+`)/)
    .map((part, i) =>
      i % 2
        ? `<code>${esc(part.slice(1, -1))}</code>`
        : esc(part)
            .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
            .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
            .replace(/(^|[^*\w])[*_]([^*_\s](?:[^*_]*[^*_\s])?)[*_](?!\w)/g, '$1<i>$2</i>'),
    )
    .join('');
}

/** «6:40», a clock's minutes and seconds. */
const clockOf = (secs) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
/** «~40 s», «~9 min»: how long something usually takes, said roughly. */
function aboutDur(ms) {
  const s = Math.max(0, ms) / 1000;
  return s < 90 ? `~${Math.max(5, Math.round(s / 5) * 5)} s` : `~${Math.round(s / 60)} min`;
}

// WHERE A REQUEST'S TIME WENT (worker.mjs, phasesOf): the parts worth
// saying, a tenth of it or more, so that a call slow in the browser's queue
// is not read as one slow in the server. Requests of runs before 0.17.0
// have none.
const PHASES = ['queued', 'connect', 'server', 'download'];
const msSaid = (ms) => (ms >= 1000 ? fmtDur(ms) : `${ms} ms`);
// The same in the run report, every part that took a millisecond or more.
function phasesMd(q) {
  const said = PHASES.filter((k) => Number.isFinite(q[k]) && q[k] >= 1).map((k) => `${k} ${q[k]} ms`);
  return said.length ? ` (${said.join(', ')})` : '';
}
function phasesSaid(q) {
  if (!PHASES.some((k) => Number.isFinite(q[k]))) return '';
  const said = PHASES.filter((k) => Number.isFinite(q[k]) && q[k] >= 10 && q[k] >= (q.ms ?? 0) / 10);
  return said.map((k) => t(`ins.req_${k}`, { d: msSaid(q[k]) })).join(', ');
}

// ---------------------------------------------------------------- state

const S = {
  state: null,
  suite: null, // the suite picked: what the page shows
  viewRunId: null, // null: follow the newest run of the picked suite
  log: { run: null, loading: null }, // the run whose log the box shows; lines that came while it loaded
  run: null, // the run shown: summary
  frames: [],
  steps: [], // the run's steps as they began and ended, with or without a photo (server.mjs, stepLog)
  moments: [],
  table: { live: true, idx: 0 },
  acting: new Set(),
  ins: null, // { actor, idx, live, fresh, timer, zoom, placed, placing, postitAt }
  notes: [], // the notes on the photos of the run shown (notes.mjs)
  note: null, // the id of the note whose post-it is open
  saying: false, // a reply or a state on its way to the open note's thread
  postitFresh: false, // the open post-it's note is being written for the first time
  showClosed: false, // the tacks of notes resolved or dismissed on the photos too
  carried: [], // notes of earlier runs still open, on this run's photos (notes.mjs, carriedInto)
  carriedMissing: [], // and those this run has no photo for
  origin: null, // «where it was pinned»: { run, startedAt, frame, notes, note, dirty, timer }
  dropped: null, // the note just pinned: its tack lands
  picker: { open: false, active: 0, query: '', hideNoSetup: false, sort: 'name' },
  runPick: { open: false, active: 0 },
  cmpPick: { open: false, active: 0 },
  langsOpen: false, // the languages under the run's option, unfolded
  follow: null, // { from, suite, who }: a run followed by itself (renderFollow)
  chase: false, // a group launched from this page: followed suite by suite
};

async function api(path, opts) {
  const r = await fetch(path, opts);
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(body.code ? t(`err.${body.code}`, body.params ?? {}) : body.error || `HTTP ${r.status}`);
    throw e;
  }
  return body;
}

// The cockpit's version this page's code came with (the first hello).
let pageVersion = null;
let pageBuild = null;

const RUN_ACTIONS = new Set(['reset', 'setup', 'prepare', 'replay', 'full', 'group']);

async function act(action, extra = {}) {
  try {
    const suite = S.suite;
    if ((action === 'full' || action === 'replay') && suiteOf(suite)?.status === 'stale') {
      if (!(await ask(t('status.stale_why', { suite }), t('status.stale_run')))) return { ok: false };
      extra.allowStale = true;
    }
    const res = await api('/api/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        suite,
        headed: $('optHeaded').checked,
        docker: $('optDocker').checked,
        a11y: $('optA11y').checked,
        languages: $('optLangs').checked && S.state?.languages ? chosenLangs() : false,
        realtime: $('optRealtime').checked,
        chaos: $('optChaos').checked ? chaosRounds() : false,
        changes: $('optChanges').checked && !$('optChaos').checked,
        ...extra,
      }),
    });
    if (res.ok === false) banner(res.error, 'err');
    else if (res.warning) banner(desktopText(res.warning), 'warn');
    // A run started from this page is followed, even from an older run on
    // screen: who starts one is there to watch it.
    if (res.ok !== false && RUN_ACTIONS.has(action) && S.viewRunId !== null) {
      S.viewRunId = null;
      await refreshState();
    }
    return res;
  } catch (e) {
    banner(e.message, 'err');
    return { ok: false, error: e.message };
  }
}

/** A line across the page; `action`: a button of its own, { label, run }. */
function banner(text, kind = 'warn', action = null) {
  const b = $('banner');
  if (!text) {
    b.hidden = true;
    return;
  }
  b.className = `banner ${kind}`;
  b.innerHTML =
    `${icon('alert')}<div>${esc(text)}</div>` +
    (action ? `<button class="btn act">${esc(action.label)}</button>` : '') +
    `<button class="btn icon ghost x" aria-label="${esc(t('banner.hide'))}">${icon('x')}</button>`;
  b.querySelector('.x').onclick = () => (b.hidden = true);
  if (action) b.querySelector('.act').onclick = action.run;
  b.hidden = false;
}

const desktopText = (w) => (w && typeof w === 'object' ? t(`err.${w.code}`, w) : w);

// ---------------------------------------------------------------- suites

// Where a suite stands for whoever wants to use it. Without a setup it is
// not usable at all, recorded or not; with one and no recording it can be
// set up and played by hand («Jugar com a»).
const STANDING_ORDER = ['ready', 'stale', 'unrecorded', 'nosetup'];
const standing = (s) => (!s.setup ? 'nosetup' : s.status);

/** The tags of a suite: what it is, or each thing it lacks. */
function tagsOf(s, { running: withRunning = false } = {}) {
  const tags = [];
  // The suite running now, the cockpit's own run or a terminal's it follows:
  // first, and alive, in the picker. Not at the head of the suite's panel,
  // where the run's own chip right under it already says so.
  const task = S.state?.task;
  const running =
    withRunning && task?.suite === s.name
      ? `<span class="chip accent live"><span class="dot"></span>${esc(t('status.running'))}${task.who ? ` · ${esc(task.who)}` : ''}</span>`
      : '';
  if (s.status === 'ready') tags.push(['ok', 'status.ready']);
  if (s.status === 'stale') tags.push(['warn', stampable(s) ? 'status.unstamped' : 'status.stale']);
  if (!s.recorded) tags.push(['', 'status.unrecorded']);
  if (!s.setup) tags.push(['err', 'status.nosetup']);
  return running + tags.map(([cls, key]) => `<span class="chip ${cls}">${esc(t(key))}</span>`).join('');
}

const suiteOf = (name) => S.state?.suites.find((s) => s.name === name) ?? null;
const runsOf = (name) => (S.state?.runs ?? []).filter((r) => r.suite === name);

// NOTES TO REVIEW, by suite (notes.mjs, reviewTally): the notes an agent
// says are fixed, waiting for a person to look and close them, and those
// still open, the agent's to act on. A report from «Play as» counts as one
// note. Only the notes that still say something (notes.mjs, isCurrent):
// pinned since notes could be closed (followSince), or answered since; the
// older ones untouched would mark most suites.
const recentNote = (n) => String(n.createdAt ?? '') >= (S.state?.followSince ?? '') || Boolean(n.thread?.length);
const NOT_PENDING = new Set(['resolved', 'dismissed']);
/** What a run's report from «Play as» leaves, as its notes: `verify`, `open`, or nothing. */
function reportLeft(r) {
  const p = r.kind === 'play' ? r.play : null;
  if (!p || NOT_PENDING.has(p.state) || !(String(r.startedAt ?? '') >= (S.state?.followSince ?? '') || p.thread?.length)) return null;
  return p.state === 'verify' ? 'verify' : 'open';
}
/** A run's notes left to whom: `verify`, a person's to look at; `open`, the agent's. */
function reviewOfRun(r) {
  const v = { verify: r.review?.verify ?? 0, open: r.review?.open ?? 0 };
  const left = reportLeft(r);
  if (left) v[left] += 1;
  return v;
}
/** Every run of a suite together, and when the newest run with notes to review began. */
function reviewOf(name) {
  const v = { verify: 0, open: 0, last: '' };
  for (const r of runsOf(name)) {
    const x = reviewOfRun(r);
    v.verify += x.verify;
    v.open += x.open;
    if (x.verify && !v.last) v.last = r.startedAt ?? r.id;
  }
  return v;
}
/** A notes' tally as the server makes it (notes.mjs, reviewTally), for a run whose notes changed. */
function reviewTallyOf(notes) {
  const recent = notes.filter((n) => n.text.trim() && !NOT_PENDING.has(n.state) && recentNote(n));
  return { verify: recent.filter((n) => n.state === 'verify').length, open: recent.filter((n) => !n.state).length };
}
/** What a suite has to review, as chips: a person's to look at first, the
 *  agent's quieter. `go`, on the suite's panel: each a button to the first
 *  such note (openReview). */
function reviewChips(name, { go = false } = {}) {
  const v = reviewOf(name);
  const chip = (kind, cls, text) => {
    const tip = go ? `${t(`review.${kind}_tip`)} ${t('review.go')}` : t(`review.${kind}_tip`);
    const inner = `${icon('pin', 'sm')}${esc(text)}`;
    return go
      ? `<button class="chip${cls}" type="button" data-review="${kind}" data-tip="${esc(tip)}">${inner}</button>`
      : `<span class="chip${cls}" data-tip="${esc(tip)}">${inner}</span>`;
  };
  return [v.verify ? chip('verify', ' review', tn('review.verify', v.verify)) : '', v.open ? chip('open', '', tn('review.open', v.open)) : ''].join('');
}

/** A note the chip of `kind` counts (reviewTally): to verify, or open. */
const ofKind = (n, kind) => pending(n) && recentNote(n) && (kind === 'verify' ? n.state === 'verify' : !n.state);
/**
 * The notes of `kind` the run on screen shows, in its order: its own and
 * those that follow into it, each on its photo here; then those with no
 * photo in it (the inspector lists them atop the steps); a report from
 * «Play as», on its own run.
 */
function reviewHere(kind) {
  const shown = [
    ...S.notes.filter((n) => ofKind(n, kind)).map((n) => ({ note: n, seq: n.seq, y: n.y })),
    ...S.carried.filter((c) => ofKind(c.note, kind)).map((c) => ({ note: c.note, seq: c.seq, y: c.y })),
  ].sort((a, b) => a.seq - b.seq);
  const lost = S.carriedMissing.filter((c) => ofKind(c.note, kind)).map((c) => ({ note: c.note, lost: true }));
  const report = S.run && reportLeft(S.run) === kind ? [{ report: true }] : [];
  return [...shown, ...lost, ...report];
}

/**
 * A chip of notes to review, pressed: the first such note, its person's
 * inspector open at its photo and its post-it open; one with no photo
 * here, where it was pinned (openOrigin). When the run on screen shows
 * none (they are on an earlier run and do not follow into this one), the
 * newest run that has some, and its first. Closing a note makes the next
 * the first.
 */
async function openReview(kind) {
  if (!S.suite || !S.run) return;
  let here = reviewHere(kind);
  if (!here.length) {
    const there = runsOf(S.suite).find((r) => r.id !== S.run.id && reviewOfRun(r)[kind]);
    if (!there) return;
    S.viewRunId = there.id;
    await viewRun(there.id);
    here = reviewHere(kind);
  }
  const first = here[0];
  if (!first) return;
  if (first.report) return void $('reportNote').scrollIntoView({ block: 'center', behavior: 'smooth' });
  const actor = first.note.actor;
  openInspector(actor);
  if (first.lost) return void openOrigin(first.note.id);
  const i = insFrames().findIndex((f) => f.seq === first.seq);
  if (i === -1) return;
  insGo(i);
  // The photo scrolled to the note, not to where the person was looking
  // (placeOnSheet), once it has its size.
  S.ins.placed = first.seq;
  const img = $('insImg');
  const src = img.getAttribute('src');
  const show = () => {
    if (S.ins?.actor !== actor || img.getAttribute('src') !== src) return;
    if (!img.complete || !img.naturalHeight) return void img.addEventListener('load', show, { once: true });
    const view = $('insView');
    view.scrollTop = Math.max(0, (first.y / img.naturalHeight) * img.clientHeight - view.clientHeight / 2);
    openPostit(first.note);
  };
  requestAnimationFrame(show);
}

function kindLabel(r) {
  if (!r) return '';
  if (!r.kind) return r.label ?? r.id;
  // A run launched from a terminal says whose it is; the looks it took
  // (accessibility, the other languages, real time); a round of a search
  // for races, which one and its seed.
  const l = r.looks;
  const looks = l
    ? [l.a11y && t('looks.a11y'), l.languages && t('looks.languages', { list: l.languages.join(', ') }), l.realtime && t('looks.realtime'), l.network && t('looks.network')]
        .filter(Boolean)
        .map((x) => ` · ${x}`)
        .join('')
    : '';
  const c = r.chaos;
  const round = c
    ? ` · ${!c.group ? t('races.seed', { seed: c.seed }) : c.round === 0 ? t('races.round0_short', { of: c.of }) : t('races.round_short', { round: c.round, of: c.of, seed: c.seed })}`
    : '';
  // A suite of a group of suites (`replay --tag`): the tag, and its place.
  const group = r.group ? ` · ${quote(r.group.tag)} ${r.group.index}/${r.group.of}` : '';
  return `${t(`kind.${r.kind}`)}${r.docker ? ` ${t('kind.docker')}` : ''}${r.who ? ` · ${r.who}` : ''}${looks}${round}${group}`;
}

function defaultSuite() {
  const kept = localStorageGet('suite');
  if (kept && suiteOf(kept)) return kept;
  return (S.state.suites.find((s) => s.status === 'ready') ?? S.state.suites[0])?.name ?? null;
}

/** Pick a suite: the page now shows it, at its newest run if it has one. */
async function pickSuite(name, { followed = null } = {}) {
  if (!suiteOf(name)) return;
  // Picked by a hand, the page no longer follows anything; followed, it
  // keeps where it came from.
  S.follow = followed;
  S.suite = name;
  localStorageSet('suite', name);
  S.viewRunId = null;
  if (S.ins) closeInspector();
  closePicker();
  await viewRun(runsOf(name)[0]?.id ?? null);
  if (!followed) await toReview(name);
}

/**
 * A suite picked with notes to review: when the run on screen shows none
 * of them (they did not follow into it: notes.mjs, carriedInto), the newest
 * run that has some, where they can be looked at and closed.
 */
async function toReview(name) {
  if (!reviewOf(name).verify || !S.run || runStatus(S.run) === 'running') return;
  const shown =
    S.notes.filter((n) => kept(n) && n.state === 'verify' && recentNote(n)).length +
    S.carried.filter((c) => c.note.state === 'verify').length +
    (S.run.kind === 'play' && S.run.play?.state === 'verify' ? 1 : 0);
  if (shown) return;
  const there = runsOf(name).find((r) => reviewOfRun(r).verify);
  if (!there || there.id === S.run.id) return;
  S.viewRunId = there.id;
  await viewRun(there.id);
}

function renderSuitePanel() {
  const s = suiteOf(S.suite);
  $('suitePanel').hidden = !s;
  if (!s) return;
  $('suiteTitle').textContent = s.title;
  $('suiteStatus').innerHTML = tagsOf(s) + reviewChips(s.name, { go: true });
  $('suiteSummary').innerHTML = inlineMd(s.summary);
  $('suiteSummary').classList.remove('open');
  cutSummary();
  $('suiteWhy').textContent = t(`status.${s.status}_why`);
  renderTodo(s);
  $('suiteTests').textContent = tn('suite.tests', s.tests);
  $('suiteCast').innerHTML = s.cast
    .map((p) => `<span class="avatar" title="${esc(cap(p))}">${esc(p[0])}</span>`)
    .join('');
  renderSuiteTags(s);
  $('suiteLast').textContent = s.lastPass ? t('suite.last_pass', { date: s.lastPass.date, result: s.lastPass.result }) : t('suite.no_pass');
  const last = runsOf(s.name)[0];
  $('suiteRun').textContent = last ? t('suite.last_run', { when: when(last.startedAt), status: t(`run.${last.status}`).toLowerCase() }) : '';
  $('suiteBrief').textContent = [$('suiteTests').textContent, $('suiteRun').textContent].filter(Boolean).join(' · ');

  const btn = $('pickerBtn');
  $('pickerDot').className = `sdot ${standing(s)}`;
  $('pickerName').textContent = s.title;
  btn.title = [s.name, ...[...$('suiteStatus').children].map((c) => c.textContent)].join(' · ');
}

/**
 * A suite that cannot run says, in plain sight, what it lacks, which buttons
 * that leaves dead, and the words to hand an agent: a tooltip on a disabled
 * button is where nobody looks.
 */
function renderTodo(s) {
  const ready = s.status === 'ready';
  $('suiteWhy').hidden = !ready;
  $('suiteTodo').hidden = ready;
  if (ready) return;
  // Set up and not recorded: nothing replays it, but a person can play it
  // now. The cockpit is enough for that, so the notice says so first, short
  // and green, and what an agent would do folds away under it.
  const hand = standing(s) === 'unrecorded';
  // Stale, and green with the document as it is now: only a person's stamp
  // is missing (renderStamp), first and in green; an agent folds under it,
  // for a recording that does not do all the document says.
  const stampOnly = stampable(s);
  const soft = hand || stampOnly;
  $('suiteTodo').classList.toggle('soft', soft);
  $('suiteTodoIcon').innerHTML = icon(hand ? 'hand' : stampOnly ? 'check' : 'info', 'lg');
  $('suiteTodoTitle').textContent = t(hand ? 'todo.hand_title' : stampOnly ? 'stamp.title' : 'todo.title');
  $('suiteTodoLead').hidden = !hand;
  $('suiteTodoLead').textContent = hand ? t('todo.hand_lead', { button: t(RUNS[runPlan(s)?.action ?? 'prepare'].label) }) : '';
  $('suiteTodoMoreSum').textContent = t(stampOnly ? 'stamp.more' : 'todo.more');
  const shown = `${s.name} ${soft}`;
  if (renderTodo.shown !== shown) {
    renderTodo.shown = shown;
    $('suiteTodoMore').open = !soft;
  }
  const withFile = (key, file) => esc(t(key, { file: '' })).replace('', `<code>${esc(file)}</code>`);
  const lacks = [];
  const recording = `${S.state.paths.recordings}/${s.recordingFile ?? `${s.name}${S.state.recordingExt}`}`;
  if (!s.recorded) lacks.push(withFile('todo.no_recording', recording));
  if (s.status === 'stale') lacks.push(withFile('todo.stale', recording));
  if (!s.setup) lacks.push(withFile('todo.no_setup', `${S.state.paths.setups}/${s.name}${S.state.setupExt}`));
  $('suiteTodoList').innerHTML = lacks.map((l) => `<li>${l}</li>`).join('');


  const prompt = s.status === 'stale' ? 'todo.prompt_stale' : s.recorded ? 'todo.prompt_setup' : 'todo.prompt_record';
  $('suiteTodoAsk').textContent = t('todo.ask');
  $('suiteTodoPrompt').textContent = t(prompt, { suite: s.name });
  if (!$('suiteTodoCopy').dataset.copied) withIcon($('suiteTodoCopy'), 'copy', t('todo.copy'));
  renderStamp(s);
}

// A STALE RECORDING STAMPED BY HAND (server.mjs, stampOf): its document
// changed after its last stamp, and a green run played every test of the
// recording against the document as it is now. A person who sees that the
// recording does all the document says now marks it up to date. Never a
// run by itself: a test added to the document and not recorded passes
// green unseen, since nothing plays it. So the button is there only after
// such a green run, and only with no test of the document missing from the
// recording, nor one the document no longer has.
const stampable = (s) => s.status === 'stale' && Boolean(s.stamp?.green) && !s.stamp.coverage?.missing.length && !s.stamp.coverage?.extra.length;
function renderStamp(s) {
  const st = s.status === 'stale' && s.recorded ? s.stamp : null;
  $('suiteStamp').hidden = !st;
  if (!st) return;
  const c = st.coverage;
  const said = [st.green ? t('stamp.green', { when: when(st.green.at) }) : t('stamp.none')];
  if (c?.missing.length) said.push(t('stamp.missing', { list: c.missing.join(', ') }));
  if (c?.extra.length) said.push(t('stamp.extra', { list: c.extra.join(', ') }));
  if (stampable(s)) said.push(t(c ? 'stamp.green_hint' : 'stamp.unknown'));
  $('suiteStampText').textContent = said.join(' ');
  $('suiteStampBtn').hidden = !stampable(s);
  withIcon($('suiteStampBtn'), 'check', t('stamp.btn'));
  $('suiteStampBtn').dataset.tip = t('stamp.tip');
}
$('suiteStampBtn').onclick = async () => {
  const s = suiteOf(S.suite);
  if (!s || !stampable(s)) return;
  if (!(await ask(t('stamp.ask', { suite: s.title }), t('stamp.yes')))) return;
  try {
    const res = await api('/api/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'stamp', suite: s.name }) });
    if (res.ok === false) return banner(res.error, 'err');
    await refreshState();
  } catch (e) {
    banner(e.message, 'err');
  }
};

// A SUITE'S TAGS (tags.mjs): the groups of suites it plays in, put on and
// taken off here; tags.json, the same file an agent edits, or `tags`.
const TAG_NAME = /^[a-z0-9][a-z0-9-]{0,31}$/;
function renderSuiteTags(s) {
  $('suiteTagList').innerHTML = (s.tags ?? [])
    .map((tag) => {
      const off = esc(t('tags.remove', { tag }));
      return `<span class="tag-chip">${esc(tag)}<button type="button" class="x" data-untag="${esc(tag)}" aria-label="${off}" data-tip="${off}">${icon('x', 'sm')}</button></span>`;
    })
    .join('');
  $('tagOptions').innerHTML = (S.state.tags ?? [])
    .filter((x) => !(s.tags ?? []).includes(x.name))
    .map((x) => `<option value="${esc(x.name)}">${esc(x.about)}</option>`)
    .join('');
  withIcon($('tagAdd'), 'plus', t('tags.add'));
  $('tagAdd').dataset.tip = t('tags.add_tip');
}

async function changeTag(change, tag) {
  await api('/api/tags', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ suite: S.suite, tag, change }),
  }).catch((e) => banner(e.message, 'err'));
}

function closeTagNew() {
  $('tagNew').hidden = true;
  $('tagAdd').hidden = false;
}
$('suiteTagList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-untag]');
  if (b) void changeTag('remove', b.dataset.untag);
});
$('tagAdd').onclick = () => {
  $('tagAdd').hidden = true;
  $('tagNew').hidden = false;
  $('tagInput').value = '';
  $('tagInput').focus();
};
$('tagInput').onkeydown = (e) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    return closeTagNew();
  }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const tag = $('tagInput').value.trim().toLowerCase().replace(/\s+/g, '-');
  if (!TAG_NAME.test(tag)) return banner(t('tags.bad'), 'warn');
  closeTagNew();
  void changeTag('add', tag);
};
$('tagInput').onblur = () => closeTagNew();

$('suiteTodoCopy').onclick = async () => {
  const btn = $('suiteTodoCopy');
  await navigator.clipboard.writeText($('suiteTodoPrompt').textContent);
  btn.dataset.copied = '1';
  withIcon(btn, 'check', t('todo.copied'));
  setTimeout(() => {
    delete btn.dataset.copied;
    withIcon(btn, 'copy', t('todo.copy'));
  }, 2000);
};

// ---------------------------------------------------------------- language

// Each language by its own name, and under it the name in the one in use;
// its badge, the language without the country (PT for pt-BR).
const badgeOf = (l) => l.split('-')[0].toUpperCase();

function renderLang() {
  const cur = getLang();
  const btn = $('langBtn');
  btn.innerHTML = `${icon('languages')}<span class="code">${badgeOf(cur)}</span>${icon('down', 'sm')}`;
  btn.setAttribute('aria-label', `${t('lang.label')}: ${endonym(cur)}`);
  $('langMenu').innerHTML = LANGS.map(
    (l) => `<button type="button" class="lang-item" data-lang="${l}" lang="${l}" aria-current="${l === cur}">
      <span class="badge">${badgeOf(l)}</span>
      <span><b>${esc(endonym(l))}</b>${l === cur ? '' : `<span class="sub" lang="${cur}">${esc(langLabel(l))}</span>`}</span>
      ${l === cur ? icon('check', 'tick') : '<span></span>'}
    </button>`,
  ).join('');
}

function changeLang(next) {
  setLang(next);
  labelButtons();
  renderLang();
  renderAll();
  if (S.ins) {
    const p = S.state.cast.find((c) => c.id === S.ins.actor);
    renderInsSub();
    withIcon($('insPlayAs'), 'external', t('card.play_as', { name: cap(S.ins.actor) }));
  }
}

$('langMenu').addEventListener('click', (e) => {
  const item = e.target.closest('[data-lang]');
  if (!item) return;
  $('lang').open = false;
  if (item.dataset.lang !== getLang()) changeLang(item.dataset.lang);
  $('langBtn').focus();
});
$('lang').addEventListener('toggle', () => {
  if ($('lang').open) $('langMenu').querySelector('[aria-current="true"]')?.focus();
});
$('lang').addEventListener('keydown', (e) => {
  if (!$('lang').open) return;
  if (e.key === 'Escape') {
    $('lang').open = false;
    $('langBtn').focus();
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const items = [...$('langMenu').querySelectorAll('.lang-item')];
    const i = items.indexOf(document.activeElement);
    items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
  } else return;
  e.preventDefault();
});

/** The tag the picker shows the suites of (tags.mjs), or null for all of them. */
const pickerTag = () => (S.picker.tag ? ((S.state?.tags ?? []).find((x) => x.name === S.picker.tag) ?? null) : null);

function pickerItems() {
  const q = S.picker.query.trim().toLowerCase();
  const tag = pickerTag();
  const review = pickerReview();
  const all = (S.state?.suites ?? []).filter(
    (s) =>
      (!q || `${s.title} ${s.name} ${s.summary}`.toLowerCase().includes(q)) &&
      (s.setup || !S.picker.hideNoSetup) &&
      (!tag || tag.suites.includes(s.name)) &&
      (!review || reviewOf(s.name).verify),
  );
  // A tag's suites in the order its group plays them (tags.json); those
  // with notes to review, the newest run with some first; the rest by
  // where they stand.
  if (tag) return all.sort((a, b) => tag.suites.indexOf(a.name) - tag.suites.indexOf(b.name));
  if (review) return all.sort((a, b) => reviewOf(b.name).last.localeCompare(reviewOf(a.name).last));
  const byStanding = STANDING_ORDER.flatMap((st) => all.filter((s) => standing(s) === st));
  if (pickerSort() !== 'recent') return byStanding;
  // The last run first: the suites just played, a long list or not; the
  // ones never played here after them, by where they stand.
  const played = byStanding.filter((s) => lastRunAt(s)).sort((a, b) => lastRunAt(b).localeCompare(lastRunAt(a)));
  return [...played, ...byStanding.filter((s) => !lastRunAt(s))];
}

// THE PICKER'S ORDER, once there are more suites than a glance takes in:
// by where they stand and their name (as always), or their last run first,
// to find the ones just played among many. Kept for the next visit; a
// tag's suites keep the order its group plays them in.
const SORT_FROM = 6;
const lastRunAt = (s) => runsOf(s.name)[0]?.startedAt ?? '';
const pickerSort = () => ((S.state?.suites ?? []).length >= SORT_FROM && S.picker.sort === 'recent' ? 'recent' : 'name');

// THE SUITES TO REVIEW, in the picker: a chip shows only those with notes
// an agent says are fixed, waiting for a person to look; it is there while
// one has some, and kept for the next visit, as a tag is.
const suitesToReview = () => (S.state?.suites ?? []).filter((s) => reviewOf(s.name).verify).length;
const pickerReview = () => S.picker.review && suitesToReview() > 0;

function renderPickerReview() {
  const n = suitesToReview();
  $('pickerReview').hidden = !n;
  const on = pickerReview();
  const b = $('pickerReviewBtn');
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
  b.innerHTML = `${icon('pin', 'sm')}${esc(t('picker.review'))}<span class="n">${n}</span>`;
  b.dataset.tip = t('picker.review_tip');
}

// A TAG'S GROUP, in the picker (tags.mjs, `replay --tag`): a chip per tag
// shows only its suites, and plays them all, one after another, each from
// fresh data; the first that fails stops the rest unless the box says not.
function renderPickerTags() {
  const tags = S.state?.tags ?? [];
  if (S.picker.tag && !pickerTag()) S.picker.tag = null;
  $('pickerTags').hidden = !tags.length;
  $('pickerTags').innerHTML = tags.length
    ? [
        `<button type="button" class="tag-pick${S.picker.tag ? '' : ' on'}" data-tag="">${esc(t('group.all'))}</button>`,
        ...tags.map(
          (x) =>
            `<button type="button" class="tag-pick${x.name === S.picker.tag ? ' on' : ''}" data-tag="${esc(x.name)}"${x.about ? ` data-tip="${esc(x.about)}"` : ''}>${esc(x.name)}<span class="n">${x.suites.length}</span></button>`,
        ),
      ].join('')
    : '';
  const tag = pickerTag();
  $('pickerPlay').hidden = !tag;
  if (!tag) return;
  const playable = tag.suites.filter((n) => {
    const s = suiteOf(n);
    return s && s.recorded && s.setup && s.status !== 'stale';
  }).length;
  $('pickerPlayAbout').textContent = tag.about;
  $('pickerPlayAbout').hidden = !tag.about;
  withIcon($('groupPlay'), 'play', tn('group.play', playable, { tag: tag.name }));
  $('groupPlay').disabled = Boolean(S.state?.task) || Boolean(busyElsewhere()) || !S.state?.stack?.up || !playable;
  const skipped = tag.suites.length - playable;
  $('groupPlay').dataset.tip = skipped ? `${t('group.play_tip')} ${tn('group.skip_tip', skipped)}` : t('group.play_tip');
}

function renderPicker() {
  renderPickerReview();
  renderPickerTags();
  // «Hide the ones with no setup» only while there is one to hide: it comes
  // back, as it was left, with the next suite that has none.
  $('pickerHideRow').hidden = (S.state?.suites ?? []).every((s) => s.setup);
  const items = pickerItems();
  // -1: no item lit (the suite on screen is not in the list), until a key moves.
  S.picker.active = Math.max(-1, Math.min(items.length - 1, S.picker.active));
  let html = '';
  let group = null;
  // A tag chosen: its suites under one heading, numbered in the order its
  // group plays them; one that cannot play says so by its own tag.
  const tag = pickerTag();
  if (tag && items.length) html += `<div class="picker-group">${esc(t('group.order'))} <span class="count">${items.length}</span></div>`;
  const sortBox = $('pickerSort');
  const review = pickerReview();
  sortBox.hidden = Boolean(tag) || review || (S.state?.suites ?? []).length < SORT_FROM;
  for (const b of sortBox.querySelectorAll('[data-sort]')) {
    const on = b.dataset.sort === pickerSort();
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
  // Under a heading each: where they stand, or, last run first, played or not yet.
  const groupOf = (s) => (review ? 'review' : pickerSort() === 'recent' ? (lastRunAt(s) ? 'recent' : 'never_run') : standing(s));
  items.forEach((s, i) => {
    if (!tag && groupOf(s) !== group) {
      group = groupOf(s);
      const n = items.filter((x) => groupOf(x) === group).length;
      html += `<div class="picker-group">${esc(t(`picker.${group}`))} <span class="count">${n}</span></div>`;
    }
    const last = runsOf(s.name)[0];
    const meta = [
      tn('suite.tests', s.tests),
      listOf(s.cast.map(cap)),
      last ? t('suite.last_run', { when: when(last.startedAt), status: t(`run.${last.status}`).toLowerCase() }) : null,
    ]
      .filter(Boolean)
      .join(' · ');
    html += `<div class="picker-item ${standing(s)}${i === S.picker.active ? ' active' : ''}" role="option" id="opt-${esc(s.name)}" data-name="${esc(s.name)}" aria-selected="${s.name === S.suite}">
      <span class="sdot ${standing(s)}"></span>
      <span>${tag ? `<span class="ord">${tag.suites.indexOf(s.name) + 1}</span>` : ''}<span class="t">${esc(s.title)}</span> <span class="slug">${esc(s.name)}</span></span>
      <span class="tags">${tagsOf(s, { running: true })}${reviewChips(s.name)}</span>
      <span class="d">${esc(s.summary)}</span>
      <span class="m">${esc(meta)}</span>
      ${s.tags?.length ? `<span class="g">${s.tags.map((g) => `<span class="tag-mark">#${esc(g)}</span>`).join('')}</span>` : ''}
    </div>`;
  });
  $('pickerList').innerHTML = html || `<p class="picker-empty">${esc(t('picker.empty'))}</p>`;
  const active = items[S.picker.active];
  for (const id of ['pickerSearch', 'pickerList']) $(id).setAttribute('aria-activedescendant', active ? `opt-${active.name}` : '');
  $('pickerList').querySelector('.picker-item.active')?.scrollIntoView({ block: 'nearest' });
}

/**
 * A panel opened under its button, moved to the left as far as it must to
 * end inside the window: the suite picker sits near the right edge since
 * the run has one button.
 */
function keepInView(pop) {
  pop.style.left = '';
  if (pop.hidden) return;
  const r = pop.getBoundingClientRect();
  const over = r.right - (document.documentElement.clientWidth - 12);
  const shift = Math.max(0, Math.min(over, r.left - 12));
  if (shift > 0) pop.style.left = `${-Math.ceil(shift)}px`;
}
addEventListener('resize', () => {
  if (S.picker.open) keepInView($('pickerPop'));
  if (S.runPick.open) keepInView($('runPop'));
});

function openPicker() {
  S.picker.open = true;
  S.picker.query = '';
  $('pickerSearch').value = '';
  const items = pickerItems();
  S.picker.active = items.findIndex((s) => s.name === S.suite);
  $('pickerPop').hidden = false;
  $('pickerBtn').setAttribute('aria-expanded', 'true');
  keepInView($('pickerPop'));
  renderPicker();
  // The list has the keys, not the box: nothing lit up nor blinking on
  // opening. Typing goes to the box.
  $('pickerList').focus({ preventScroll: true });
}

function closePicker() {
  if (!S.picker.open) return;
  S.picker.open = false;
  $('pickerPop').hidden = true;
  $('pickerBtn').setAttribute('aria-expanded', 'false');
}

$('pickerBtn').onclick = () => (S.picker.open ? closePicker() : openPicker());
S.picker.tag = localStorageGet('pickerTag') || null;
S.picker.review = localStorageGet('pickerReview') === '1';
$('pickerReviewBtn').onclick = () => {
  S.picker.review = !pickerReview();
  localStorageSet('pickerReview', S.picker.review ? '1' : '0');
  S.picker.active = 0;
  renderPicker();
};
$('pickerTags').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tag]');
  if (!b) return;
  S.picker.tag = b.dataset.tag || null;
  localStorageSet('pickerTag', S.picker.tag ?? '');
  // The cursor on the suite on screen if the tag has it; else on none: the
  // first one lit read as chosen, and stayed so.
  S.picker.active = pickerItems().findIndex((x) => x.name === S.suite);
  renderPicker();
});
$('groupStopFirst').checked = localStorageGet('groupStopFirst') !== '0';
$('groupStopFirst').onchange = () => localStorageSet('groupStopFirst', $('groupStopFirst').checked ? '1' : '0');
$('groupPlay').onclick = async () => {
  const tag = pickerTag();
  if (!tag) return;
  closePicker();
  if (!(await playersAgree('reset'))) return;
  // Launched here: the page goes with each suite as it begins, while no
  // inspector or note is open (renderFollow).
  S.chase = true;
  void act('group', { tag: tag.name, keepGoing: !$('groupStopFirst').checked, chaos: false });
};
S.picker.sort = localStorageGet('pickerSort') === 'recent' ? 'recent' : 'name';
$('pickerSort').addEventListener('click', (e) => {
  const sort = e.target.closest('[data-sort]')?.dataset.sort;
  if (!sort || sort === S.picker.sort) return;
  S.picker.sort = sort;
  localStorageSet('pickerSort', sort);
  S.picker.active = 0;
  renderPicker();
});
S.picker.hideNoSetup = localStorageGet('hideNoSetup') === '1';
$('pickerHide').checked = S.picker.hideNoSetup;
$('pickerHide').onchange = () => {
  S.picker.hideNoSetup = $('pickerHide').checked;
  localStorageSet('hideNoSetup', S.picker.hideNoSetup ? '1' : '0');
  S.picker.active = 0;
  renderPicker();
};
$('pickerSearch').oninput = (e) => {
  S.picker.query = e.target.value;
  S.picker.active = 0;
  renderPicker();
};
// The keys, in the box and in the list alike; the filter's box keeps its
// own but Escape. A letter typed in the list goes to the box.
$('pickerPop').onkeydown = (e) => {
  if ((e.target === $('pickerHide') || e.target.closest?.('#pickerTags, #pickerPlay')) && e.key !== 'Escape') return;
  const items = pickerItems();
  if (e.key === 'ArrowDown') S.picker.active = Math.min(items.length - 1, S.picker.active + 1);
  else if (e.key === 'ArrowUp') S.picker.active = Math.max(0, S.picker.active - 1);
  else if (e.key === 'Enter') return items[S.picker.active] && void pickSuite(items[S.picker.active].name);
  else if (e.key === 'Escape') {
    closePicker();
    return $('pickerBtn').focus();
  } else {
    if (e.target !== $('pickerSearch') && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) $('pickerSearch').focus();
    return;
  }
  e.preventDefault();
  renderPicker();
};
$('pickerList').addEventListener('click', (e) => {
  const item = e.target.closest('[data-name]');
  if (item) void pickSuite(item.dataset.name);
});
// A click outside a menu closes it. Where the click was is the path it took
// as it happened: a menu that draws itself again on that very click (a
// tag chosen in the suite picker) has taken the clicked element out by
// the time the click gets here, and `closest` would find it outside.
document.addEventListener('click', (e) => {
  const path = e.composedPath();
  const outside = (id) => !path.some((el) => el.id === id);
  if (outside('picker')) closePicker();
  if (outside('runPicker')) closeRunPick();
  if (outside('cmpPicker')) closeCmpPick();
  if (outside('opts')) $('opts').open = false;
  if (outside('runMore')) $('runMore').open = false;
  if (outside('lang')) $('lang').open = false;
});

// ---------------------------------------------------------------- runs and moments

function buildMoments() {
  const out = [];
  for (const f of S.frames) {
    if (isLiveShot(f)) continue;
    const key = `${f.test}\u0001${f.step}`;
    let m = out[out.length - 1];
    if (!m || m.key !== key) {
      m = { key, test: f.test, step: f.step, lastSeq: f.seq, actors: new Set(), failed: false };
      out.push(m);
    }
    m.lastSeq = f.seq;
    if (f.status !== 'context') m.actors.add(f.actor);
    if (f.status === 'failed') m.failed = true;
  }
  S.moments = out;
}

async function viewRun(id) {
  if (!id) {
    S.run = null;
    S.frames = [];
    S.steps = [];
    S.notes = [];
    S.carried = [];
    S.carriedMissing = [];
  } else {
    const r = await api(`/api/runs/${encodeURIComponent(id)}`);
    const { frames, notes, pinned, carried, carriedMissing, steps, ...summary } = r;
    S.run = summary;
    S.frames = frames;
    S.steps = steps ?? [];
    S.notes = notes ?? [];
    S.carried = carried ?? [];
    S.carriedMissing = carriedMissing ?? [];
    // A copy with the pins that nobody drew (the page that changed the notes
    // closed first): this page draws it.
    for (const seq of new Set(S.notes.filter(kept).map((n) => n.seq))) if (!pinned?.includes(seq)) schedulePinned(seq);
  }
  buildMoments();
  S.table.live = true;
  renderAll();
  await loadRunLog(id);
}

// ---------------------------------------------------------------- the log of the run on screen

/** The log box shows the run on screen, as the table does: read from the
 *  run's own file, then its lines as they come. Lines that arrive while
 *  the file is on its way wait, and only the newer ones follow it. */
async function loadRunLog(id) {
  S.log = { run: id, loading: [] };
  $('logBox').innerHTML = '';
  renderLogWhat();
  let lines = [];
  if (id) {
    try {
      lines = await api(`/api/runs/${encodeURIComponent(id)}/log`);
    } catch {
      lines = [];
    }
  }
  if (S.log.run !== id) return; // another run was put on screen meanwhile
  const waiting = S.log.loading ?? [];
  S.log.loading = null;
  $('logBox').innerHTML = '';
  lines.forEach(logLine);
  const last = lines.at(-1)?.time ?? '';
  for (const entry of waiting) if (entry.time > last) logLine(entry);
}

/** A line from the server: the run on screen's, or the first line of a new
 *  run of the suite being followed (the box starts over with it). A line of
 *  no run (a reset on its own) is context while following; another suite's
 *  run is not this page's business. */
function onLogLine(entry) {
  const following = S.viewRunId === null;
  if (entry.run && entry.run !== S.log.run) {
    if (!following || entry.suite !== S.suite) return;
    S.log = { run: entry.run, loading: null };
    $('logBox').innerHTML = '';
    renderLogWhat();
  } else if (!entry.run && !following) return;
  if (S.log.loading) S.log.loading.push(entry);
  else logLine(entry);
}

/** Whose log it is, in the box's header. */
function renderLogWhat() {
  const r = S.log.run ? ((S.run?.id === S.log.run ? S.run : null) ?? runsOf(S.suite).find((x) => x.id === S.log.run) ?? S.state?.run) : null;
  $('logWhat').textContent = r && r.id === S.log.run ? `${kindLabel(r)} · ${when(r.startedAt)}` : '';
}

function isRunning() {
  return Boolean(S.state?.task) && S.run && S.state?.run && S.run.id === S.state.run.id && S.run.status === 'running';
}

// ---------------------------------------------------------------- header, status

// THE FAVICON WAVES WHILE A RUN GOES, so a browser full of tabs still
// tells, from the tab strip, whether a test is running. Four
// frames of the favicon's octopus, each leg rising in turn after the one
// before it, swapped while the cockpit runs or follows a run; the still
// favicon.svg otherwise. The frames are made from favicon.svg itself, so a
// new favicon waves too. The beat comes from a worker: a background tab's
// own timers are slowed to a tick a second, and a background tab is the
// very one whose favicon is being looked at.
const WAVE_MS = 100;
// With less motion asked for (`prefers-reduced-motion`, which Windows sets
// when its «Animation effects» are off, often a company's policy and nobody's
// choice), the octopus waves all the same, for it is how the cockpit says a
// run is going: twice as slow (four times looked out of breath), and the
// logo's legs half as high (cockpit.css). The favicon and the logo keep one
// pace.
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const waveMs = () => (lessMotion.matches ? 2 : 1) * WAVE_MS;
let waveFrames = null;
let waveTimer = null; // the worker that beats while the favicon waves

async function makeWaveFrames() {
  const svg = await fetch('favicon.svg').then((r) => r.text());
  const legs = [...svg.matchAll(/<path d="M([\d.]+) ([\d.]+) L([\d.]+) ([\d.]+)" stroke="(#[0-9a-fA-F]+)"\/>/g)];
  if (legs.length === 0) return [];
  return [0, 1, 2, 3].map((k) => {
    let drawn = svg;
    legs.forEach((m, i) => {
      const [sx, sy, ex, ey] = m.slice(1, 5).map(Number);
      const phase = (2 * Math.PI * (k - i)) / 4;
      const lift = -2 * (1 - Math.cos(phase)); // 0 at rest, up to 4 units up
      const bend = 3 * Math.sin(phase); // the leg sways as it rises
      const cx = (sx + ex) / 2 + bend;
      const cy = (sy + ey) / 2;
      drawn = drawn.replace(m[0], `<path d="M${sx} ${sy} Q${cx.toFixed(2)} ${cy} ${(ex + bend / 2).toFixed(2)} ${(ey + lift).toFixed(2)}" stroke="${m[5]}"/>`);
    });
    return `data:image/svg+xml,${encodeURIComponent(drawn)}`;
  });
}

async function waveFavicon(on) {
  const link = document.querySelector('link[rel="icon"]');
  if (!link) return;
  if (on && !waveTimer) {
    waveFrames ??= await makeWaveFrames().catch(() => []);
    if (!waveFrames.length || waveTimer) return;
    let k = 0;
    const beat = new Blob([`setInterval(() => postMessage(0), ${waveMs()});`], { type: 'text/javascript' });
    waveTimer = new Worker(URL.createObjectURL(beat));
    waveTimer.onmessage = () => {
      k = (k + 1) % waveFrames.length;
      link.href = waveFrames[k];
    };
  } else if (!on && waveTimer) {
    waveTimer.terminate();
    waveTimer = null;
    link.href = 'favicon.svg';
  }
}

// THE LOGO WAVES TOO, on the favicon's beat. At 36 px there is room for a
// smooth wave, so it is CSS (cockpit.css, «legWave»), not frames: each leg
// swings from its root and rises into the head, a quarter of a beat after
// the one before it, as the favicon's. The <img> becomes the SVG itself so
// its legs can be reached; any logo whose legs are the paths of an unfilled
// group waves.
async function inlineLogo() {
  const img = document.querySelector('img.mark');
  const text = img && (await fetch(img.getAttribute('src')).then((r) => r.text()));
  const svg = text && new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  if (svg?.nodeName !== 'svg') return;
  svg.setAttribute('class', 'mark');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.setProperty('--beat', `${4 * waveMs()}ms`);
  svg.querySelectorAll('g[fill="none"] > path').forEach((leg, i) => {
    const root = /^M\s*([\d.]+)[ ,]+([\d.]+)/.exec(leg.getAttribute('d') ?? '');
    if (!root) return;
    leg.classList.add('leg');
    leg.style.transformOrigin = `${root[1]}px ${root[2]}px`;
    // Its place in the wave, in quarters of a beat (cockpit.css).
    leg.style.setProperty('--n', String(i - 4));
  });
  img.replaceWith(document.importNode(svg, true));
  waveLogo(Boolean(S.state?.task));
}

const waveLogo = (on) => document.querySelector('svg.mark')?.classList.toggle('waving', on);

// Less motion asked for, or no longer, with the page open: the new pace at once.
lessMotion.addEventListener('change', () => {
  document.querySelector('svg.mark')?.style.setProperty('--beat', `${4 * waveMs()}ms`);
  if (waveTimer) void waveFavicon(false).then(() => waveFavicon(true));
});

function renderHeader() {
  const st = S.state;
  if (!st) return;
  // The app's other languages, a run's option when its config says how to change them.
  $('optLangsRow').hidden = !st.languages;
  renderOptions();
  renderLangPicks();
  renderChaosPicks();
  void waveFavicon(Boolean(st.task));
  waveLogo(Boolean(st.task));
  // Which QA Cockpit this is: on its name and its logo (an image, or the
  // drawing that waves in its place).
  const named = st.version ? `QA Cockpit ${st.version}` : 'QA Cockpit';
  for (const el of [$('brandName'), document.querySelector('.brand .mark')]) if (el) el.dataset.tip = named;
  const chip = $('stackChip');
  // Down while a run holds it: the run's own reset, for a moment, not an
  // alarm (CritKeep read «stopped» in red in the middle of a full run).
  const resetting = !st.stack.up && Boolean(st.task || st.lock);
  chip.className = `chip ${st.stack.up ? 'ok' : resetting ? 'warn' : 'err'}`;
  chip.innerHTML = `<span class="dot"></span>${esc(t(st.stack.up ? 'stack.up' : resetting ? 'stack.restarting' : 'stack.down', { p: st.project }))}`;
  const { front, back } = st.stack;
  $('stackSub').textContent = resetting
    ? t('stack.sub_restarting')
    : !front
      ? t('stack.sub_down')
      : back && back !== front
        ? t('stack.sub', { front, back })
        : t('stack.sub_app', { front });
  // The stack taken from outside the cockpit (a terminal's run, lib/lock.mjs):
  // who, and in the tooltip what and since when. The cockpit's own task has
  // its own pill.
  const other = busyElsewhere();
  $('busyChip').hidden = !other;
  if (other) $('busyChip').innerHTML = `<span class="dot"></span>${esc(t('busy.chip', { who: other.who }))}`;
  refreshTip();
  renderSuitePanel();
  updateButtons();
  if (st.desktopWarning) banner(desktopText(st.desktopWarning), 'warn');
  // Older than the package installed now (server.mjs): it starts no run.
  // Not so any more (restarted): the banner goes. A page older than the
  // cockpit that answers it: reloaded, it is the cockpit's.
  if (S.pageOld) banner(t('err.page_outdated', { running: S.pageOld }), 'warn', { label: t('err.reload_now'), run: reloadNow });
  else if (st.outdated) banner(t('err.cockpit_outdated', st.outdated), 'err');
  else if (renderHeader.outdated && !st.desktopWarning) banner(null);
  renderHeader.outdated = Boolean(st.outdated || S.pageOld);
  optOff('optHeaded', st.desktopWarning ? t('opts.off_screen') : null, st.desktopWarning ? desktopText(st.desktopWarning) : null);
}

/** Who holds the stack when it is not the cockpit's own task, or null. */
const busyElsewhere = () => (S.state?.lock && !S.state.lock.mine ? S.state.lock : null);
const hhmm = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

// THE RUN BUTTON does what the suite needs now, and says so in its words: a
// replay when the stack's data is as the suite's setup left it, the whole
// run (reset, setup, replay) when it is not, a reset and setup when the
// suite is only played by hand. Every other way is under its arrow, only
// those the suite can take; none when only an agent can help (no setup:
// the suite's panel says what to ask). What the data is: stackdata.mjs.
const RUNS = {
  full: { icon: 'play', label: 'btn.full', tip: 'btn.full_title' },
  replay: { icon: 'rotate', label: 'btn.replay', tip: 'btn.replay_title' },
  prepare: { icon: 'listChecks', label: 'btn.prepare', tip: 'btn.prepare_title' },
  setup: { icon: 'listChecks', label: 'btn.setup', tip: 'btn.setup_title' },
  reset: { icon: 'database', label: 'btn.reset', tip: 'btn.reset_title' },
};

/** The main button's run for the suite now: { action, why? }, or null when it has no setup. */
function runPlan(s) {
  if (!s?.setup) return null;
  const d = S.state?.data;
  // Played by hand: the suite's setup on fresh data; right after a reset,
  // the setup alone.
  if (!s.recorded) return { action: d?.state === 'reset' ? 'setup' : 'prepare' };
  // A search for races starts each round from fresh data by itself.
  if ($('optChaos').checked) return { action: 'full' };
  if (d?.state === 'setup' && d.suite === s.name) return { action: 'replay' };
  // Spent, played by hand, another suite's, or nothing known: from the start.
  return { action: 'full', why: staleWhy(s.name) ?? t('data.unknown') };
}

/**
 * The other runs the suite can take, under the arrow: a recording only with
 * the setup that makes its data, a setup alone only right after a reset.
 */
function otherRuns(s, plan) {
  const both = Boolean(s?.recorded && s.setup);
  const reset = S.state?.data?.state === 'reset';
  return [both && 'full', both && 'replay', s?.setup && 'prepare', s?.setup && reset && 'setup', 'reset'].filter((a) => a && a !== plan?.action);
}

function updateButtons() {
  const st = S.state;
  if (!st) return;
  const s = suiteOf(S.suite);
  const other = busyElsewhere();
  const off = Boolean(st.task) || Boolean(other) || !st.stack.up;
  const plan = runPlan(s);
  S.plan = plan;
  const run = $('btnRun');
  run.hidden = Boolean(st.task) || !plan;
  $('runMore').hidden = Boolean(st.task);
  if (st.task) $('runMore').open = false;
  // A terminal's run is followed, not owned: it stops in its terminal.
  $('btnStop').hidden = !st.task || Boolean(st.task.external);
  run.disabled = off;
  // The arrow joined to the main button, or on its own when there is none.
  $('runGroup').classList.toggle('alone', !plan);
  $('runMoreBtn').classList.toggle('primary', Boolean(plan));
  if (plan) {
    const r = RUNS[plan.action];
    run.innerHTML = icon(r.icon) + `<span>${esc(t(r.label))}</span>` + looksHtml();
    run.dataset.tip = !st.stack.up
      ? t('stack.sub_down')
      : [plan.why ? t('run.first', { why: plan.why }) : t(r.tip), s.status === 'stale' && t('status.stale_why', { suite: s.name })].filter(Boolean).join(' ');
  }
  $('runMoreBtn').dataset.tip = t('btn.more');
  const menu = otherRuns(s, plan)
    .map((a) => {
      const r = RUNS[a];
      return `<button type="button" class="run-way${a === 'reset' ? ' danger' : ''}" role="menuitem" data-way="${a}"${off ? ' disabled' : ''}>${icon(r.icon)}<span><b>${esc(t(r.label))}</b><span>${esc(t(r.tip))}</span></span></button>`;
    })
    .join('');
  // Drawn again only when it changes: an open menu keeps its focus.
  if (updateButtons.menu !== menu) {
    updateButtons.menu = menu;
    $('runMenu').innerHTML = menu;
  }
  // Somebody else has the stack: one run at a time, and who.
  for (const el of [run, $('runMoreBtn')]) {
    if (other) el.dataset.tipKind = 'busy';
    else delete el.dataset.tipKind;
  }
  refreshTip();
}

// ---------------------------------------------------------------- tooltips

/** The page's own tooltip, in place of the browser's `title`: it can be
 *  laid out, and the keyboard's focus shows it at once. Under the pointer
 *  it waits for a hand that stays (a second), so that one moving across
 *  the page shows nothing; from one tooltip to the next, a moment. An
 *  element gives its words in `data-tip`, or names a builder of TIPS in
 *  `data-tip-kind` (which falls back on `data-tip` when it has nothing to
 *  say). Disabled buttons still get pointer events, so a dead button can
 *  say why. */
const TIP_DELAY_MS = 1000;
const TIP_NEXT_MS = 300;
const TIPS = {
  // A button that is only an icon: its name, then what it does.
  named(el) {
    return `<div class="tip-text"><b>${esc(el.getAttribute('aria-label') ?? '')}</b>${el.dataset.tip ? `<br>${esc(el.dataset.tip)}` : ''}</div>`;
  },
  // An option off, and why (optOff).
  off(el) {
    return `<div class="tip-text"><b>${esc(el.dataset.why)}</b>${el.dataset.more ? `<br>${esc(el.dataset.more)}` : ''}</div>`;
  },
  busy() {
    const b = busyElsewhere();
    if (!b) return null;
    const mins = Math.max(0, Math.round((Date.now() - new Date(b.since).getTime()) / 60_000));
    return `<div class="tip-head"><span class="dot"></span>${esc(t('busy.chip', { who: b.who }))}</div>
      <dl class="tip-rows">
        <dt>${esc(t('busy.doing'))}</dt><dd><code>${esc(b.command)}</code></dd>
        <dt>${esc(t('busy.since'))}</dt><dd>${esc(hhmm(b.since))} · ${esc(tn('busy.ago', mins))}</dd>
        ${b.where ? `<dt>${esc(t('busy.where'))}</dt><dd><code>${esc(b.where)}</code></dd>` : ''}
      </dl>
      <div class="tip-foot">${esc(t('busy.one'))}</div>`;
  },
};
let tipFor = null;
let tipTimer = null;
const TIP_TARGET = '[data-tip], [data-tip-kind]';

function tipHtml(el) {
  const built = el.dataset.tipKind ? TIPS[el.dataset.tipKind]?.(el) : null;
  if (built) return built;
  if (el.dataset.tip && el.dataset.tip.trim() === el.textContent.trim() && el.scrollWidth <= el.clientWidth) return null;
  return el.dataset.tip ? `<div class="tip-text">${esc(el.dataset.tip)}</div>` : null;
}

function showTip(el) {
  const html = tipHtml(el);
  if (!html || !el.isConnected || el.closest('[hidden]')) return hideTip();
  const tip = $('tip');
  // An open modal (the inspector) is drawn over everything else: a tooltip
  // for something inside it lives inside it too.
  const host = el.closest('dialog[open]') ?? document.body;
  if (tip.parentElement !== host) host.appendChild(tip);
  tip.innerHTML = html;
  tip.hidden = false;
  // Under the element, or over it when the window has no room below; the
  // arrow keeps pointing at the element when the box is pushed in.
  const r = el.getBoundingClientRect();
  const gap = 8;
  const above = r.bottom + gap + tip.offsetHeight > innerHeight - 8 && r.top - gap - tip.offsetHeight > 8;
  const left = Math.max(8, Math.min(r.left + r.width / 2 - tip.offsetWidth / 2, innerWidth - tip.offsetWidth - 8));
  tip.style.left = `${left}px`;
  tip.style.top = `${above ? r.top - gap - tip.offsetHeight : r.bottom + gap}px`;
  tip.style.setProperty('--arrow-x', `${r.left + r.width / 2 - left}px`);
  tip.dataset.side = above ? 'top' : 'bottom';
  if (tipFor && tipFor !== el) tipFor.removeAttribute('aria-describedby');
  tipFor = el;
  el.setAttribute('aria-describedby', 'tip');
}

function hideTip() {
  clearTimeout(tipTimer);
  tipTimer = null;
  tipFor?.removeAttribute('aria-describedby');
  tipFor = null;
  $('tip').hidden = true;
}

/** The words may change under an open tooltip (the stack freed, a run
 *  started): it is drawn again, or closed when it has nothing left. */
function refreshTip() {
  if (tipFor) showTip(tipFor);
}

document.addEventListener('pointerover', (e) => {
  const el = e.target.closest?.(TIP_TARGET) ?? null;
  if (el === tipFor) return;
  clearTimeout(tipTimer);
  if (!el) return hideTip();
  // From one tooltip to the next, sooner: the hand is already reading.
  tipTimer = setTimeout(() => showTip(el), tipFor ? TIP_NEXT_MS : TIP_DELAY_MS);
});
document.addEventListener('pointerout', (e) => {
  if (!e.relatedTarget) hideTip();
});
document.addEventListener('pointerdown', hideTip);
document.addEventListener('focusin', (e) => {
  const el = e.target.closest?.(TIP_TARGET);
  if (el && el.matches(':focus-visible')) showTip(el);
});
document.addEventListener('focusout', hideTip);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && tipFor) hideTip();
});
window.addEventListener('scroll', hideTip, { capture: true, passive: true });
window.addEventListener('resize', hideTip);

// The scrollbars (cockpit.css): a box shows its own while it scrolls, and a
// moment after, as macOS's do (the wheel or a key may move it with the
// pointer elsewhere); and, fainter, while the pointer is over it, so that a
// hand on a mouse finds it to drag. Classes, not :hover, which Chromium
// does not repaint a scrollbar for.
const scrolled = new WeakMap();
window.addEventListener(
  'scroll',
  (e) => {
    const box = e.target === document ? document.documentElement : e.target;
    if (!(box instanceof Element)) return;
    box.classList.add('scrolling');
    clearTimeout(scrolled.get(box));
    scrolled.set(box, setTimeout(() => box.classList.remove('scrolling'), 900));
  },
  { capture: true, passive: true },
);
let underPointer = [];
const scrolls = (el) => {
  if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) return false;
  const s = getComputedStyle(el);
  return /auto|scroll/.test(`${s.overflowX} ${s.overflowY}`);
};
const pointerOver = (boxes) => {
  for (const el of underPointer) if (!boxes.includes(el)) el.classList.remove('scroll-hover');
  for (const el of boxes) el.classList.add('scroll-hover');
  underPointer = boxes;
};
document.addEventListener(
  'pointerover',
  (e) => {
    const boxes = [];
    for (let el = e.target; el instanceof Element && el !== document.documentElement; el = el.parentElement) {
      if (scrolls(el)) boxes.push(el);
    }
    pointerOver(boxes);
  },
  { passive: true },
);
document.documentElement.addEventListener('pointerleave', () => pointerOver([]));

/** Every `title` of the page becomes one of these tooltips, the moment it
 *  appears: written in the HTML, set by code, filled in from a language
 *  (`data-i18n-title`) or in a card drawn later. The browser's own would
 *  come a second late, bare, and on top of ours. */
function adoptTitle(el) {
  const text = el.getAttribute('title');
  el.removeAttribute('title');
  if (text) el.dataset.tip = text;
  else delete el.dataset.tip;
  if (el === tipFor) refreshTip();
}
function adoptTitles(root) {
  if (root.hasAttribute?.('title')) adoptTitle(root);
  for (const el of root.querySelectorAll?.('[title]') ?? []) adoptTitle(el);
}
new MutationObserver((records) => {
  for (const r of records) {
    if (r.type === 'attributes') {
      if (r.target.hasAttribute('title')) adoptTitle(r.target);
    } else for (const n of r.addedNodes) if (n.nodeType === 1) adoptTitles(n);
  }
}).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });
adoptTitles(document.body);

const STATUS_CHIP = {
  running: 'accent live',
  passed: 'ok',
  failed: 'err',
  stopped: 'warn',
  interrupted: 'warn',
};

function renderStatus() {
  const st = S.state;
  const r = S.run;
  renderLogWhat();
  $('runReport').hidden = !r;
  const txt = r ? t(`run.${r.status}`) : t('run.none');

  // THE STATUS, SAID ONCE (a «Red» chip beside a picker that ends in «red»
  // was twice): the picker's face ends in the status word, in its colour,
  // with the live dot while it runs.
  const runs = runsOf(S.suite);
  const chosen = runs.find((x) => x.id === r?.id) ?? runs[0];
  const status = runStatus(chosen);
  $('runFace').innerHTML = chosen
    ? `${esc(runHead(chosen))} · <span class="st" data-st="${esc(status)}">${status === 'running' ? '<span class="dot"></span>' : ''}${esc(t(`run.${status}`).toLowerCase())}</span>`
    : esc(t('run.none_option'));
  $('runBtn').disabled = runs.length === 0;
  if (S.runPick.open) renderRunPop();

  // A run of ANOTHER suite is going: say so, and offer the way to it.
  const other = st?.task?.suite && st.task.suite !== S.suite ? suiteOf(st.task.suite) : null;
  const pill = $('elsewhere');
  pill.hidden = !other;
  if (other) withIcon(pill, 'radio', `${t('elsewhere', { suite: other.title })} · ${t('elsewhere.go')}`);
  renderFollow();

  const now = $('nowText');
  now.classList.remove('err');
  if (st?.task && isRunning()) {
    const c = r.current;
    now.textContent = c?.step ? `${c.test} › ${c.step}` : c?.test ? c.test : kindLabel(st.task);
    if (c?.error) now.classList.add('err');
  } else if (r) {
    const failed = Object.entries(r.tests ?? {}).find(([, x]) => x.status === 'failed' || x.status === 'timedOut');
    now.textContent = failed
      ? t('now.failed', { test: failed[0] })
      : tn('now.done', r.frameCount ?? S.frames.length, { label: kindLabel(r), status: txt.toLowerCase() });
    if (failed) now.classList.add('err');
  } else if (suiteOf(S.suite)) now.textContent = t('now.never');
  else now.textContent = t('now.idle');

  const ph = r?.phase;
  // How many tests of how many: the file they are in says nothing to whoever
  // watches (the line above names the test).
  const parts = r ? partsHtml(r) : null;
  if (parts) $('phaseText').innerHTML = parts;
  else $('phaseText').textContent = ph ? t('progress.phase', { done: ph.done, total: ph.total }) : t('progress.label');
  renderProgress();
  // In the colours of a run's state, and green while it goes well: red from
  // the first test that fails, amber for a run stopped or lost before its end.
  const broke = Object.values(r?.tests ?? {}).some((x) => x.status === 'failed' || x.status === 'timedOut');
  $('progressBar').dataset.st = broke || r?.status === 'failed' ? 'failed' : ['stopped', 'interrupted'].includes(r?.status) ? r.status : 'passed';
  tickElapsed();
  renderRaces();
  renderGroupStrip();
  renderPlays();
  renderChanges();
  renderReport();
}

// ---------------------------------------------------------------- the run picker
//
// The suite picker's button and panel, for the runs of the suite shown:
// richer than a native select could be. A row per run: its status in
// colour, when and whose, how long it took, how far its tests got and
// where it broke. Keys as in a listbox: arrows, Home/End, Enter, Escape.

const runHead = (x) => `${runWhen(x)} · ${kindLabel(x)}`;
// The run on screen has the freshest status; the list's copy may lag.
const runStatus = (x) => (x && S.run && x.id === S.run.id ? S.run.status : x?.status);

function runDuration(x) {
  if (!x.endedAt) return null;
  const secs = Math.max(0, Math.round((new Date(x.endedAt) - new Date(x.startedAt)) / 1000));
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

/** How far its tests got («9 de 11 proves passen») and where it broke, as
 *  HTML. The index brings a `tally` (server.mjs, tallyOf); the run going
 *  now brings its tests whole, and is counted here the same way. */
function runTests(x) {
  const all = Object.entries(x.tests ?? {});
  const broke = all.find(([, v]) => v.status === 'failed' || v.status === 'timedOut');
  const tally = x.tally ?? {
    total: x.phase?.total || x.testOrder?.length || all.length,
    done: x.phase?.done ?? null,
    passed: all.filter(([, v]) => v.status === 'passed').length,
    failedAt: broke?.[0] ?? null,
    count: all.length,
  };
  const n = tally.total;
  if (!n) return '';
  if (runStatus(x) === 'running') return esc(t('runs.done', { done: tally.done ?? 0, n }));
  const where = tally.failedAt ? ` · <span class="bad">${esc(t('runs.failed_at', { test: tally.failedAt.split(' · ')[0] }))}</span>` : '';
  // Of every test it ran: a setup's too, in a full run («5 of 3» was its last command's count).
  return esc(tn('runs.pass', Math.max(n, tally.count ?? 0), { ok: tally.passed })) + where;
}

/**
 * A run as an option of a list of runs: the run picker's, and the one of the
 * run to compare with, where a run's own changes (from yet another run) are
 * left out: they would read as this comparison's.
 */
function runOption(x, { active, selected, prefix, ownChanges = true, deletable = false }) {
  const st = runStatus(x);
  const pins = x.id === S.run?.id ? S.notes.filter(pending).length : (x.notes ?? 0);
  const moved = ownChanges && x.changes ? x.changes.changed + x.changes.new + x.changes.gone : 0;
  const toLook = reviewOfRun(x).verify;
  const meta = [
    runDuration(x),
    runTests(x),
    esc(noteCount(pins)),
    toLook ? `<span class="rv">${esc(tn('review.verify', toLook))}</span>` : '',
    moved ? `<span class="chg">${esc(tn('changes.n_short', moved))}</span>` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return `<div class="run-item${active ? ' active' : ''}" role="option" id="${prefix}-${esc(x.id)}" data-run="${esc(x.id)}" data-st="${esc(st)}" aria-selected="${selected}">
      <span class="rdot"></span>
      <span class="k"><b>${esc(runWhen(x))}</b> · ${esc(kindLabel(x))}</span>
      <span class="chip ${STATUS_CHIP[st] ?? ''}">${st === 'running' ? '<span class="dot"></span>' : ''}${esc(t(`run.${st}`))}</span>
      ${meta ? `<span class="m">${meta}</span>` : ''}
      ${deletable && st !== 'running' ? `<button type="button" class="rdel" data-del="${esc(x.id)}" aria-label="${esc(t('run.delete'))}" data-tip="${esc(t('run.delete'))}">${icon('trash', 'sm')}</button>` : ''}
    </div>`;
}

function renderRunPop({ scroll = false } = {}) {
  const runs = runsOf(S.suite);
  S.runPick.active = Math.max(0, Math.min(runs.length - 1, S.runPick.active));
  $('runPop').innerHTML = runs.map((x, i) => runOption(x, { active: i === S.runPick.active, selected: x.id === S.run?.id, prefix: 'run-opt', deletable: true })).join('');
  const active = runs[S.runPick.active];
  $('runPop').setAttribute('aria-activedescendant', active ? `run-opt-${active.id}` : '');
  if (scroll) $('runPop').querySelector('.run-item.active')?.scrollIntoView({ block: 'nearest' });
}

function openRunPick() {
  const runs = runsOf(S.suite);
  if (!runs.length) return;
  S.runPick.open = true;
  S.runPick.active = Math.max(0, runs.findIndex((x) => x.id === S.run?.id));
  $('runPop').hidden = false;
  $('runBtn').setAttribute('aria-expanded', 'true');
  keepInView($('runPop'));
  renderRunPop({ scroll: true });
  $('runPop').focus();
}

function closeRunPick(refocus = false) {
  if (!S.runPick.open) return;
  S.runPick.open = false;
  $('runPop').hidden = true;
  $('runBtn').setAttribute('aria-expanded', 'false');
  if (refocus) $('runBtn').focus();
}

async function pickRun(id) {
  closeRunPick(true);
  if (!id || id === S.run?.id) return;
  S.viewRunId = id === runsOf(S.suite)[0]?.id ? null : id;
  if (S.ins) closeInspector();
  await viewRun(id);
}

$('runChev').innerHTML = icon('down', 'sm');
$('runBtn').onclick = () => (S.runPick.open ? closeRunPick() : openRunPick());
$('runBtn').onkeydown = (e) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  openRunPick();
};
$('runPop').onkeydown = (e) => {
  const runs = runsOf(S.suite);
  if (e.key === 'ArrowDown') S.runPick.active = Math.min(runs.length - 1, S.runPick.active + 1);
  else if (e.key === 'ArrowUp') S.runPick.active = Math.max(0, S.runPick.active - 1);
  else if (e.key === 'Home') S.runPick.active = 0;
  else if (e.key === 'End') S.runPick.active = runs.length - 1;
  else if (e.key === 'Delete') {
    e.preventDefault();
    return void deleteRun(runs[S.runPick.active]?.id);
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    return void pickRun(runs[S.runPick.active]?.id);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    return closeRunPick(true);
  } else if (e.key === 'Tab') return closeRunPick();
  else return;
  e.preventDefault();
  renderRunPop({ scroll: true });
};
$('runPop').addEventListener('click', (e) => {
  const del = e.target.closest('[data-del]');
  if (del) return void deleteRun(del.dataset.del);
  const item = e.target.closest('[data-run]');
  if (item) void pickRun(item.dataset.run);
});

// A RUN DELETED BY HAND (server.mjs): a record of a moment nobody needs any
// more, its photos, traces and notes with it; never the one going now. The
// page on it goes to the suite's newest (the «deleted» event).
async function deleteRun(id) {
  const x = runsOf(S.suite).find((y) => y.id === id);
  if (!x || runStatus(x) === 'running') return;
  closeRunPick();
  if (!(await ask(t('run.delete_q', { run: runName(id) }), t('run.delete_yes')))) return $('runBtn').focus();
  await api(`/api/runs/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch((e) => banner(e.message, 'err'));
}

function tickElapsed() {
  tickClock();
  renderProgress();
  const r = S.run;
  if (!r) return ($('runWhen').textContent = '');
  const end = r.endedAt ? new Date(r.endedAt) : new Date();
  const secs = Math.max(0, Math.round((end - new Date(r.startedAt)) / 1000));
  $('runWhen').textContent = `${hhmmss(r.startedAt)} · ${clockOf(secs)}`;
}

/**
 * The clock of the test going, beside its name: a long one (a setup that
 * imports a whole rulebook) shows it is going, and, when earlier runs of
 * the suite know it, how long it usually takes (server.mjs, usualOf).
 * Amber once it takes much longer than that.
 */
function tickClock() {
  const el = $('nowClock');
  const c = S.run?.current;
  const on = Boolean(c?.since) && isRunning();
  el.hidden = !on;
  if (!on) return;
  const ms = Math.max(0, Date.now() - Date.parse(c.since));
  const usual = Number.isFinite(c.usual) && c.usual > 0 ? c.usual : null;
  const clock = clockOf(Math.round(ms / 1000));
  el.textContent = usual ? `${clock} · ${t('clock.usual', { time: aboutDur(usual) })}` : clock;
  el.classList.toggle('over', Boolean(usual) && ms > usual * 1.5 && ms - usual > 30_000);
  el.dataset.tip = t(usual ? 'clock.tip_usual' : 'clock.tip');
}

/** The bar of the part going: by time while it runs and earlier runs know
 *  how long its tests take (server.mjs, usualOf), else by count. */
function renderProgress() {
  const r = S.run;
  const ph = r?.phase;
  const byTime = r?.status === 'running' ? timeDone(r) : null;
  const pct = Math.round(100 * (byTime ?? (ph?.total ? ph.done / ph.total : r && r.status !== 'running' ? 1 : 0)));
  $('progressText').textContent = `${pct}%`;
  $('progressBar').style.width = `${pct}%`;
}

/**
 * How far the part going is by time, 0 to 1: its tests done, and the one
 * going up to its usual time, each weighed by how long it usually takes.
 * Tests no earlier run knows weigh the median of those known. Null when
 * fewer than half are known: the count says it better then.
 */
function timeDone(r) {
  const ph = r.phase;
  const usual = ph?.usual ?? {};
  const titles = Object.keys(usual);
  const known = titles.map((x) => usual[x]).filter((ms) => ms > 0).sort((a, b) => a - b);
  if (!ph?.total || titles.length !== ph.total || known.length * 2 < titles.length) return null;
  const middle = known[Math.floor(known.length / 2)];
  const weight = (x) => (usual[x] > 0 ? usual[x] : middle);
  const all = titles.reduce((n, x) => n + weight(x), 0);
  let done = 0;
  for (const x of titles) {
    const st = r.tests?.[x]?.status;
    if (st && st !== 'running') done += weight(x);
  }
  const c = r.current;
  if (c?.since && c.test in usual && r.tests?.[c.test]?.status === 'running') done += Math.min(Date.now() - Date.parse(c.since), 0.95 * weight(c.test));
  return all > 0 ? Math.min(1, done / all) : null;
}

/** The part a run is in (server.mjs, runPart). Not said yet: its first, while
 *  it starts. A setup run from before parts were said is its setup. */
function partOf(r) {
  if (!r) return null;
  if (r.part) return r.part;
  if (r.parts?.length) return r.status === 'running' ? r.parts[0] : null;
  return r.kind === 'setup' ? 'setup' : null;
}

/**
 * The parts of a run from fresh data, the one going in bold with its count:
 * «Reset → Setup 11 of 12 → Replay». Null for a run that is only a replay,
 * which says its count alone, as it always did.
 */
function partsHtml(r) {
  const now = partOf(r);
  const parts = r.parts?.length ? r.parts : now ? [now] : [];
  if (!(parts.length > 1 || now === 'reset' || now === 'setup')) return null;
  const at = parts.indexOf(now);
  const ph = r.phase;
  return `<span class="parts">${parts
    .map((p, i) => {
      const cls = i < at || (r.status === 'passed' && i === at) ? 'done' : i === at ? 'now' : 'next';
      const count = i === at && ph?.total ? ` ${t('progress.phase', { done: ph.done, total: ph.total })}` : '';
      return `<span class="part ${cls}">${cls === 'done' ? icon('check', 'sm') : ''}${esc(t(`part.${p}`) + count)}</span>`;
    })
    .join('<span class="to" aria-hidden="true">→</span>')}</span>`;
}

/**
 * Why the cards have no photo yet: the run prepares the data (a reset, the
 * suite's setup: calls to the API, nobody on screen), and the photos come
 * with the recording. Or it ended before it: a setup alone, or a run that
 * stopped in its setup. Null at the recording, when an empty card is a
 * person who has not acted yet.
 */
function noPhotosWhy(r, running) {
  const part = partOf(r);
  if (part !== 'reset' && part !== 'setup') return null;
  if (running) return { shot: t(`card.preparing_${part}`), cap: t('card.photos_later') };
  return r.parts?.includes('replay') ? { shot: t('card.stopped_before'), cap: t('card.nothing') } : { shot: t('card.setup_only'), cap: t('card.photos_later') };
}

// ---------------------------------------------------------------- the table

/** The suite's people, in the cast's order, and anybody else a photo shows. */
function people() {
  const st = S.state;
  if (!st) return [];
  const wanted = new Set([...(suiteOf(S.suite)?.cast ?? []), ...S.frames.map((f) => f.actor)]);
  if (wanted.size === 0) st.sessions.forEach((p) => wanted.add(p));
  return st.cast.filter((p) => wanted.has(p.id));
}

/** The frame a person shows at the table's moment (or their newest): a
 *  step's photo, the screen it left, not one of its actions'. */
function frameAtTable(actor) {
  const limit = S.table.live || !S.moments.length ? Infinity : S.moments[S.table.idx].lastSeq;
  let best = null;
  for (const f of S.frames) if (f.actor === actor && f.seq <= limit && !isSide(f)) best = f;
  return best;
}

function renderTableHead() {
  const n = S.moments.length;
  const range = $('tRange');
  range.max = String(Math.max(0, n - 1));
  if (S.table.live) S.table.idx = Math.max(0, n - 1);
  range.value = String(S.table.idx);
  range.disabled = n === 0;
  // How much of the timeline lies behind its knob (cockpit.css).
  range.style.setProperty('--pct', `${n > 1 ? (100 * S.table.idx) / (n - 1) : 0}%`);
  const m = S.moments[S.table.idx];
  $('tLabel').textContent = n ? `${m.test} › ${m.step}` : S.run ? (noPhotosWhy(S.run, isRunning())?.shot ?? t('table.empty')) : '';
  $('tLabel').title = $('tLabel').textContent;
  // Only while a run goes: after it, the ⏭ button beside the timeline
  // already goes to the end (one door per thing).
  const live = $('tLive');
  live.hidden = S.table.live || n === 0 || !isRunning();
  withIcon(live, 'radio', t('table.live'));
  for (const id of ['tFirst', 'tPrev']) $(id).disabled = n === 0 || S.table.idx <= 0;
  for (const id of ['tNext', 'tLast']) $(id).disabled = n === 0 || S.table.idx >= n - 1;
  const never = $('tableNever');
  never.hidden = Boolean(S.run) || !suiteOf(S.suite);
  if (!never.hidden) never.textContent = t('table.never', { suite: suiteOf(S.suite).title });
}

function tableGo(idx) {
  const n = S.moments.length;
  if (!n) return;
  S.table.idx = Math.max(0, Math.min(n - 1, idx));
  // The last moment is the live one: new photos keep it at the end.
  S.table.live = S.table.idx === n - 1;
  renderTableHead();
  renderCast();
}

function cardHtml(p, moment, running) {
  const f = frameAtTable(p.id);
  // Acting now: the step that has begun names them (a page opened in the
  // middle of a step knows it from the run's own `current`).
  const acting = running && S.table.live && (S.acting.has(p.id) || (S.run?.current?.actors ?? []).includes(p.id));
  // While they act, the card shows their screen as it moves, over their last
  // photo: a long step has nothing else to show until it ends, when its
  // photo comes and the picture stops. Only the people acting, and only
  // while this page is on screen: every live picture is a screencast the
  // run pays for (lib/cockpit.mjs).
  const liveShot = acting && !document.hidden;
  const failed = f?.status === 'failed';
  const cls = ['card', acting ? 'acting' : '', failed ? 'failed' : '', moment ? (moment.actors.has(p.id) ? 'here' : 'dim') : ''].join(' ');
  const [chipCls, chipTxt] = acting
    ? ['accent live', t('card.acting')]
    : failed
      ? ['err', t('card.error')]
      : f
        ? ['ok', t('card.done')]
        : ['', t('card.waiting')];
  const watching = running && S.state.watched?.includes(p.id);
  const name = cap(p.id);
  const why = f ? null : noPhotosWhy(S.run, running);
  return `<article class="${cls}" data-actor="${esc(p.id)}">
    <div class="card-head">
      <div class="who"><b>${esc(p.name ?? p.id)}</b>${whoLines(p, f)}</div>
      <span class="chip ${chipCls}">${chipCls.includes('live') ? '<span class="dot"></span>' : ''}${esc(chipTxt)}</span>
    </div>
    <button class="shot" data-open="${esc(p.id)}" aria-label="${esc(t('card.inspect_aria', { name }))}">
      ${f ? `<img src="${esc(frameUrl(f))}" alt="" loading="lazy"${f.viewport ? ` class="vp" style="${viewportStyle(f)}"` : ''}>` : `<span class="empty">${esc(why?.shot ?? t('card.no_photos'))}</span>`}
      ${liveShot ? `<img class="live-shot" src="/api/live/${encodeURIComponent(p.id)}" alt="">` : ''}
      ${watching && !acting ? `<span class="chip accent live" style="position:absolute;top:8px;left:8px"><span class="dot"></span>${esc(t('card.live'))}</span>` : ''}
      <span class="nts">${pinBadge(S.notes.filter((n) => n.actor === p.id && pending(n)).length)}${oldBadge([...S.carried, ...S.carriedMissing].filter((c) => c.note.actor === p.id && pending(c.note)).length)}</span>
    </button>
    <div class="card-cap" title="${esc(f ? `${f.test} › ${f.step}` : '')}">${f ? `<span class="faint mono">${esc(frameLabel(f))}</span> ${esc(stepText(f))}` : `<span class="faint">${esc(why?.cap ?? t('card.nothing'))}</span>`}</div>
    <div class="card-meta"><span>${esc(f ? pathOf(f.url) : '')}</span><span>${esc(f ? hhmmss(f.time) : '')}</span></div>
    <div class="card-actions">
      <button class="btn" data-open="${esc(p.id)}">${icon('eye', 'sm')}<span>${esc(t('card.inspect'))}</span></button>
      <button class="btn" data-play="${esc(p.id)}" ${playBlocked(p.id) ? `disabled title="${esc(playBlocked(p.id))}"` : ''}>${icon('external', 'sm')}<span>${esc(t('card.play_as', { name }))}</span></button>
    </div>
  </article>`;
}

const drawn = new Map(); // actor -> the html last drawn

/** A card's live picture ends with it: an image taken out of the page does
 *  not always close its stream, and an open stream keeps the person
 *  «watched» and their screencast going. */
function stopLiveShots(el) {
  for (const img of el.querySelectorAll('img.live-shot')) img.src = 'data:,';
}
// A page put away stops its cards' live pictures; back on screen, they
// start again.
document.addEventListener('visibilitychange', () => renderCast());

function renderCast() {
  const box = $('cast');
  const list = people();
  if (!list.length) {
    drawn.clear();
    box.innerHTML = `<p class="muted" style="margin:4px 2px">${esc(t('cast.empty'))}</p>`;
    box.style.gridTemplateColumns = '';
    return;
  }
  box.querySelector('p.muted')?.remove();
  const moment = !S.table.live ? S.moments[S.table.idx] : null;
  const running = isRunning();
  const keep = new Set(list.map((p) => p.id));
  for (const el of [...box.children]) {
    if (!keep.has(el.dataset.actor)) {
      drawn.delete(el.dataset.actor);
      stopLiveShots(el);
      el.remove();
    }
  }
  list.forEach((p, i) => {
    const html = cardHtml(p, moment, running);
    let el = box.querySelector(`[data-actor="${CSS.escape(p.id)}"]`);
    if (!el || drawn.get(p.id) !== html) {
      const tpl = document.createElement('template');
      tpl.innerHTML = html.trim();
      const fresh = tpl.content.firstElementChild;
      if (el) {
        stopLiveShots(el);
        el.replaceWith(fresh);
      }
      el = fresh;
      drawn.set(p.id, html);
    }
    if (box.children[i] !== el) box.insertBefore(el, box.children[i] ?? null);
  });
  fitCast();
}

/**
 * THE CARDS FIT THE WINDOW: as wide as the table lets them, but never so
 * tall that the log below them leaves the window. A folded log keeps its
 * bar in it; an open one its bar and its smallest box (fitLog then takes
 * the box down to the window's edge). A card's photo is 16:9, so its
 * height follows its width, and the columns are the count that gives the
 * widest cards. When cards of CARD_MIN do not fit that way, an open log
 * keeps only its bar in the window; when they still do not, the cards are
 * their smallest, as many to a row as fit, and the page scrolls. On a
 * narrow screen, one card to a row, as wide as the table.
 */
const CARD_MIN = 260;
const CARD_MAX = 840;
const LOG_MIN = 220;
function fitCast() {
  const box = $('cast');
  const cards = [...box.children].filter((el) => el.classList.contains('card'));
  if (!cards.length) return;
  const gap = parseFloat(getComputedStyle(box).columnGap) || 12;
  const W = box.clientWidth;
  const n = cards.length;
  // A card but its photo (its head, caption, place and buttons), and its
  // photo's width but the card's.
  const shot = (c) => c.querySelector('.shot');
  const chrome = Math.max(...cards.map((c) => c.offsetHeight - (shot(c)?.offsetHeight ?? 0)));
  const inset = cards[0].offsetWidth - (shot(cards[0])?.offsetWidth ?? 0);
  const logBox = $('logBox');
  const open = !logBox.hidden;
  const at = box.getBoundingClientRect();
  // Between the cards and the log: the table's padding, the log's margin.
  const toLog = $('log').getBoundingClientRect().top - at.bottom;
  const boxMargin = parseFloat(getComputedStyle(logBox).marginBottom) || 0;
  // The log's bar, the same folded or open: its head and its borders.
  const bar = $('log').querySelector('.log-head').offsetHeight + $('log').offsetHeight - $('log').clientHeight;
  // The room left for the cards, with this much of the log under them in
  // the window, and the body's padding under it.
  const room = (logShown) => Math.floor(document.documentElement.clientHeight - (at.top + window.scrollY) - toLog - logShown - (parseFloat(getComputedStyle(document.body).paddingBottom) || 0));
  const widest = (H) => {
    let best = { c: 1, w: 0 };
    for (let c = 1; c <= n; c++) {
      const byWidth = (W - (c - 1) * gap) / c;
      if (c > 1 && byWidth < CARD_MIN) break;
      const rows = Math.ceil(n / c);
      const byHeight = ((H - (rows - 1) * gap) / rows - chrome) * (16 / 9) + inset;
      const w = Math.min(byWidth, byHeight, CARD_MAX);
      // Equally wide: fewer rows.
      if (w >= best.w) best = { c, w };
    }
    return best;
  };
  // A narrow screen, where two cards never fit side by side: one column as
  // wide as the table, whatever the window's height (the page scrolls).
  const narrow = W < 2 * CARD_MIN + gap;
  let fit = narrow ? { c: 1, w: Math.min(W, CARD_MAX) } : widest(room(open ? bar + LOG_MIN + boxMargin : bar));
  if (!narrow && fit.w < CARD_MIN && open) fit = widest(room(bar));
  if (!narrow && fit.w < CARD_MIN) {
    const c = Math.max(1, Math.min(n, Math.floor((W + gap) / (CARD_MIN + gap))));
    fit = { c, w: CARD_MIN };
  }
  const cols = `repeat(${fit.c}, ${Math.floor(fit.w)}px)`;
  if (box.style.gridTemplateColumns !== cols) box.style.gridTemplateColumns = cols;
}

$('cast').addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open) return openInspector(open.dataset.open);
  const play = e.target.closest('[data-play]');
  if (play) return playAs(play.dataset.play);
});

/** Why a person's window cannot open now, in words, or null: no saved
 *  session, or the run going now has it (server.mjs, sessionInUse). */
function playBlocked(actor) {
  if (!S.state.sessions.includes(actor)) return t('card.no_session');
  const task = S.state.task;
  if (!task) return null;
  if (!task.suite) return task.kind === 'reset' || task.kind === 'sessions' ? t('err.sessions_renewing') : null;
  return suiteOf(task.suite)?.cast.includes(actor) ? t('err.person_in_run', { name: cap(actor) }) : null;
}

async function playAs(actor) {
  const name = cap(actor);
  if (S.state?.task && !confirm(t('play.confirm', { name }))) return;
  banner(t('play.opening', { name }), 'warn');
  const res = await act('play-as', { actor });
  if (res.ok && !res.warning) banner(t('play.opened', { name }), 'warn');
  else if (!res.ok) banner(t('play.failed', { name, error: res.error }), 'err');
}

// ---------------------------------------------------------------- the inspector

const dlg = $('inspector');

function insFrames() {
  return S.ins ? S.frames.filter((f) => f.actor === S.ins.actor) : [];
}

function openInspector(actor) {
  const list = S.frames.filter((f) => f.actor === actor);
  S.ins = { actor, idx: Math.max(0, list.length - 1), live: isRunning(), fresh: 0, timer: null, zoom: false, placing: false, postitAt: null, held: {} };
  // The notes of earlier runs, as they are now: a run that was going when
  // it was opened had no photos for them yet.
  void loadCarried();
  const p = S.state.cast.find((c) => c.id === actor);
  $('insName').textContent = cap(actor);
  renderInsPlay();
  withIcon($('insPlayAs'), 'external', t('card.play_as', { name: cap(actor) }));
  dlg.showModal();
  renderInspector(true);
}

function closeInspector() {
  if (!S.ins) return;
  stopPlay();
  closePostit();
  stopPlacing();
  $('insLive').removeAttribute('src');
  $('insLive').hidden = true;
  S.ins = null;
  if (dlg.open) dlg.close();
}

// Esc puts away what is open over the photo first: the tack about to be
// placed, then the post-it; only then the inspector. Taken on its keydown:
// Chromium stops letting a page keep a dialog open through its `cancel`
// after a few in a row with no click between, and the third Esc closed the
// whole inspector instead of a post-it. `cancel` stays for a close that
// comes some other way.
dlg.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  if (S.ins?.placing) {
    e.preventDefault();
    stopPlacing();
  } else if (S.note) {
    e.preventDefault();
    closePostit();
  }
});
dlg.addEventListener('cancel', (e) => {
  if (S.ins?.placing) {
    e.preventDefault();
    stopPlacing();
  } else if (S.note) {
    e.preventDefault();
    closePostit();
  }
});

dlg.addEventListener('close', () => {
  const actor = S.ins?.actor;
  closeInspector();
  if (actor) document.querySelector(`[data-open="${CSS.escape(actor)}"]`)?.focus();
});

function setLive(on) {
  const ins = S.ins;
  ins.live = on && isRunning();
  ins.fresh = 0;
  const live = $('insLive');
  if (ins.live) {
    stopPlay();
    if (!live.getAttribute('src')) {
      live.hidden = true;
      live.onload = () => {
        if (S.ins?.live) {
          live.hidden = false;
          $('insSheet').hidden = true;
        }
      };
      live.src = `/api/live/${encodeURIComponent(ins.actor)}`;
    }
    ins.idx = Math.max(0, insFrames().length - 1);
  } else {
    live.removeAttribute('src');
    live.hidden = true;
  }
}

// The strip or the list of steps, scrolled by hand while the inspector is
// open: the person is looking through the other photos. It stays where they
// left it while the inspector draws itself again (a photo arriving, a run's
// news), instead of gliding back to the photo on screen. It follows the
// photo again once they pick one (insGo, ▶, live), or open the inspector
// again.
function letGo() {
  if (S.ins) S.ins.held = {};
}
for (const [id, box] of [
  ['insStrip', 'strip'],
  ['insSteps', 'steps'],
]) {
  const hold = () => {
    if (S.ins) S.ins.held[box] = true;
  };
  $(id).addEventListener('wheel', hold, { passive: true });
  $(id).addEventListener('touchmove', hold, { passive: true });
  // Its scrollbar, taken by the hand: a press on the box, not on a photo in it.
  $(id).addEventListener('pointerdown', (e) => {
    if (e.target === e.currentTarget) hold();
  });
}

// A frame picked by hand (the strip, the list, the arrows) is where the
// person wants to stay: the playing stops there.
function insGo(idx) {
  const n = insFrames().length;
  if (!n || !S.ins) return;
  letGo();
  stopPlay();
  if (S.ins.live) setLive(false);
  S.ins.idx = Math.max(0, Math.min(n - 1, idx));
  if (S.ins.idx === n - 1) S.ins.fresh = 0;
  renderInspector();
}

/** The inspector's «Play as», as the person's card has it: off while the run going now has their session. */
function renderInsPlay() {
  if (!S.ins) return;
  const why = playBlocked(S.ins.actor);
  $('insPlayAs').disabled = Boolean(why);
  if ((why ?? '') !== ($('insPlayAs').dataset.tip ?? '')) $('insPlayAs').title = why ?? '';
}

/**
 * The person's steps for the inspector's list, test by test in the run's
 * order. A step with a photo of theirs is listed as before. Besides those,
 * the steps the run began (server.mjs, stepLog) that are theirs, the one
 * going, or one they held a live picture in: a long step has no photo
 * until its end, and some never get one. A live picture goes under its
 * step. While the run goes, the tests still to come close the list.
 * A run from before the steps were kept lists its photos alone.
 * @returns {{ test: string, pending?: boolean, rows: { photo?: any, step?: any, lives: any[] }[] }[]}
 */
function insOutline(list) {
  const actor = S.ins.actor;
  const going = isRunning();
  const steps = S.steps ?? [];
  // Each test where it first came (its first photo or step), and the tests
  // still to come after them, in the run's order.
  const planned = S.run?.testOrder ?? [];
  const first = new Map();
  const seen = (test, at) => {
    const ms = Date.parse(at);
    if (test && Number.isFinite(ms) && !(first.get(test) <= ms)) first.set(test, ms);
  };
  for (const x of list) seen(x.test, x.began ?? x.time);
  for (const x of steps) seen(x.test, x.at);
  const order = [...new Set([...planned, ...first.keys()])]
    .filter(Boolean)
    .sort((a, b) => (first.get(a) ?? Infinity) - (first.get(b) ?? Infinity) || planned.indexOf(a) - planned.indexOf(b));
  const out = [];
  for (const test of order) {
    const photos = list.filter((x) => x.test === test && !isSide(x));
    const lives = list.filter((x) => x.test === test && isLiveShot(x));
    const begun = steps.filter((x) => x.test === test);
    const usedPhoto = new Set();
    const usedLive = new Set();
    const livesOf = (step) => lives.filter((x) => x.step === step && !usedLive.has(x.seq) && usedLive.add(x.seq));
    const rows = [];
    for (const b of begun) {
      const photo = photos.find((x) => !usedPhoto.has(x.seq) && x.step === b.step);
      if (photo) {
        usedPhoto.add(photo.seq);
        rows.push({ photo, lives: livesOf(b.step) });
        continue;
      }
      const held = livesOf(b.step);
      const now = b.status === 'running' && S.run?.current?.test === test && S.run.current.step === b.step;
      if (b.actors.includes(actor) || now || held.length) rows.push({ step: b, lives: held });
    }
    // Photos the steps did not name (a run from before they were kept), in their order.
    for (const photo of photos) if (!usedPhoto.has(photo.seq)) rows.push({ photo, lives: livesOf(photo.step) });
    const rest = lives.filter((x) => !usedLive.has(x.seq));
    if (rest.length) rows.push({ lives: rest });
    const state = S.run?.tests?.[test]?.status;
    if (rows.length) out.push({ test, rows });
    else if (going && !state) out.push({ test, pending: true, rows: [] });
  }
  return out;
}

/** The run's steps as its reports come, as the server keeps them (stepLog). */
function keepStep(r) {
  const open = (x) => x.test === r.test && x.status === 'running';
  if (r.type === 'step:begin') S.steps.push({ test: r.test, step: r.step, actors: r.actors ?? [], at: r.time ?? new Date().toISOString(), ms: null, status: 'running' });
  else if (r.type === 'step:end') {
    const x = S.steps.findLast((y) => open(y) && y.step === r.step);
    if (x) Object.assign(x, { ms: Number.isFinite(r.duration) ? Math.round(r.duration) : null, status: r.error ? 'failed' : 'passed' });
  } else if (r.type === 'test:end') for (const x of S.steps) if (open(x)) x.status = r.status === 'passed' ? 'passed' : 'failed';
}

function renderInspector(first = false) {
  const ins = S.ins;
  if (!ins) return;
  if (first) setLive(ins.live);
  // The run ended while the inspector watched it live: it goes to the last
  // photo, and lets go of the live picture (its card said «Live» for as
  // long as it was held).
  else if (ins.live && !isRunning()) {
    setLive(false);
    ins.idx = Math.max(0, insFrames().length - 1);
  }
  renderInsPlay();
  const list = insFrames();
  const f = list[ins.idx];
  // A post-it belongs to its photo: another photo on screen closes it.
  if (S.note && (ins.live || (carriedOpen()?.seq ?? openNote()?.seq) !== f?.seq)) closePostit();
  if (ins.placing && (ins.live || !f)) stopPlacing();
  // On the live view the tack holds the picture first (holdLive).
  $('insTack').disabled = ins.live ? !isRunning() : !f || Boolean(langOf(f));
  $('insTack').title = t(ins.live ? 'ins.tack_live' : 'note.add_title');
  const pinsOf = (x) => notesOn(x.seq).filter(pending).length;
  const oldOf = (x) => carriedOn(x.seq).filter((c) => pending(c.note)).length;

  // Header chip
  const chip = $('insChip');
  if (ins.live) {
    chip.className = 'chip accent live';
    chip.innerHTML = `<span class="dot"></span>${esc(t('ins.live'))}`;
  } else if (f) {
    chip.className = `chip ${f.status === 'failed' ? 'err' : 'warn'}`;
    chip.textContent = t('ins.reviewing', { label: frameLabel(f) || f.step });
  } else {
    chip.className = 'chip';
    chip.textContent = t('ins.no_photos');
  }

  renderInsState();
  renderInsSub();

  // Steps, grouped by test; each test says when it is over, each step how
  // long it took (a slow one in amber). The step on screen unfolds in the
  // filmstrip's order, so the row lit moves down as time goes on: its
  // actions, each with the photo from just before it, then «When done»,
  // the step's own photo. Its name heads them and goes to the first.
  const shown = ins.live ? null : f;
  // A live picture opens the step it was held in, when that has a photo.
  const liveOf = (x) => list.find((y) => !isSide(y) && y.test === x.test && y.step === x.step)?.seq ?? null;
  const open = shown ? (isAction(shown) ? shown.of : isLiveShot(shown) ? liveOf(shown) : shown.seq) : null;
  // A step folded counts the notes on its actions' photos too.
  const actionPins = new Map();
  const actionOld = new Map();
  for (const a of list) {
    if (!isAction(a)) continue;
    actionPins.set(a.of, (actionPins.get(a.of) ?? 0) + pinsOf(a));
    actionOld.set(a.of, (actionOld.get(a.of) ?? 0) + oldOf(a));
  }
  // The notes of earlier runs that this run has no photo for: said first,
  // each opening where it was pinned (openOrigin).
  const lost = S.carriedMissing.filter((m) => m.note.actor === ins.actor && pending(m.note));
  let html = lost.length
    ? `<div class="old-lost"><p>${icon('history', 'sm')}${esc(t('note.lost', { n: lost.length }))}</p>${lost
        .map((m) => `<button class="lost" data-origin="${esc(m.note.id)}" data-tip="${esc(`${m.from.test} › ${m.from.step}`)}">${esc(noteExcerpt(m.note.text))}</button>`)
        .join('')}</div>`
    : '';
  // A live picture under its step: when it was held, and its notes.
  const liveRow = (a) =>
    `<button class="action live${a === shown ? ' sel' : ''}" data-i="${list.indexOf(a)}"><span class="n live">${icon('radio', 'sm')}</span><span class="sx">${esc(t('ins.live_shot', { time: hhmmss(a.time) }))}</span>${pinBadge(pinsOf(a))}${oldBadge(oldOf(a))}</button>`;
  const livePins = (lives) => lives.reduce((n, a) => n + pinsOf(a), 0);
  const liveOld = (lives) => lives.reduce((n, a) => n + oldOf(a), 0);
  // A step with a photo of this person, as before: folded, or unfolded into
  // its actions, the live pictures held in it, and «When done».
  const photoRow = (x, lives) => {
    const i = list.indexOf(x);
    const st = x.status === 'failed' ? 'failed' : x.status === 'context' ? 'context' : 'passed';
    const ic = st === 'failed' ? 'alert' : st === 'context' ? 'dot' : 'check';
    const first = list.findIndex((a) => a.of === x.seq);
    // Unfolded on screen: its actions, or a live picture held in it.
    const unfolded = x.seq === open && (first !== -1 || lives.length > 0);
    const sel = x === shown && !unfolded ? ' sel' : x.seq === open ? ' open' : '';
    const dur = Number.isFinite(x.ms) ? `<span class="dur${x.ms >= SLOW_STEP_MS ? ' slow' : ''}">${esc(fmtDur(x.ms))}</span>` : '';
    // What the step's own photo shows: on the step folded, on «When done» unfolded.
    const marks = `${handOffBadge(x.realtime)}${findBadges(x)}${settleBadge(x)}${reloadBadge(x)}${consoleBadge(x)}${changeOf(x) ? '<i class="cdot" aria-hidden="true"></i>' : ''}`;
    const pins = pinsOf(x) + (x.seq === open ? 0 : (actionPins.get(x.seq) ?? 0) + livePins(lives));
    const olds = oldOf(x) + (x.seq === open ? 0 : (actionOld.get(x.seq) ?? 0) + liveOld(lives));
    html += `<button class="step${sel}" data-i="${first === -1 ? i : first}"><span class="st ${st}">${icon(ic, 'sm')}</span><span class="sx">${esc(x.step)}</span>${unfolded ? '' : `${marks}${pinBadge(pins)}${oldBadge(olds)}`}${dur}</button>`;
    if (!unfolded) return;
    list.forEach((a, j) => {
      if (a.of !== x.seq) return;
      const m = a.marks?.[0];
      const what = (a.marks ?? []).map((k) => `${verbOf(k)} ${quote(k.label)}`).join(' · ');
      html += `<button class="action${a === shown ? ' sel' : ''}" data-i="${j}"><span class="n ${m?.kind === 'type' || m?.kind === 'key' ? 'type' : ''}">${esc(actionNo(a))}</span><span class="sx">${esc(what)}</span>${pinBadge(pinsOf(a))}${oldBadge(oldOf(a))}<span class="at">${esc(sinceStep(a, m))}</span></button>`;
    });
    html += lives.map(liveRow).join('');
    const end = Number.isFinite(x.ms) ? `+${fmtDur(x.ms)}` : '';
    html += `<button class="action end${x === shown ? ' sel' : ''}" data-i="${i}"><span class="n ${st}">${icon(ic, 'sm')}</span><span class="sx">${esc(t('ins.step_end'))}</span>${marks}${pinBadge(pinsOf(x))}${oldBadge(oldOf(x))}<span class="at">${esc(end)}</span></button>`;
  };
  // A step the run began with no photo of this person (yet): its words, how
  // it went, and the live pictures held in it. The one going goes live.
  const bareRow = (s, lives) => {
    const going = s.status === 'running' && isRunning();
    const st = s.status === 'failed' ? 'failed' : going ? 'live' : s.status === 'running' ? 'context' : 'passed';
    const ic = st === 'failed' ? 'alert' : st === 'passed' ? 'check' : 'dot';
    const dur = Number.isFinite(s.ms) ? `<span class="dur${s.ms >= SLOW_STEP_MS ? ' slow' : ''}">${esc(fmtDur(s.ms))}</span>` : '';
    const tip = t(going ? 'ins.step_going' : 'ins.step_no_photo');
    html += going
      ? `<button class="step bare now${ins.live ? ' sel' : ''}" data-live="1" data-tip="${esc(tip)}"><span class="st ${st}">${icon(ic, 'sm')}</span><span class="sx">${esc(s.step)}</span>${pinBadge(livePins(lives))}</button>`
      : `<div class="step bare" data-tip="${esc(tip)}"><span class="st ${st}">${icon(ic, 'sm')}</span><span class="sx">${esc(s.step)}</span>${pinBadge(livePins(lives))}${dur}</div>`;
    html += lives.map(liveRow).join('');
  };
  const outline = insOutline(list);
  for (const g of outline) {
    if (g.pending) {
      html += `<h4 class="pending"><span class="tn" title="${esc(g.test)}">${esc(g.test)}</span><span class="tstate">${esc(t('ins.pending'))}</span></h4>`;
      continue;
    }
    html += `<h4><span class="tn" title="${esc(g.test)}">${esc(g.test)}</span>${testState(g.test)}</h4>`;
    for (const row of g.rows) {
      if (row.photo) photoRow(row.photo, row.lives);
      else if (row.step) bareRow(row.step, row.lives);
      else html += row.lives.map(liveRow).join('');
    }
  }
  // A run that took no photo of this person: said, above its steps.
  const none = !isRunning() && !list.some((x) => !isSide(x)) && outline.some((g) => g.rows.length);
  if (none) html = `<p class="muted none-yet">${esc(t('ins.no_step_photos'))}</p>${html}`;
  $('insSteps').innerHTML = html || `<p class="muted" style="margin:12px">${esc(t('ins.no_photos_long'))}</p>`;
  if (!ins.held.steps) $('insSteps').querySelector('.action.sel, .step.sel')?.scrollIntoView({ block: 'nearest' });

  // Stage: the whole page, its seen part framed, the step's marks on it.
  const img = $('insImg');
  const sheet = $('insSheet');
  const empty = $('insEmpty');
  if (f) {
    // The step's own photo, or the same screen in the language chosen.
    const src = langOf(f) ? `/out/${langOf(f).file}` : frameUrl(f);
    if (img.getAttribute('src') !== src) {
      img.onload = () => placeOnSheet(f);
      img.src = src;
    } else placeOnSheet(f);
    sheet.hidden = ins.live && !$('insLive').hidden;
    empty.hidden = true;
  } else {
    sheet.hidden = true;
    img.removeAttribute('src');
    empty.hidden = false;
    empty.textContent = ins.live ? t('ins.live_waiting') : t('ins.no_photos');
  }
  sheet.classList.toggle('zoom', ins.zoom);

  const showErr = !ins.live && f?.error;
  $('insError').hidden = !showErr;
  if (showErr) $('insErrorText').textContent = f.error;

  if (ins.live) {
    const c = S.run?.current;
    $('insCap').textContent = c?.step ? t('ins.now', { test: c.test, step: c.step }) : t('ins.live');
    $('insWhere').textContent = f ? t('ins.last_photo', { label: frameLabel(f), time: hhmmss(f.time) }) : '';
  } else if (isLiveShot(f)) {
    // The live picture held for a note: when, during which step, where.
    $('insCap').textContent = f.step ? `${f.test} › ${f.step}` : f.test || t('ins.live');
    $('insWhere').textContent = [t('ins.live_shot', { time: hhmmss(f.time) }), pathOf(f.url)].filter(Boolean).join(' · ');
  } else if (isAction(f)) {
    $('insCap').textContent = `${f.test} › ${f.step}`;
    const into = sinceStep(f, f.marks?.[0]);
    $('insWhere').textContent = [t('ins.before', { n: actionNo(f) }), pathOf(f.url), hhmmss(f.time), into && t('ins.into_step', { d: into }), f.location]
      .filter(Boolean)
      .join(' · ');
  } else if (f) {
    $('insCap').textContent = `${f.test} › ${f.step}`;
    // The step's own time, and the cockpit's photos in it apart (worker.mjs).
    const took = Number.isFinite(f.ms)
      ? f.photosMs >= 50
        ? t('ins.took_photos', { d: fmtDur(f.ms), p: fmtDur(f.photosMs) })
        : t('ins.took', { d: fmtDur(f.ms) })
      : null;
    const into = f.began && S.run?.startedAt ? t('ins.into', { d: fmtDur(Date.parse(f.began) - Date.parse(S.run.startedAt)) }) : null;
    // The slowest call to the app's backend: a page load is the front's
    // dev server in the QA stack, not something production pays.
    const slowest = [...(f.requests ?? [])].filter((q) => q.kind !== 'page' && Number.isFinite(q.ms)).sort((a, b) => b.ms - a.ms)[0];
    const parts = slowest ? phasesSaid(slowest) : '';
    const reqs = f.requests?.length
      ? tn('ins.requests', f.requests.length, { req: slowest ? `${slowest.method} ${slowest.path.split('?')[0]} ${slowest.ms} ms${parts ? ` (${parts})` : ''}` : '' })
      : null;
    // Which language the photo is in, when not the suite's own; or why this
    // step has none of its other languages.
    const lang = langOf(f);
    const langNote = lang
      ? `${t('ins.lang_shown', { lang: langName(lang.lang) })}${lang.changed ? '' : ` (${t('ins.lang_same')})`}`
      : f.langsSkipped
        ? t('ins.lang_skipped', { why: f.langsSkipped })
        : null;
    // How long its photo waited for the page to settle, when it was noticeable.
    const settled = !unsettled(f) && f.settle?.ms >= SETTLED_SAID_MS ? t('ins.settled', { d: fmtDur(f.settle.ms) }) : null;
    $('insWhere').textContent = [langNote, pathOf(f.url), hhmmss(f.time), took, settled, into, reqs, f.location].filter(Boolean).join(' · ');
  } else {
    $('insCap').textContent = '';
    $('insWhere').textContent = '';
  }
  $('insMarksList').innerHTML = !ins.live && f ? marksList(f) : '';
  $('insFindsList').innerHTML = !ins.live && f ? findsList(f) : '';
  $('insHandOff').innerHTML = !ins.live && f && !isSide(f) ? handOffLine(f.realtime) : '';
  $('insSettle').innerHTML = !ins.live && f && !isSide(f) ? settleLine(f) : '';
  $('insReload').innerHTML = !ins.live && f && !isSide(f) ? reloadLine(f) : '';
  $('insTouch').innerHTML = !ins.live && f && !isSide(f) ? touchLine(f) : '';
  $('insConsole').innerHTML = !ins.live && f && !isSide(f) ? consoleLine(f) : '';
  $('insCopyInfo').hidden = ins.live || !f;
  $('insChangesLine').innerHTML = !ins.live && f ? changeLine(f) : '';
  // Its switch only in a run that found something.
  $('findsToggle').hidden = !list.some((x) => allFindings(x).some((y) => y.kind === 'a11y'));
  renderLangTabs(f);

  // Filmstrip: a step's actions, smaller, close before its own photo.
  let group = null;
  $('insStrip').innerHTML = list
    .map((x, i) => {
      const g = isAction(x) ? x.of : x.seq;
      const act = isSide(x);
      const cls = ['thumb', act ? 'mini' : '', g === group ? 'tight' : '', !ins.live && i === ins.idx ? 'sel' : '', !act && x.status === 'failed' ? 'failed' : ''].join(' ');
      group = g;
      const title = act ? `${x.test} › ${x.step} · ${t('ins.before', { n: actionNo(x) })}` : `${x.test} › ${x.step}`;
      const label = isLiveShot(x)
        ? `<i class="d live"></i>${esc(hhmmss(x.time))}`
        : act
          ? `<i class="d ${x.marks?.[0]?.kind === 'type' || x.marks?.[0]?.kind === 'key' ? 'type' : ''}"></i>${esc(actionNo(x))}`
          : esc(frameLabel(x) || '·');
      const kinds = new Set(allFindings(x).map((y) => y.kind));
      const found = `${kinds.has('a11y') ? '<i class="fdot"></i>' : ''}${kinds.has('lang') ? '<i class="fdot lang"></i>' : ''}`;
      const changed = changeOf(x) ? '<i class="cdot"></i>' : '';
      return `<button class="${cls}" data-i="${i}" title="${esc(title)}"><img src="${esc(frameUrl(x))}" alt="" loading="lazy"><span>${label}</span>${found}${changed}<span class="nts">${pinBadge(pinsOf(x))}${oldBadge(oldOf(x))}</span></button>`;
    })
    .join('');
  const selThumb = $('insStrip').querySelector('.thumb.sel') ?? $('insStrip').lastElementChild;
  if (!ins.held.strip) selThumb?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  // Transport
  const n = list.length;
  $('pCount').textContent = ins.live ? tn('ins.photos', n) : `${n ? ins.idx + 1 : 0} / ${n}`;
  $('pFirst').disabled = $('pPrev').disabled = !n || (!ins.live && ins.idx <= 0);
  $('pNext').disabled = $('pLast').disabled = !n || ins.live || ins.idx >= n - 1;
  withIcon($('pPlay'), ins.timer ? 'pause' : 'play');
  $('pPlay').setAttribute('aria-label', t(ins.timer ? 'ins.pause' : 'ins.play'));
  $('pPlay').disabled = n < 2;
  // Only while a run goes: after it, ⏭ goes to the last photo, and a
  // second button for the same thing was one too many.
  const pl = $('pLive');
  pl.hidden = ins.live || !isRunning();
  const fresh = ins.fresh ? tn('ins.fresh', ins.fresh) : '';
  withIcon(pl, 'radio', `${fresh}${t('table.live')}`);

  // Header actions
  const trace = f && S.run?.tests?.[f.test]?.trace;
  $('insTrace').disabled = !trace;
  $('insTrace').title = t(trace ? 'ins.trace' : 'ins.trace_later');
  $('insDownload').disabled = !f;
}

// ---------------------------------------------------------------- the run's report

/** The whole run as Markdown, written for a person or a model to read end
 *  to end: every step in order, who acted, how long it took, what they
 *  clicked and when, the requests their page made (slowest first), every
 *  error in full, and the paths to each photo, trace and recording line. */
function runReport(notesMd = '') {
  const r = S.run;
  if (!r) return '';
  const num = noteNumbers();
  const P = S.state.paths;
  const OUT = P.out;
  const secs = (ms) => (Number.isFinite(ms) ? `${(ms / 1000).toFixed(1)} s` : 'n/a');
  const t0 = Date.parse(r.startedAt);
  // The cockpit's own photos, all told: a step's people are photographed
  // side by side, so a step counts its longest.
  const photosByStep = new Map();
  for (const f of S.frames) {
    if (isAction(f) || !Number.isFinite(f.photosMs)) continue;
    const key = f.began ? `${f.test}\n${f.step}\n${f.began}` : `#${f.seq}`;
    photosByStep.set(key, Math.max(photosByStep.get(key) ?? 0, f.photosMs));
  }
  const photosAll = [...photosByStep.values()].reduce((a, b) => a + b, 0);
  const finds = S.frames.reduce((n, f) => n + (f.findings ?? []).filter((x) => x.kind === 'a11y').length, 0);
  const inLangs = S.frames.reduce((n, f) => n + (f.langs?.length ?? 0), 0);
  const handOffs = S.frames.filter((f) => f.realtime && !isAction(f));
  const slowest = [...handOffs].sort((a, b) => (handOffMs(b.realtime) ?? 0) - (handOffMs(a.realtime) ?? 0))[0];
  const handOffText = (h) =>
    [
      h.sent && `sent +${h.sent.ms} ms (${h.sent.what})`,
      h.received && `received +${h.received.ms} ms (${h.received.what})`,
      h.seen && `seen +${h.seen.ms} ms («${h.seen.text}»)`,
      h.live === false && `not live: no pushed message carried it${h.via ? `, it likely came with an answer (${h.via})` : ''}`,
    ]
      .filter(Boolean)
      .join('; ');
  const unfits = S.frames.reduce((n, f) => n + allFindings(f).filter((x) => x.kind === 'lang').length, 0);
  const saidLang = {
    cut: (x) => `a text that does not fit its box («${x.text}»)`,
    wide: () => 'the page wider than the window',
    key: (x) => `a translation key left on the screen («${x.text}»)`,
  };
  // A round of a search for races (`--chaos`), in the CLI's words.
  const c = r.chaos;
  const slowMd = (p) => [p.network && `network +${p.network} ms`, p.pushes && `pushes +${p.pushes} ms`, p.cpu > 1 && `CPU ×${p.cpu}`].filter(Boolean).join(', ') || 'as it is';
  const slowedMd = (people) =>
    Object.entries(people ?? {})
      .map(([id, p]) => `${cap(id)} ${slowMd(p)}`)
      .join('; ');
  const again = (seed) => `\`${S.state.cli} replay ${r.suite} --chaos-seed ${seed}\``;
  // A finding in the report's words (a11y.mjs), as the CLI says it too.
  const said = {
    name: (x) => `${x.role} with no name`,
    label: (x) => `field with no label (${x.role})`,
    alt: () => 'image with no text alternative',
    keyboard: (x) => `${x.role} the keyboard cannot reach${x.name ? ` («${x.name}»)` : ''}`,
  };
  const lines = [
    `# QA run: ${r.suite} · ${r.id}`,
    '',
    `- Suite: \`${P.suites}/${r.suite}.md\`; recording: \`${P.recordings}/${suiteOf(r.suite)?.recordingFile ?? `${r.suite}${S.state.recordingExt}`}\``,
    `- Run: ${kindLabel(r)}, ${r.status}, started ${r.startedAt}${r.endedAt ? `, took ${secs(Date.parse(r.endedAt) - t0)}` : ''}` +
      `${photosByStep.size ? `; the cockpit's photos took ${secs(photosAll)} of it` : ''}`,
    `- Log: \`${OUT}/cockpit/${r.id}/log.jsonl\`; photos and traces under \`${OUT}/\``,
    `- People: ${[...new Set(S.frames.map((f) => f.actor))]
      .map((a) => {
        const d = lastDeviceOf(a);
        return `${cap(a)}${d ? ` on ${d.name}${d.width ? ` (${d.kind}, ${d.width}×${d.height})` : ` (${d.kind})`}` : ''}`;
      })
      .join('; ')}`,
    ...(finds ? [`- Accessibility (--a11y): ${finds} problem${finds === 1 ? '' : 's'}, each under the step where it first showed`] : []),
    ...(handOffs.length
      ? [`- Real time (--realtime): ${handOffs.length} hand-off${handOffs.length === 1 ? '' : 's'} between people; the slowest at «${slowest.step}» (${slowest.realtime.from} → ${slowest.actor}): ${handOffText(slowest.realtime)}`]
      : []),
    ...(inLangs
      ? [`- Languages (--languages): ${inLangs} screens in another language; ${unfits ? `${unfits} thing${unfits === 1 ? '' : 's'} that do not fit, each under the step where it first showed` : 'everything fits'}`]
      : []),
    ...(c
      ? [
          c.group
            ? `- Races (--chaos): round ${c.round} of ${c.of}, seed ${c.seed}: ${slowedMd(c.people)}. This round again: ${again(c.seed)}`
            : `- Races (--chaos-seed ${c.seed}), a round of a search played again: ${slowedMd(c.people)}`,
        ]
      : []),
    '',
    'How to read it: one section per test, in the order they ran. A step\'s time runs from its start to its',
    'photo and includes the recording\'s own waits, not the cockpit\'s photos (their time is said apart); the',
    'requests are the app\'s, with their own time, so a step slow because of the app shows there. A «page',
    'load» is the front\'s own server, not the API. A request\'s time is split where the browser said it:',
    '«queued» waiting in the browser for a free connection, «connect» opening one, «server» from sent to',
    'the first byte (the network and the server\'s work), «download» to the last.',
    'Actions and requests carry their offset from the step\'s start. «context» photos are people a failed',
    'step does not name, photographed as they were. A step\'s photo is the whole page once its checks',
    'passed; each action (a click, a field typed in, a key pressed) has a photo of its own, the window',
    'just before it, with its mark on what it was done to. With --a11y, a step lists its screen\'s',
    'accessibility problems (Chromium\'s accessibility tree), each told once a run where it first showed,',
    'with its box on the step\'s photo, at the page\'s pixels. With --languages, a step lists the same',
    'screen in each other language of the app (a photo each), and what does not fit there that fit in the',
    'suite\'s own. With --realtime, a step another person\'s action reached says how long it took: sent',
    '(their request or message), received here (pushed, or answered), seen on this screen.',
    ...(c
      ? [
          'This run is a round of a search for races (--chaos): from fresh data, each person slowed as its seed',
          'says (network: each request waits that long for its answer; pushes: what is pushed to the page',
          'reaches the app that late, in order; CPU: the page that many times slower). A step that passes in',
          'some rounds and fails in others may indicate a race. Check event order, timeouts and test data.',
        ]
      : []),
    ...(S.state.reportNotes?.length ? ['', ...S.state.reportNotes.map((n) => `Note: ${n}`)] : []),
    ...(r.kind === 'play'
      ? [
          '',
          '## Reported from «Play as»',
          '',
          `A person played as ${(r.play?.people ?? []).map(cap).join(', ')} in a window of their own, and made this report. What they said went wrong:`,
          '',
          ...(r.play?.note ? r.play.note.split(/\r?\n/).map((l) => `> ${l}`) : ['> (no note)']),
          '',
          `The steps below are what they did, in a suite's words (${r.play?.acts ?? 0} actions${r.play?.dropped ? `, and ${r.play.dropped} earlier ones left out` : ''}), each with the`,
          "window just before it (its mark on what was done) and after it, the requests and the page's errors; the last",
          'step is each window as it was when reported. To make it a test: write these steps, and what should have',
          'happened, as a test of a suite; record it, and replay it red until the fix turns it green.',
        ]
      : []),
    '',
    ...(notesMd ? [notesMd, ''] : []),
  ];
  // WHAT A SEARCH FOR RACES FOUND, in each of its rounds' reports: every
  // round, then the steps compared across them.
  const races = c?.found;
  if (races) {
    const stepMd = (x) => `${testShort(x.test)}/${x.step}`;
    lines.push(
      '## Results across the rounds',
      '',
      `${races.rounds.length} round${races.rounds.length === 1 ? '' : 's'}${races.stopped != null ? ` of ${races.of} (stopped at round ${races.stopped})` : ''}, each from fresh data; this run is round ${c.round}.`,
      '',
      '| Round | Seed | Status | Slowed | Run |',
      '|---:|---:|---|---|---|',
      ...races.rounds.map((x) => `| ${x.round} | ${x.seed} | ${x.status} | ${slowedMd(x.people)} | ${x.run ? `\`${OUT}/cockpit/${x.run}\`` : ''} |`),
      '',
    );
    if (races.unstable.length) {
      lines.push('Unstable steps (possible races). Check event order, timeouts and test data:', '');
      for (const x of races.unstable) {
        lines.push(`- ${stepMd(x)}: failed in ${x.failed.map((y) => `round ${y.round} (seed ${y.seed})`).join(', ')}; passed in ${x.passed.join(', ')}`);
        for (const y of x.failed) lines.push(`  - Seed ${y.seed}${y.error ? `: ${y.error}` : ''}. Again: ${again(y.seed)}`);
      }
      lines.push('');
    }
    if (races.always.length) {
      lines.push('Steps that failed in every round that reached them (look first at the app, the recording, or a slowness it cannot take):', '');
      for (const x of races.always) lines.push(`- ${stepMd(x)}${x.failed[0].error ? `: ${x.failed[0].error}` : ''}`);
      lines.push('');
    }
    for (const o of races.outside) {
      lines.push(`- Round ${o.round} (seed ${o.seed}) failed outside its steps${o.tests.length ? `: ${o.tests.map((x) => `${x.test}${x.error ? ` (${x.error})` : ''}`).join('; ')}` : ''}`);
    }
    if (races.outside.length) lines.push('');
    if (!races.unstable.length && !races.always.length && !races.outside.length && races.stopped == null) lines.push('Every step passed in the rounds played. More rounds look further.', '');
    else if (races.devServer) {
      lines.push(
        `This copy's front is a development server (${races.devServer}): each of its modules waited the network delay too, so a page can take tens of seconds to start in a slowed round. A step that failed while its page was still starting may be that, not a race: look for races on the built front, served at the same address.`,
        '',
      );
    }
  }

  // A GROUP OF SUITES (`replay --tag`): which suite of it this run is, and
  // what every suite did, each with its run.
  const g = r.group;
  if (g) {
    const said = { passed: 'green', failed: 'red', skipped: 'passed over', 'not-run': 'not played' };
    const why = { missing: 'no such suite', unrecorded: 'not recorded', stale: 'its recording is stale', nosetup: 'no setup' };
    lines.push('## The group of suites', '', `This run is suite ${g.index} of ${g.of} of the tag «${g.tag}», each played as a full run.`, '');
    if (g.found) {
      lines.push('| Suite | Result | Run |', '|---|---|---|');
      for (const x of g.found.results) lines.push(`| ${x.suite} | ${said[x.status]}${x.why ? `: ${why[x.why]}` : ''} | ${x.run ? `\`${OUT}/cockpit/${x.run}\`` : ''} |`);
      lines.push('');
      if (g.found.stopped) lines.push(`Stopped at «${g.found.stopped}», the first that failed: the rest were not played. Fix it, then play the group again: \`${S.state?.cli ?? 'npx qa-cockpit'} replay --tag ${g.tag}\`.`, '');
    } else lines.push('The group was still playing when this report was made.', '');
  }

  // WHAT CHANGED FROM AN EARLIER RUN (changes.mjs), when it was compared.
  const ch = r.changes;
  if (ch) {
    const named = (x) => `${testShort(x.test)}/${x.step}${x.actor ? ` (${x.actor})` : ''}`;
    lines.push('## Changes from an earlier run', '');
    lines.push(
      `Compared with the run ${ch.against} (${runName(ch.against)}): ${ch.summary.changed} of ${ch.summary.compared} steps changed, ${ch.summary.new} new, ${ch.summary.gone} gone.`,
      'Its photos, at this run\'s pixels: each region is a box of what changed; «moved» is what a change above pushed down or up.',
      '',
    );
    for (const x of ch.tests.onlyNow) lines.push(`- A test the earlier run did not have: ${x}`);
    for (const x of ch.tests.onlyThen) lines.push(`- A test only the earlier run had: ${x}`);
    for (const x of ch.steps) {
      if (x.kind === 'same') continue;
      if (x.kind === 'new' || x.kind === 'gone') {
        lines.push(`- ${named(x)}: ${x.kind === 'new' ? 'a new step' : 'gone (only the earlier run had it)'}`);
        continue;
      }
      lines.push(`- ${named(x)}:`);
      if (x.status) lines.push(`  - ${x.status.was} before, ${x.status.now} now`);
      if (x.photo) {
        lines.push(`  - Its photo: ${x.photo.regions.map((g) => `${g.x},${g.y} ${g.w}×${g.h}`).join('; ')}${x.photo.moved ? `; what is below moved ${x.photo.moved} px` : ''}`);
      }
      for (const a of x.actions ?? []) lines.push(`  - Action ${a.n}: ${[a.new && 'new', a.label && `«${a.label.was}» → «${a.label.now}»`, a.photo && `its photo, ${a.photo.regions.length} region(s)`].filter(Boolean).join('; ')}`);
      const q = x.requests;
      for (const y of q?.new ?? []) lines.push(`  - A new request: ${y}`);
      for (const y of q?.gone ?? []) lines.push(`  - A request gone: ${y}`);
      for (const y of q?.status ?? []) lines.push(`  - ${y.what}: ${y.was} before, ${y.now} now`);
      for (const y of q?.count ?? []) lines.push(`  - ${y.what}: ${y.was} calls before, ${y.now} now`);
      for (const y of x.errors ?? []) lines.push(`  - A page error it did not have: ${y}`);
    }
    lines.push('');
  }

  // THE API BY ENDPOINT: every request of every person, ids folded into
  // `{id}`, so the run doubles as a latency check. Page loads (the front's
  // own server under test) are left out: production does not pay them.
  const byEndpoint = new Map();
  for (const f of S.frames) {
    for (const q of f.requests ?? []) {
      if (q.kind === 'page' || !Number.isFinite(q.ms)) continue;
      const path = q.path
        .split('?')[0]
        .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '{id}')
        .replace(/\/\d+(?=\/|$)/g, '/{n}');
      const key = `${q.method} ${path}`;
      if (!byEndpoint.has(key)) byEndpoint.set(key, []);
      byEndpoint.get(key).push(q);
    }
  }
  if (byEndpoint.size) {
    const median = (xs) => (xs.length ? xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)] : null);
    const rows = [...byEndpoint.entries()]
      .map(([key, calls]) => {
        const ms = calls.map((q) => q.ms).sort((a, b) => a - b);
        const queued = calls.map((q) => q.queued).filter(Number.isFinite);
        return {
          key,
          n: ms.length,
          p50: ms[Math.floor(ms.length / 2)],
          max: ms.at(-1),
          total: ms.reduce((a, b) => a + b, 0),
          server: median(calls.map((q) => q.server).filter(Number.isFinite)),
          queued: queued.length ? Math.max(...queued) : null,
        };
      })
      .sort((a, b) => b.total - a.total);
    const cell = (v) => (v === null ? '–' : `${v} ms`);
    lines.push(
      '## The API by endpoint',
      '',
      'Every call to the backend in this run, slowest in total first. Times are the browser\'s (network',
      'included), against a stack under test: compare them with each other more than with production.',
      '«Server p50» runs from the call sent to its first byte (the network and the server\'s work); «Most',
      'queued» is the longest a call of it waited in the browser before it went out, for a free connection:',
      'a call slow there is slow because of the calls sent with it, not because of its server.',
      '',
      '| Endpoint | Calls | p50 | Max | Server p50 | Most queued | Total |',
      '|---|---:|---:|---:|---:|---:|---:|',
      ...rows.slice(0, 25).map((x) => `| \`${x.key}\` | ${x.n} | ${x.p50} ms | ${x.max} ms | ${cell(x.server)} | ${cell(x.queued)} | ${x.total} ms |`),
      '',
    );
  }

  const order = [...new Set([...(r.testOrder ?? []), ...S.frames.map((f) => f.test)])];
  for (const test of order) {
    const info = r.tests?.[test] ?? {};
    lines.push(`## ${test}: ${info.status ?? 'not run'}${Number.isFinite(info.duration) ? ` (${secs(info.duration)})` : ''}`, '');
    if (info.trace) lines.push(`- Trace: \`${OUT}/${info.trace}\``);
    for (const e of info.errors ?? []) lines.push('- Test error:', '', '```text', String(e.message ?? e), '```', '');
    const frames = S.frames.filter((f) => f.test === test && !isSide(f));
    const steps = [...new Set(frames.map((f) => f.step))];
    for (const step of steps) {
      const all = frames.filter((f) => f.step === step);
      const main = all.filter((f) => f.status !== 'context');
      const head = main[0] ?? all[0];
      lines.push(
        `### ${frameLabel(head) ? `${frameLabel(head)} · ${stepText(head)}` : step}`,
        '',
        `- ${head.status}, ${secs(head.ms)}${head.photosMs >= 50 ? ` (and ${secs(head.photosMs)} of the cockpit's photos)` : ''}` +
          `${head.began ? `, began ${secs(Date.parse(head.began) - t0)} into the run` : ''}`,
      );
      if (head.location) lines.push(`- Recording line: \`${P.project}/${head.location}\``);
      for (const f of all) {
        const began = f.began ? Date.parse(f.began) : null;
        const off = (at) => (began && Number.isFinite(at) ? ` ${at < began ? '-' : '+'}${secs(Math.abs(at - began))}` : '');
        const pinned = (seq) => {
          const pins = notesOn(seq).filter(kept).map((n) => num.get(n.id));
          return pins.length ? `, pinned notes ${pins.sort((a, b) => a - b).join(', ')} (see Notes)` : '';
        };
        lines.push(`- ${cap(f.actor)}${f.status === 'context' ? ' (context)' : ''}: page \`${pathOf(f.url)}\`, photo \`${OUT}/${f.file}\`${pinned(f.seq)}`);
        // The step's actions in order: those with a photo of their own, and
        // those without (a run from before them, the app's own click).
        const acts = [...actionsOf(f).flatMap((a) => (a.marks ?? []).map((m) => ({ m, a }))), ...(f.marks ?? []).map((m) => ({ m }))].sort(
          (p, q) => (p.m.n ?? 0) - (q.m.n ?? 0),
        );
        if (acts.some((x) => x.a)) {
          lines.push('  - Actions, each with the window just before it:');
          acts.forEach(({ m, a }, i) => lines.push(`    ${markNo(m, i)}. ${m.kind} «${m.label}»${off(m.at)}${a ? `: \`${OUT}/${a.file}\`${pinned(a.seq)}` : ''}`));
        } else if (acts.length) lines.push(`  - Actions: ${acts.map(({ m }, i) => `${markNo(m, i)}. ${m.kind} «${m.label}»${off(m.at)}`).join('; ')}`);
        const reqs = [...(f.requests ?? [])].sort((a, b) => (b.ms ?? -1) - (a.ms ?? -1));
        if (reqs.length) {
          const shown = reqs.slice(0, 10).map((q) => `${q.kind === 'page' ? 'page load ' : ''}${q.method} ${q.path} ${q.status || 'failed'} in ${Number.isFinite(q.ms) ? `${q.ms} ms` : 'n/a'}${phasesMd(q)}${off(q.at)}`);
          lines.push(`  - Requests (${reqs.length}, slowest first): ${shown.join('; ')}${reqs.length > 10 ? '; …' : ''}`);
        }
        const where = (x) => (x.box ? ` at ${x.box.x},${x.box.y} (${x.box.w}×${x.box.h})` : '');
        const access = (f.findings ?? []).filter((x) => x.kind === 'a11y');
        if (access.length) {
          lines.push(`  - Accessibility: ${access.map((x, i) => `${i + 1}. ${(said[x.rule] ?? (() => x.rule))(x)} \`${x.what}\`${where(x)}`).join('; ')}`);
        }
        // The same screen in the app's other languages, and what does not fit there.
        const unfit = (list) => list.map((x, i) => `${i + 1}. ${saidLang[x.rule]?.(x) ?? x.rule}${where(x)}`).join('; ');
        const ownKeys = (f.findings ?? []).filter((x) => x.kind === 'lang');
        if (ownKeys.length) lines.push(`  - In ${S.state.languages ? langSaid(ownLang(f)) : 'its own language'}: ${unfit(ownKeys)}`);
        for (const l of f.langs ?? []) {
          lines.push(`  - In ${langSaid(l.lang)}: \`${OUT}/${l.file}\`${l.changed ? '' : ' (no word changed)'}${l.findings?.length ? `; ${unfit(l.findings)}` : '; everything fits'}`);
        }
        if (f.langsSkipped) lines.push(`  - No other language at this step: ${f.langsSkipped}`);
        // Another person's action reaching this screen (`--realtime`).
        if (f.realtime) lines.push(`  - Real time from ${cap(f.realtime.from)} («${f.realtime.what}»): ${handOffText(f.realtime)}`);
        // How its photo waited for the page to settle (worker.mjs), and what it did not.
        if (unsettled(f)) {
          const going = [...(f.settle.going ?? []), ...(f.settle.busy ? [`«${f.settle.busy}» on screen`] : [])];
          lines.push(`  - Photo taken while the page was still loading, after waiting ${secs(f.settle.ms)}: ${going.join('; ')}`);
        } else if (f.settle?.ms >= SETTLED_SAID_MS) lines.push(`  - Its photo waited ${secs(f.settle.ms)} for the page to settle (${f.settle.calls} call${f.settle.calls === 1 ? '' : 's'})`);
        // The page came again without the test asking (worker.mjs, RELOADS).
        if (f.reloads?.length) {
          lines.push(
            `  - The page reloaded without the test asking (a development server after a file changed, or the app itself): ${f.reloads.map((r) => `\`${r.path || '/'}\`${off(r.at)}`).join('; ')}` +
              `${f.status === 'failed' ? '. The step failed after it: what it waited for may have gone with the reload' : ''}`,
          );
        }
        // What the page said went wrong: its console's errors, what it threw.
        if (f.console?.length) lines.push(`  - Page errors: ${f.console.map((c) => `${c.level === 'exception' ? 'uncaught ' : ''}${c.text}`).join('; ')}`);
      }
      if (head.error) lines.push('- Error:', '', '```text', head.error, '```');
      lines.push('');
    }
  }
  return lines.join('\n');
}

$('runReport').onclick = async () => {
  if (!S.run) return;
  await flushNotes();
  const notesMd = S.notes.some(kept) ? await fetch(runPath('notes.md')).then((r) => (r.ok ? r.text() : '')).catch(() => '') : '';
  const md = runReport(notesMd);
  if (!md) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown;charset=utf-8' }));
  a.download = `${S.state.project}-${S.run.id}.md`;
  a.click();
  URL.revokeObjectURL(a.href);
};

/** The device under the person's name: the photo's on screen's (live, the
 *  newest). Drawn again only when it changes: its tooltip stays put. */
function renderInsSub() {
  const ins = S.ins;
  if (!ins) return;
  const html = insSubHtml(ins.actor, ins.live ? null : insFrames()[ins.idx]);
  if ($('insSub').dataset.html === html) return;
  $('insSub').dataset.html = html;
  $('insSub').innerHTML = html;
}

/** Whether the person under inspection acts now, waits for their turn, or
 *  the run is over: a finished run says so, so nobody waits on it. */
function renderInsState() {
  const el = $('insState');
  const ins = S.ins;
  el.hidden = !ins || !S.run;
  if (el.hidden) return;
  if (isRunning()) {
    const acting = S.acting.has(ins.actor) || (S.run.current?.actors ?? []).includes(ins.actor);
    // Watched live while they act: the «Live» chip beside it pulses for
    // them already, and two of them say one thing (as a card shows no
    // «Live» while its «Acting now» does).
    if (ins.live && acting) {
      el.hidden = true;
      return;
    }
    el.className = `chip ${acting ? 'accent live' : ''}`;
    el.innerHTML = `${acting ? '<span class="dot"></span>' : ''}${esc(t(acting ? 'card.acting' : 'card.waiting'))}`;
  } else {
    const red = S.run.status !== 'passed';
    el.className = `chip ${red ? 'err' : 'ok'}`;
    el.textContent = t(red ? 'ins.run_done_red' : 'ins.run_done');
  }
}

/** A test's end, beside its name in the inspector's list. */
function testState(title) {
  const status = S.run?.tests?.[title]?.status;
  const [cls, ic, key] =
    status === 'passed'
      ? ['ok', 'check', 'ins.test_passed']
      : status === 'failed' || status === 'timedOut' || status === 'interrupted'
        ? ['err', 'alert', 'ins.test_failed']
        : status === 'running'
          ? ['live', 'dot', 'ins.test_running']
          : [null];
  return cls ? `<span class="tstate ${cls}">${icon(ic, 'sm')}${esc(t(key))}</span>` : '';
}

/** A photo's marks: those made on the page photographed, drawn on it, and
 *  those made elsewhere (a click that took the person away). */
function marksOf(f) {
  const here = (u) => {
    try {
      const a = new URL(u);
      const b = new URL(f.url);
      return a.pathname + a.search === b.pathname + b.search;
    } catch {
      return false;
    }
  };
  const marks = f.marks ?? [];
  return { drawn: marks.filter((m) => here(m.url)), elsewhere: marks.filter((m) => !here(m.url)) };
}

/** Under a photo, its marks. An action's: its own. A step's: every action
 *  of the step in order, each with its photo a click away; those this
 *  photo shows, drawn and numbered on it; a click that took the person
 *  elsewhere, with where it happened. */
// A STEP'S SCREEN IN THE APP'S OTHER LANGUAGES (`replay --languages`,
// languages.mjs): a tab each over the photo. The language chosen stays while
// the photos go by, on the steps that have it.
const langOf = (f) => (S.ins?.lang && f && !isSide(f) ? (f.langs ?? []).find((l) => l.lang === S.ins.lang) ?? null : null);
/** The language a step's own photo is in: the screen's (a suite, or a person, may play in another than the suites'). */
const ownLang = (f) => f?.langOwn ?? S.state.languages?.base ?? '';
// A language of the app by its name: the config's (`languages.names`), the
// browser's, or its code. In the run report, the English one by its code.
const langName = (code) => languageName(code, { names: S.state?.languages?.names, ui: getLang(), locale: locale() });
const langSaid = (code) => {
  const name = languageName(code, { names: S.state?.languages?.names });
  return name === code ? code : `${name} (${code})`;
};

// THE RUN OPTIONS ARE THE COCKPIT'S (options.mjs), no longer each browser's:
// the same in every page, kept as they were left, and an agent changes them
// as a person does (`qa-cockpit options`, /api/options), the boxes ticking
// themselves. Changed by somebody else (an agent, another browser), the
// options button lights up until this page opens it; opened, it says who
// changed what, and marks those options while it stays open.
const OPTION_BOXES = { headed: 'optHeaded', docker: 'optDocker', a11y: 'optA11y', languages: 'optLangs', realtime: 'optRealtime', changes: 'optChanges', chaos: 'optChaos' };
const OPTION_WORDS = { headed: 'opts.headed', docker: 'opts.docker', a11y: 'opts.a11y', languages: 'opts.languages', languageList: 'opts.languages', realtime: 'opts.realtime', changes: 'opts.changes', chaos: 'opts.chaos', chaosRounds: 'opts.chaos' };
const runOptions = () => S.state?.options?.options ?? {};

/** This browser, the same in all its pages: its own changes are not news to it. */
const CLIENT = (() => {
  const kept = localStorageGet('client');
  if (kept) return kept;
  const id = Math.random().toString(36).slice(2, 12);
  localStorageSet('client', id);
  return id;
})();

/** The boxes as the cockpit's options are; a cockpit with none yet takes this browser's (before 0.11). */
function renderOptions() {
  const rec = S.state?.options;
  if (rec && !rec.options && !renderOptions.seeded) {
    renderOptions.seeded = true;
    void seedOptions();
  }
  const o = runOptions();
  for (const [key, id] of Object.entries(OPTION_BOXES)) $(id).checked = Boolean(o[key]);
  renderOptionsNews();
}

async function setOptions(patch, extra = {}) {
  const rec = S.state?.options;
  // At once here; the cockpit's answer, and every other page, follow.
  if (rec) rec.options = { ...(rec.options ?? {}), ...patch };
  renderHeader();
  updateButtons();
  try {
    const res = await api('/api/options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ options: patch, by: 'page', client: CLIENT, ...extra }),
    });
    S.state.options = { options: res.options, rev: res.rev, log: res.log };
  } catch (e) {
    banner(e.message, 'err');
  }
  renderHeader();
  updateButtons();
}

/** The options this browser kept before they were the cockpit's, given once, then forgotten. */
async function seedOptions() {
  const old = (k) => localStorageGet(k);
  const seed = {};
  for (const [key, id] of Object.entries(OPTION_BOXES)) if (old(id) !== null) seed[key] = old(id) === '1';
  if (old('optChaosRounds') !== null) seed.chaosRounds = Number(old('optChaosRounds'));
  if (old('optLangsList') !== null) seed.languageList = old('optLangsList').split(',').filter(Boolean);
  await setOptions(seed, { seed: true });
  for (const k of [...Object.values(OPTION_BOXES), 'optChaosRounds', 'optLangsList']) {
    try {
      localStorage.removeItem(`qa-cockpit-${k}`);
      localStorage.removeItem(`ck-cockpit-${k}`);
    } catch {
      // Private windows may refuse.
    }
  }
}

/** The changes somebody else made that this browser has not seen: newest last. */
function optionsNews() {
  const seen = Number(localStorageGet('optionsSeen')) || 0;
  return (S.state?.options?.log ?? []).filter((c) => c.rev > seen && c.client !== CLIENT);
}

/** Opened: what is new is shown (and kept shown while open), and seen. */
function seeOptions() {
  const news = optionsNews();
  if (news.length) S.optionsNews = [...(S.optionsNews ?? []), ...news];
  localStorageSet('optionsSeen', String(S.state?.options?.rev ?? 0));
}

function renderOptionsNews() {
  const btn = $('opts').querySelector('summary');
  const unseen = $('opts').open ? [] : optionsNews();
  const whoOf = (c) => (c.by === 'page' ? t('opts.another_page') : c.by);
  btn.classList.toggle('news', unseen.length > 0);
  if (unseen.length) {
    btn.dataset.tip = t('opts.news_tip', { who: listOf([...new Set(unseen.map(whoOf))]) });
    btn.removeAttribute('title');
  } else {
    delete btn.dataset.tip;
    btn.title = t('opts.title');
  }
  const shown = $('opts').open ? (S.optionsNews ?? []) : [];
  const keys = new Set(shown.flatMap((c) => c.keys));
  for (const [key, id] of Object.entries(OPTION_BOXES)) {
    const changed = keys.has(key) || (key === 'languages' && keys.has('languageList')) || (key === 'chaos' && keys.has('chaosRounds'));
    $(id).closest('.opt').classList.toggle('changed', changed);
  }
  const note = $('optsNews');
  note.hidden = !shown.length;
  if (shown.length) {
    const last = shown.at(-1);
    const list = [...new Set([...keys].map((k) => t(OPTION_WORDS[k] ?? k)))];
    withIcon(note, 'info', t('opts.news', { who: listOf([...new Set(shown.map(whoOf))]), time: hhmm(last.at), list: listOf(list) }));
  }
}

/** The looks the run button's run will take, after its words: none said when none. */
function looksHtml() {
  const l = S.state?.languages;
  const looks = $('optChaos').checked
    ? [{ text: t('looks.races', { n: chaosRounds() }), hot: true }]
    : [
        $('optA11y').checked && { text: t('looks.a11y') },
        $('optLangs').checked && l && { text: t('looks.languages', { list: chosenLangs().map((c) => c.toUpperCase()).join(' ') || '—' }) },
        $('optRealtime').checked && { text: t('looks.realtime') },
        $('optChanges').checked && { text: t('looks.changes') },
      ].filter(Boolean);
  if (!looks.length) return '';
  const shown = looks.slice(0, 2).map((x) => `<span class="${x.hot ? 'hot' : ''}">${esc(x.text)}</span>`);
  if (looks.length > 2) shown.push(`<span>+${looks.length - 2}</span>`);
  return `<span class="looks"><i>·</i>${shown.join('<i>·</i>')}</span>`;
}

// THE LANGUAGES A RUN LOOKS AT (`--languages`): chosen under the run's option,
// kept with the cockpit's options; the config's priority ones until somebody chooses.
function chosenLangs() {
  const l = S.state?.languages;
  if (!l) return [];
  const kept = runOptions().languageList;
  return Array.isArray(kept) ? kept.filter((x) => l.others.includes(x)) : l.priority;
}

// The languages to choose, folded into one field: the codes chosen, the
// first three and how many more («DE EN ES + 2»); unfolded, every language
// of the app by its code, as the cockpit's own menu lists them. The suite's
// own first, always there (its recording finds the buttons by their words).
function renderLangPicks() {
  const l = S.state?.languages;
  const box = $('optLangsList');
  if (!l) return (box.hidden = true);
  const others = [...l.others].sort();
  const chosen = others.filter((code) => chosenLangs().includes(code));
  const names = listOf(chosen.map(langName));
  $('optLangsHint').textContent = t('opts.languages_hint', { list: names || '—' });
  box.hidden = !$('optLangs').checked;
  const item = (code, base) =>
    `<label class="ms-item${base ? ' base' : ''}"${base ? ` title="${esc(t('opts.languages_base', { name: langName(code) }))}"` : ''}>` +
    `<input type="checkbox"${base ? ' checked disabled' : ` value="${esc(code)}"`}><code>${esc(code.toUpperCase())}</code><span>${esc(langName(code))}</span></label>`;
  const html =
    `<button type="button" class="ms-btn" id="optLangsBtn" aria-controls="optLangsPop"><span class="ms-codes"></span><span class="ms-more"></span>${icon('down', 'sm')}</button>` +
    `<div class="ms-list" id="optLangsPop" role="group" aria-label="${esc(t('opts.languages'))}">${item(l.base, true)}${others.map((code) => item(code, false)).join('')}</div>`;
  // Drawn once for these languages; a choice changes only what it shows,
  // so the box just ticked keeps the focus.
  if (box.dataset.html !== html) {
    box.dataset.html = html;
    box.innerHTML = html;
  }
  for (const input of box.querySelectorAll('input[value]')) input.checked = chosen.includes(input.value);
  box.querySelector('.ms-codes').textContent = chosen.slice(0, 3).map((code) => code.toUpperCase()).join(' ') || '—';
  box.querySelector('.ms-more').textContent = chosen.length > 3 ? `+ ${chosen.length - 3}` : '';
  const btn = $('optLangsBtn');
  btn.setAttribute('aria-expanded', String(S.langsOpen));
  btn.setAttribute('aria-label', `${t('opts.languages')}: ${names || '—'}`);
  btn.classList.toggle('open', S.langsOpen);
  $('optLangsPop').hidden = !S.langsOpen;
}
function foldLangPicks(open = !S.langsOpen) {
  S.langsOpen = open;
  renderLangPicks();
}

// A HAND-OFF (`replay --realtime`, realtime.mjs): another person's action,
// and how long until it was sent, received on this page and seen on its
// screen. In teal, apart from the findings.
const handOffMs = (h) => h?.seen?.ms ?? h?.received?.ms ?? null;
const handOffBadge = (h) =>
  h && Number.isFinite(handOffMs(h))
    ? `<i class="ho${h.live === false ? ' answer' : ''}" title="${esc(t('handoff.title', { from: cap(h.from) }))}">${icon('route', 'sm')}${esc(fmtMs(handOffMs(h)))}</i>`
    : '';
const fmtMs = (ms) => (ms < 1000 ? `${ms} ms` : fmtDur(ms));

function handOffLine(h) {
  if (!h) return '';
  const legs = [
    h.sent && t('handoff.sent', { d: fmtMs(h.sent.ms), what: h.sent.what }),
    h.received && t('handoff.received', { d: fmtMs(h.received.ms), what: h.received.what }),
    h.seen && t('handoff.seen', { d: fmtMs(h.seen.ms), what: h.seen.text }),
    // On the screen with no pushed message carrying it: it came another way.
    h.live === false && (h.via ? t('handoff.not_live', { what: h.via }) : t('handoff.not_live_bare')),
  ].filter(Boolean);
  return `${icon('route', 'sm')} ${esc(t('handoff.from', { from: cap(h.from), what: h.what, de: /^h?[aeiouàáèéíïòóúü]/i.test(h.from) ? "d'" : 'de ' }))}: ${legs.map(esc).join(' · ')}`;
}

// A SEARCH FOR RACES (`replay --chaos`, chaos.mjs): the recording played in
// rounds, each a run of its own from fresh data, each person slowed in
// their own way by the round's seed. The strip under the run says which
// round it is and how it slowed each person; once the search is over, what
// the rounds found: the steps that passed in some and failed in others,
// each failed round a way to its run, and its seed, to play it again. In
// violet, apart from the findings.
const CHAOS_ROUNDS = [3, 5, 10, 20];

/** «network +400 ms · live +250 ms · CPU ×2», or «as it is». */
function slowText(p) {
  const parts = [
    p.network && t('races.network', { ms: p.network }),
    p.pushes && t('races.pushes', { ms: p.pushes }),
    p.cpu > 1 && t('races.cpu', { n: p.cpu }),
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : t('races.as_is');
}

function chaosRounds() {
  const kept = Number(runOptions().chaosRounds);
  return CHAOS_ROUNDS.includes(kept) ? kept : 3;
}

/** The rounds to play, a select under the option; and the looks, which a search does without. */
function renderChaosPicks() {
  const on = $('optChaos').checked;
  $('optChaosRounds').hidden = !on;
  const select = $('optChaosN');
  const html = CHAOS_ROUNDS.map((k) => `<option value="${k}">${k}</option>`).join('');
  if (select.dataset.html !== html) {
    select.dataset.html = html;
    select.innerHTML = html;
  }
  select.value = String(chaosRounds());
  for (const id of ['optA11y', 'optLangs', 'optRealtime', 'optChanges']) {
    optOff(id, on ? t('opts.off_while', { option: t('opts.chaos') }) : null, t('races.no_looks'));
  }
  $('optLangsList').classList.toggle('off', on);
}

/**
 * An option that cannot be taken now, and why: the cockpit's own tooltip
 * over the whole option, quick, and a small «i» at its end that shows there
 * is a reason and that the keyboard reaches. Its reason lived only in a
 * native tooltip on a greyed option, which went unfound: a grey option
 * invites no pointer, and no key reaches it. `why`: the short reason, or
 * null to give the option back; `more`: the long one, under it.
 */
function optOff(id, why, more = null) {
  const input = $(id);
  const opt = input.closest('.opt');
  input.disabled = Boolean(why);
  opt.classList.toggle('off', Boolean(why));
  let mark = $(`${id}Why`);
  if (!why) {
    mark?.remove();
    delete opt.dataset.tipKind;
    input.removeAttribute('aria-describedby');
    return;
  }
  if (!mark) {
    mark = document.createElement('span');
    mark.className = 'why';
    mark.id = `${id}Why`;
    mark.tabIndex = 0;
    mark.setAttribute('role', 'img');
    mark.innerHTML = icon('info');
    opt.append(mark);
  }
  for (const el of [opt, mark]) {
    el.dataset.tipKind = 'off';
    el.dataset.why = why;
    el.dataset.more = more ?? '';
  }
  mark.setAttribute('aria-label', more ? `${why}. ${more}` : why);
  input.setAttribute('aria-describedby', mark.id);
}

/** «T1/3 · Bob: sees it arrive». */
const raceStep = (x) => `${testShort(x.test)}/${x.step}`;

// A GROUP OF SUITES (`replay --tag`, cli.mjs): each of its runs says which
// suite of the group it is and, once the group is over, what every suite
// did, each one a click away (a suite of another name: the page goes to it).
const whyWord = (why) => (why === 'missing' ? t('group.why_missing') : t(`status.${why}`).toLocaleLowerCase(locale()));

function renderGroupStrip() {
  const box = $('groupStrip');
  const g = S.run?.group;
  if (!g) {
    box.hidden = true;
    box.dataset.html = '';
    box.innerHTML = '';
    return;
  }
  const f = g.found;
  let body = `<div class="found"><span class="verdict faint">${esc(t('group.playing'))}</span></div>`;
  if (f) {
    // A run no longer kept (the history keeps its newest) is said, not linked.
    const kept = new Set((S.state?.runs ?? []).map((x) => x.id));
    const chips = f.results
      .map((r) => {
        const what = r.status === 'skipped' ? t('group.skipped', { why: whyWord(r.why) }) : r.status === 'not-run' ? t('group.not_run') : t(`run.${r.status}`);
        const open = r.run && kept.has(r.run);
        return `<button class="gs" type="button" data-st="${esc(r.status)}" data-run="${esc(r.run ?? '')}" data-suite="${esc(r.suite)}"${r.run === S.run.id ? ' aria-current="true"' : ''}${open ? '' : ' disabled'} data-tip="${esc(`${suiteOf(r.suite)?.title ?? r.suite}: ${what}`)}"><span class="rdot"></span>${esc(r.suite)}</button>`;
      })
      .join('');
    const red = f.results.filter((r) => r.status === 'failed').length;
    const skipped = f.results.filter((r) => r.status === 'skipped');
    const verdict = f.stopped ? t('group.stopped', { suite: suiteOf(f.stopped)?.title ?? f.stopped })
      : red ? tn('group.red', red)
      : skipped.length ? t('group.skipped', { why: skipped.map((r) => r.suite).join(', ') })
      : t('group.all_green');
    body = `<div class="found"><span class="suites">${chips}</span><span class="verdict">${esc(verdict)}</span></div>`;
  }
  const html = `<div class="head">${icon('listChecks', 'sm')}<span class="what">${esc(t('group.head', { tag: g.tag, index: g.index, of: g.of }))}</span></div>${body}`;
  box.hidden = false;
  if (box.dataset.html === html) return;
  box.dataset.html = html;
  box.innerHTML = html;
}

/** A run of any suite: the page goes to its suite, at that run. */
async function openRunOf(suite, id) {
  if (!suiteOf(suite)) return;
  S.follow = null;
  S.suite = suite;
  localStorageSet('suite', suite);
  S.viewRunId = id === runsOf(suite)[0]?.id ? null : id;
  if (S.ins) closeInspector();
  await viewRun(id);
}

$('groupStrip').addEventListener('click', (e) => {
  const b = e.target.closest('.gs[data-run]');
  if (!b || b.disabled || !b.dataset.run || b.dataset.run === S.run?.id) return;
  void openRunOf(b.dataset.suite, b.dataset.run);
});

function renderRaces() {
  const box = $('races');
  const c = S.run?.chaos;
  if (!c) {
    box.hidden = true;
    box.dataset.html = '';
    box.innerHTML = '';
    return;
  }
  const people = Object.entries(c.people ?? {})
    .map(([id, p]) => `<span class="slow"><b>${esc(cap(id))}</b> ${esc(slowText(p))}</span>`)
    .join('');
  const head = !c.group ? t('races.again', { seed: c.seed }) : c.round === 0 ? t('races.round0', { of: c.of }) : t('races.round', { round: c.round, of: c.of, seed: c.seed });
  const f = c.found;
  let found = '';
  if (f) {
    // A round no longer kept (the history keeps its newest runs) is said, not linked.
    const kept = new Set(runsOf(S.run.suite).map((x) => x.id));
    // Each round compared with round 0 (changes.mjs): the ones that changed, in orange.
    const changedRounds = new Set((f.changes ?? []).filter((x) => x.changed || x.new || x.gone).map((x) => x.round));
    const chips = f.rounds
      .map(
        (r) =>
          `<button class="rd${changedRounds.has(r.round) ? ' chg' : ''}" type="button" data-run="${esc(r.run ?? '')}" data-st="${esc(r.status)}"${r.run === S.run.id ? ' aria-current="true"' : ''}${r.run && kept.has(r.run) ? '' : ' disabled'}` +
          ` data-tip="${esc(
            `${r.round === 0 ? t('races.round0_short', { of: f.of ?? '' }) : `${t('races.seed', { seed: r.seed })}: ${Object.entries(r.people ?? {}).map(([id, p]) => `${cap(id)} ${slowText(p)}`).join('; ')}`}` +
              `${changedRounds.has(r.round) ? ` · ${t('races.round_changed')}` : ''}`,
          )}">${r.round}</button>`,
      )
      .join('');
    const busy = Boolean(S.state?.task) || !S.state?.stack?.up;
    const again = (seed) =>
      `<button class="btn pill again" type="button" data-seed="${seed}"${busy ? ' disabled' : ''} data-tip="${esc(t('races.play_again_tip'))}">${icon('rotate', 'sm')}${esc(t('races.play_again', { seed }))}</button>`;
    const rows = [
      ...f.unstable.map(
        (x) =>
          `<li><b>${esc(raceStep(x))}</b><span>${esc(t('races.failed_in', { rounds: x.failed.map((y) => y.round).join(', '), passed: x.passed.join(', ') }))}</span>` +
          `${x.failed[0].error ? `<code title="${esc(x.failed[0].error)}">${esc(x.failed[0].error)}</code>` : ''}${again(x.failed[0].seed)}</li>`,
      ),
      ...f.always.map((x) => `<li class="always"><b>${esc(raceStep(x))}</b><span>${esc(t('races.always'))}</span>${x.failed[0].error ? `<code title="${esc(x.failed[0].error)}">${esc(x.failed[0].error)}</code>` : ''}</li>`),
      ...f.outside.map((o) => `<li class="always"><b>${esc(t('races.outside', { round: o.round }))}</b>${o.tests.map((x) => `<span>${esc(x.test)}</span>`).join('')}${again(o.seed)}</li>`),
    ];
    const verdict = f.unstable.length
      ? tn('races.found', f.unstable.length)
      : f.rounds.some((r) => r.status === 'failed') || (f.stopped !== null && f.stopped !== undefined)
        ? t('races.none_but')
        : changedRounds.size
          ? tn('races.none_changed', changedRounds.size)
          : tn('races.none', f.rounds.length);
    // A development server's front (devserver.mjs): a failure may be its page still starting.
    const dev = f.devServer && rows.length ? `<p class="dev">${icon('alert', 'sm')}${esc(t('races.dev_server', { server: f.devServer }))}</p>` : '';
    found = `<div class="found"><span class="rounds">${chips}</span><span class="verdict">${esc(verdict)}</span></div>${rows.length ? `<ul>${rows.join('')}</ul>` : ''}${dev}`;
  } else if (c.group) found = `<div class="found"><span class="verdict faint">${esc(t('races.searching'))}</span></div>`;
  const html = `<div class="head">${icon('dice', 'sm')}<span class="what">${esc(head)}</span>${people}</div>${found}`;
  box.hidden = false;
  if (box.dataset.html === html) return;
  box.dataset.html = html;
  box.innerHTML = html;
}

// REPORTS FROM «PLAY AS» (play.mjs): every window a person plays in is
// followed, and the strip under the run says who plays, what they did
// since the last report and the errors their page met, with the window as
// it is now. «Make a report» asks what went wrong, then turns it into a
// run of kind «play», which the page opens.
function renderPlays() {
  const box = $('plays');
  const list = S.state?.plays ?? [];
  if (!list.length) {
    box.hidden = true;
    box.dataset.html = '';
    box.innerHTML = '';
    return;
  }
  const acts = list.reduce((n, p) => n + p.acts, 0);
  const people = list
    .map((p) => {
      const bits =
        esc(tn('play.acts', p.acts)) +
        (p.errors ? ` · <span class="bad">${esc(tn('play.errors', p.errors))}</span>` : '');
      const thumb = p.latest ? `<img src="/out/cockpit/play/${encodeURIComponent(p.session)}/latest.jpg?t=${p.latest}" alt="">` : '';
      return `<span class="pl${p.open ? ' open' : ''}">${thumb}<b>${esc(t(p.open ? 'play.open' : 'play.closed', { name: cap(p.actor) }))}</b><span>${bits}</span></span>`;
    })
    .join('');
  const html =
    `${people}<button class="btn pill" id="playReport" type="button"${acts ? '' : ' disabled'} data-tip="${esc(t('play.report_tip'))}">${icon('flag', 'sm')}${esc(t('play.report'))}</button>` +
    `<button class="btn icon ghost" id="playDiscard" type="button" aria-label="${esc(t('play.discard'))}" data-tip="${esc(t('play.discard'))}">${icon('x', 'sm')}</button>`;
  box.hidden = false;
  if (box.dataset.html === html) return;
  box.dataset.html = html;
  box.innerHTML = html;
}

// A STEP'S PHOTO WAITS FOR ITS PAGE TO SETTLE (worker.mjs, SETTLING): the
// calls its last action made answered, no «still loading» mark shown. One
// taken all the same, at the wait's end, says so: a badge in the list, a
// line under the photo with what was still going. A wait long enough to
// notice is said with the step's time.
const SETTLED_SAID_MS = 500;
const unsettled = (f) => Boolean(f?.settle && (f.settle.going?.length || f.settle.busy));
const settleBadge = (f) => (unsettled(f) ? `<i class="fc wait" title="${esc(t('ins.unsettled_short'))}">${icon('hourglass', 'sm')}</i>` : '');

function settleLine(f) {
  if (!unsettled(f)) return '';
  const s = f.settle;
  const what = [...(s.going ?? []).map((c) => quote(c)), ...(s.busy ? [t('ins.busy_shown', { sel: quote(s.busy) })] : [])];
  return `${icon('hourglass', 'sm')} ${esc(t('ins.unsettled', { d: fmtDur(s.ms), what: listOf(what) }))}`;
}

// THE PAGE CAME AGAIN WITHOUT THE TEST ASKING (worker.mjs, RELOADS): a
// development server after a file changed, or the app itself. No photo
// shows it: a badge in the list, and a line under the step's photo with
// when; one on a failed step says what that may mean.
const reloadBadge = (f) => (f.reloads?.length ? `<i class="fc wait" title="${esc(t('ins.reloaded_short'))}">${icon('rotate', 'sm')}</i>` : '');

function reloadLine(f) {
  const list = f.reloads ?? [];
  if (!list.length) return '';
  const when = listOf(list.map((r) => `${hhmmss(r.at)}${r.path ? ` (${r.path})` : ''}`));
  const text = `${t('ins.reloaded', { when })}${f.status === 'failed' ? ` ${t('ins.reloaded_failed')}` : ''}`;
  return `<span title="${esc(text)}">${icon('rotate', 'sm')} ${esc(text)}</span>`;
}

// A TOUCH SCREEN'S PAGE, PAINTED AS WITH A MOUSE (worker.mjs, wholePhoto): Chromium
// cannot photograph a page longer than its window with its touch screen, so
// what the app sizes for a finger shows smaller on the step's photo than on
// its actions'. Said under the photo, for a person reviewing sizes.
function touchLine(f) {
  if (!f.pointerFine) return '';
  return `<span title="${esc(t('ins.touch_photo_tip'))}">${icon('info', 'sm')} ${esc(t('ins.touch_photo'))}</span>`;
}

/** A step's badge in the inspector's list: the page said something went wrong there. */
const consoleBadge = (f) => (f.console?.length ? `<i class="fc con" title="${esc(t('ins.console', { n: f.console.length }))}">${icon('flag', 'sm')}${f.console.length}</i>` : '');

/** A step's page errors (its console's, what it threw), the first few. */
function consoleLine(f) {
  const list = f.console ?? [];
  if (!list.length) return '';
  const shown = list.slice(0, 2).map((c) => esc(c.text));
  return `${icon('flag', 'sm')} ${esc(t('ins.console', { n: list.length }))}: ${shown.join(' · ')}${list.length > 2 ? ' · …' : ''}`;
}

// CHANGES FROM AN EARLIER RUN (`replay --changes`, changes.mjs): each step
// compared with the same step of an earlier green run, made the same way
// (or the one a person picks). The strip under the run says with which and
// how much changed, and lets a person pick another; a changed step has an
// orange dot, its photo orange boxes on what changed, and a line under it.

/** The run on screen, from its newer copy: what only its own fetch brings
 *  (its changes, the runs it may be compared with) kept. */
const withExtras = (next, prev) => (prev && next && prev.id === next.id ? { ...next, changes: prev.changes, candidates: prev.candidates } : next);

/** What changed in a step or an action from the earlier run, or null. */
function changeOf(f) {
  const c = S.run?.changes;
  if (!c || !f) return null;
  if (isAction(f)) {
    for (const s of c.steps) for (const a of s.actions ?? []) if (a.seq === f.seq) return { ...s, action: a };
    return null;
  }
  return c.steps.find((s) => s.seq === f.seq && s.kind !== 'same') ?? null;
}

/** The line under a photo: what changed, in words. */
function changeLine(f) {
  const ch = changeOf(f);
  if (!ch) return '';
  const bits = [];
  const photo = (p) => {
    if (!p) return null;
    const boxes = p.regions.filter((r) => !r.gone).length;
    const out = p.regions.some((r) => r.gone);
    const said = [boxes && tn('changes.photo', boxes), out && t('changes.taken_out')].filter(Boolean).join(', ');
    return `${said}${p.moved ? ` (${t('changes.moved', { px: Math.abs(p.moved) })})` : ''}`;
  };
  if (ch.action) {
    if (ch.action.new) bits.push(t('changes.action_new'));
    if (ch.action.label) bits.push(t('changes.label', { was: ch.action.label.was, now: ch.action.label.now }));
    bits.push(photo(ch.action.photo));
  } else {
    if (ch.kind === 'new') bits.push(t('changes.step_new'));
    if (ch.status) bits.push(t('changes.status', { was: t(`run.${ch.status.was}`).toLowerCase(), now: t(`run.${ch.status.now}`).toLowerCase() }));
    bits.push(photo(ch.photo));
    const r = ch.requests;
    for (const x of r?.new ?? []) bits.push(t('changes.req_new', { what: x }));
    for (const x of r?.gone ?? []) bits.push(t('changes.req_gone', { what: x }));
    for (const x of r?.status ?? []) bits.push(t('changes.req_status', { what: x.what, was: x.was, now: x.now }));
    for (const x of r?.count ?? []) bits.push(t('changes.req_count', { what: x.what, was: x.was, now: x.now }));
    for (const x of ch.errors ?? []) bits.push(t('changes.error_new', { what: x }));
    if (ch.actionsGone) bits.push(tn('changes.actions_gone', ch.actionsGone));
  }
  const said = bits.filter(Boolean);
  return said.length ? `${icon('compare', 'sm')} ${esc(t('changes.from'))}: ${said.map(esc).join(' · ')}` : '';
}

/** A run as the strip names it: when, and what kind. */
const runName = (id) => {
  const x = (S.state?.runs ?? []).find((y) => y.id === id);
  if (x) return `${runWhen(x)} · ${kindLabel(x)}`;
  // A run the cockpit no longer keeps: its time, from its id (local time).
  const m = /^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/.exec(id ?? '');
  return m ? when(new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).toISOString()) : id;
};

function renderChanges() {
  const box = $('changesStrip');
  const r = S.run;
  const c = r?.changes ?? null;
  const cands = r?.candidates ?? [];
  const comparable = r && r.kind !== 'play' && !r.chaos && r.status !== 'running';
  const show = Boolean(c) || S.comparing === r?.id || (comparable && $('optChanges').checked && cands.length > 0);
  if (!show) {
    box.hidden = true;
    closeCmpPick();
    return;
  }
  box.hidden = false;
  const comparing = S.comparing === r?.id;
  // What changed, as a tag: green when nothing did; orange when something
  // did, and a click away from the first step that changed.
  const n = c ? c.summary.changed + c.summary.new + c.summary.gone + c.tests.onlyNow.length + c.tests.onlyThen.length : 0;
  const counts =
    [
      c?.summary.changed && tn('changes.n_changed', c.summary.changed),
      c?.summary.new && tn('changes.n_new', c.summary.new),
      c?.summary.gone && tn('changes.n_gone', c.summary.gone),
    ]
      .filter(Boolean)
      .join(' · ') || tn('changes.n_short', n);
  const first = firstChange();
  const tag = !c
    ? ''
    : !n
      ? `<span class="chip ok">${esc(t('changes.nothing'))}</span>`
      : first
        ? `<button class="chip chg-tag" id="chgGo" type="button" data-tip="${esc(t('changes.go'))}">${icon('eye', 'sm')}${esc(counts)}</button>`
        : `<span class="chip chg-tag">${esc(counts)}</span>`;
  const parts = { head: c ? t('changes.head', { run: runName(c.against) }) : t('changes.none_yet'), tag };
  if (renderChanges.parts?.head !== parts.head) $('chgHead').textContent = parts.head;
  if (renderChanges.parts?.tag !== parts.tag) $('chgCount').innerHTML = parts.tag;
  renderChanges.parts = parts;
  $('chgIcon').innerHTML ||= icon('compare', 'sm');
  $('chgBusy').hidden = !comparing;
  // The earlier run to compare with: the run picker's look, a list of the
  // green runs made the same way.
  $('cmpPicker').hidden = cands.length === 0;
  $('cmpBtn').disabled = comparing;
  const against = c ? (runsOf(S.suite).find((x) => x.id === c.against) ?? cands.find((x) => x.id === c.against)) : null;
  $('cmpFace').innerHTML = against
    ? `<span class="picker-name">${esc(runWhen(against))} · ${esc(kindLabel(against))}</span>`
    : `<span class="picker-name faint">${esc(t('changes.pick'))}</span>`;
  if (S.cmpPick.open) renderCmpPop();
}

/** The runs to compare with, as runs of the suite when the page has them (their tests, their time). */
const cmpRuns = () => (S.run?.candidates ?? []).map((x) => runsOf(S.suite).find((y) => y.id === x.id) ?? x);

/** The first step that changed and has a photo now, a new test's first one else: { actor, seq }, or null. */
function firstChange() {
  const c = S.run?.changes;
  for (const s of c?.steps ?? []) {
    if (s.kind === 'same' || s.seq === null || s.seq === undefined) continue;
    const f = S.frames.find((x) => x.seq === s.seq);
    if (f) return { actor: f.actor, seq: f.seq };
  }
  const f = S.frames.find((x) => !isSide(x) && c?.tests?.onlyNow.includes(x.test));
  return f ? { actor: f.actor, seq: f.seq } : null;
}

function renderCmpPop({ scroll = false } = {}) {
  const runs = cmpRuns();
  S.cmpPick.active = Math.max(0, Math.min(runs.length - 1, S.cmpPick.active));
  const now = S.run?.changes?.against;
  $('cmpPop').innerHTML = runs.map((x, i) => runOption(x, { active: i === S.cmpPick.active, selected: x.id === now, prefix: 'cmp-opt', ownChanges: false })).join('');
  const active = runs[S.cmpPick.active];
  $('cmpPop').setAttribute('aria-activedescendant', active ? `cmp-opt-${active.id}` : '');
  if (scroll) $('cmpPop').querySelector('.run-item.active')?.scrollIntoView({ block: 'nearest' });
}

function openCmpPick() {
  const runs = cmpRuns();
  if (!runs.length || $('cmpBtn').disabled) return;
  S.cmpPick.open = true;
  S.cmpPick.active = Math.max(0, runs.findIndex((x) => x.id === S.run?.changes?.against));
  $('cmpPop').hidden = false;
  $('cmpBtn').setAttribute('aria-expanded', 'true');
  renderCmpPop({ scroll: true });
  $('cmpPop').focus();
}

function closeCmpPick(refocus = false) {
  if (!S.cmpPick.open) return;
  S.cmpPick.open = false;
  $('cmpPop').hidden = true;
  $('cmpBtn').setAttribute('aria-expanded', 'false');
  if (refocus) $('cmpBtn').focus();
}

/** This run compared again, with the one picked (changes.mjs, through the cockpit). */
async function pickCmp(id) {
  closeCmpPick(true);
  if (!id || !S.run || id === S.run.changes?.against) return;
  S.comparing = S.run.id;
  renderChanges();
  await api(`/api/runs/${encodeURIComponent(S.run.id)}/changes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ against: id }),
  }).catch((err) => {
    S.comparing = null;
    banner(err.message, 'err');
    renderChanges();
  });
}

$('cmpChev').innerHTML = icon('down', 'sm');
$('cmpBtn').onclick = () => (S.cmpPick.open ? closeCmpPick() : openCmpPick());
$('cmpBtn').onkeydown = (e) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  openCmpPick();
};
$('cmpPop').onkeydown = (e) => {
  const runs = cmpRuns();
  if (e.key === 'ArrowDown') S.cmpPick.active = Math.min(runs.length - 1, S.cmpPick.active + 1);
  else if (e.key === 'ArrowUp') S.cmpPick.active = Math.max(0, S.cmpPick.active - 1);
  else if (e.key === 'Home') S.cmpPick.active = 0;
  else if (e.key === 'End') S.cmpPick.active = runs.length - 1;
  else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    return void pickCmp(runs[S.cmpPick.active]?.id);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    return closeCmpPick(true);
  } else if (e.key === 'Tab') return closeCmpPick();
  else return;
  e.preventDefault();
  renderCmpPop({ scroll: true });
};
$('cmpPop').addEventListener('click', (e) => {
  const item = e.target.closest('[data-run]');
  if (item) void pickCmp(item.dataset.run);
});
// The orange tag: the inspector at the first step that changed.
$('changesStrip').addEventListener('click', (e) => {
  if (!e.target.closest('#chgGo')) return;
  const first = firstChange();
  if (!first) return;
  openInspector(first.actor);
  insGo(insFrames().findIndex((f) => f.seq === first.seq));
});

$('plays').addEventListener('click', async (e) => {
  if (e.target.closest('#playDiscard')) {
    await api('/api/play/discard', { method: 'POST' }).catch((err) => banner(err.message, 'err'));
    return;
  }
  if (!e.target.closest('#playReport')) return;
  const d = $('playDialog');
  $('playNote').value = '';
  d.returnValue = '';
  d.showModal();
  $('playNote').focus();
  const answer = await new Promise((resolve) => d.addEventListener('close', () => resolve(d.returnValue), { once: true }));
  if (answer !== 'report') return;
  try {
    const res = await api('/api/play/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ suite: S.suite, note: $('playNote').value }),
    });
    await refreshState();
    await pickRun(res.run);
  } catch (err) {
    banner(err.message, 'err');
  }
});
// Ctrl+Enter makes the report; Enter alone is a new line of the note.
$('playNote').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    $('playDialog').close('report');
  }
});

$('races').addEventListener('click', (e) => {
  const round = e.target.closest('.rd[data-run]');
  if (round?.dataset.run && round.dataset.run !== S.run?.id) return void pickRun(round.dataset.run);
  const again = e.target.closest('.again[data-seed]');
  if (again) void act('replay', { chaos: false, chaosSeed: Number(again.dataset.seed) });
});

/** The tabs over a step's photo: the suite's own language, then each other one it was looked at in. */
function renderLangTabs(f) {
  const tabs = $('insLangs');
  const langs = S.ins && !S.ins.live && f && !isAction(f) ? (f.langs ?? []) : [];
  tabs.hidden = !langs.length;
  if (!langs.length) return;
  const base = ownLang(f);
  const shown = langOf(f)?.lang ?? base;
  const tab = (code, n, title) =>
    `<button class="lt${code === shown ? ' sel' : ''}" data-code="${esc(code)}" title="${esc(title)}" aria-pressed="${code === shown}">${esc(code.toUpperCase())}${n ? `<i>${n}</i>` : ''}</button>`;
  // Drawn again, its buttons are new ones: the focus, when it was on one,
  // goes to the tab now chosen, and the inspector's keys keep working.
  const focused = tabs.contains(document.activeElement);
  tabs.innerHTML =
    `<span class="lbl">${esc(t('ins.langs_label'))}</span>` +
    tab(base, (f.findings ?? []).filter((x) => x.kind === 'lang').length, `${langName(base)} · ${t('ins.lang_base')}`) +
    langs.map((l) => tab(l.lang, l.findings?.length ?? 0, langName(l.lang))).join('');
  if (focused) tabs.querySelector('.lt.sel')?.focus();
}

/** The next language of the step on screen, or back to the suite's own («I»). */
function cycleLang() {
  const f = insFrame();
  const codes = (f?.langs ?? []).map((l) => l.lang);
  if (!S.ins || S.ins.live || !codes.length) return;
  const at = codes.indexOf(langOf(f)?.lang ?? '');
  S.ins.lang = at + 1 < codes.length ? codes[at + 1] : null;
  renderInspector();
}

// WHAT A LOOK AT A STEP'S SCREEN FOUND: accessibility (`replay --a11y`,
// a11y.mjs) and the texts that do not fit a language (`--languages`). Each a
// box on the photo, numbered as in the list under it, each told once a run
// where it first showed. Another language's photo has its own.
const findingsOf = (f) => (f && !isAction(f) ? (langOf(f)?.findings ?? f.findings ?? []) : []);
// Every finding of a step, its other languages' too: for its badges.
const allFindings = (f) => (f && !isAction(f) ? [...(f.findings ?? []), ...(f.langs ?? []).flatMap((l) => l.findings ?? [])] : []);
// The role in the page's language («botó»), or as ARIA names it when it has no word of its own.
const roleWord = (role) => (t(`role.${role}`) === `role.${role}` ? role : t(`role.${role}`));
const findText = (x) =>
  x.kind === 'lang'
    ? `${t(`find.lang.${x.rule}`)}${x.text ? ` ${quote(x.text)}` : ''}`
    : `${cap(t(`find.a11y.${x.rule}`, { role: roleWord(x.role) }))}${x.name ? ` ${quote(x.name)}` : ''}`;
// A step's badges: its accessibility problems, and what does not fit its languages.
function findBadges(f) {
  const all = allFindings(f);
  const a = all.filter((x) => x.kind === 'a11y').length;
  const l = all.filter((x) => x.kind === 'lang').length;
  return (
    (a ? `<i class="fc" title="${esc(t('find.count', { n: a }))}">${icon('a11y', 'sm')}${a}</i>` : '') +
    (l ? `<i class="fc lang" title="${esc(t('find.lang_count', { n: l }))}">${icon('languages', 'sm')}${l}</i>` : '')
  );
}

function findsList(f) {
  const list = findingsOf(f);
  if (!list.length) return '';
  const items = list.map(
    (x, i) => `<span class="fd ${x.kind}" data-f="${i}"><span class="n">${i + 1}</span>${esc(findText(x))}${x.what ? ` <code>${esc(x.what)}</code>` : ''}</span>`,
  );
  const a11y = list.some((x) => x.kind === 'a11y');
  return `<span class="fk ${a11y ? 'a11y' : 'lang'}">${icon(a11y ? 'a11y' : 'languages', 'sm')}</span> ${items.join(' · ')}`;
}

function marksList(f) {
  const item = (m, i) => `<span class="n ${m.kind}">${esc(markNo(m, i))}</span>${esc(verbOf(m))} ${esc(quote(m.label))}`;
  // How long after the step's start each action came: the gaps between
  // them are where a slow screen shows.
  const at = (m) => {
    const d = sinceStep(f, m);
    return d ? ` <span class="at">${esc(d)}</span>` : '';
  };
  if (isAction(f)) return (f.marks ?? []).map((m, i) => `${item(m, i)}${at(m)}`).join(' · ');
  const { drawn, elsewhere } = marksOf(f);
  const parts = [
    ...actionsOf(f).flatMap((a) =>
      (a.marks ?? []).map((m) => ({ n: m.n ?? 0, html: `<button class="mk" data-seq="${a.seq}" title="${esc(t('mark.photo'))}">${item(m, 0)}</button>${at(m)}` })),
    ),
    ...drawn.map((m, i) => ({ n: m.n ?? 0, html: `${item(m, i)}${at(m)}` })),
    ...elsewhere.map((m) => ({ n: m.n ?? 0, html: `${esc(verbOf(m))} ${esc(quote(m.label))} ${esc(t('mark.elsewhere', { path: pathOf(m.url) }))}${at(m)}` })),
  ];
  return parts
    .sort((a, b) => a.n - b.n)
    .map((p) => p.html)
    .join(' · ');
}
// An action named under a step's photo opens its own.
$('insMarksList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-seq]');
  if (b) insGo(insFrames().findIndex((x) => x.seq === Number(b.dataset.seq)));
});

/** Once the photo has its size: the seen frame, the dots, and the view
 *  scrolled to where the person was looking (once per photo). */
function placeOnSheet(f) {
  const img = $('insImg');
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  if (!W || !H || !S.ins) return;
  // Never wider than the photo itself: a phone's page stands at its own
  // size in the middle, instead of stretched and blurred to the pane's width.
  $('insSheet').style.maxWidth = `${W}px`;
  const seen = $('insSeen');
  const vh = f.viewport?.height ?? H;
  // Another language's photo: where it was scrolled to, and no clicks (the
  // step's, drawn on its own photo).
  const lang = langOf(f);
  const sy = (lang ?? f).scroll?.y ?? 0;
  seen.hidden = H <= vh + 2;
  seen.style.top = `${(100 * sy) / H}%`;
  seen.style.height = `${(100 * Math.min(vh, H - sy)) / H}%`;
  const { drawn } = lang ? { drawn: [] } : marksOf(f);
  const layer = $('insMarks');
  layer.classList.toggle('off', !$('optMarks').checked);
  layer.innerHTML = drawn
    .map(
      (m, i) =>
        `<span class="pin ${m.kind}" style="left:${(100 * m.x) / W}%;top:${(100 * m.y) / H}%" title="${esc(m.label)}">${esc(markNo(m, i))}</span>`,
    )
    .join('');
  // What a look at its screen found: a box on each (a11y.mjs).
  const finds = $('insFinds');
  finds.classList.toggle('off', !$('optFinds').checked);
  finds.innerHTML = findingsOf(f)
    .map((x, i) => {
      if (!x.box) return '';
      const { x: bx, y: by, w, h } = x.box;
      const style = `left:${(100 * bx) / W}%;top:${(100 * by) / H}%;width:${(100 * Math.max(w, 8)) / W}%;height:${(100 * Math.max(h, 8)) / H}%`;
      return `<span class="find ${x.kind}" data-f="${i}" style="${style}" title="${esc(findText(x))}"><b>${i + 1}</b></span>`;
    })
    .join('');
  // What changed from the earlier run (changes.mjs), on the suite's own photo.
  if (!lang) {
    const ch = changeOf(f);
    const regions = (ch?.action ? ch.action.photo?.regions : ch?.photo?.regions) ?? [];
    finds.innerHTML += regions
      .map(
        (r) =>
          `<span class="find change${r.gone ? ' gone' : ''}" style="left:${(100 * r.x) / W}%;top:${(100 * r.y) / H}%;width:${(100 * Math.max(r.w, 8)) / W}%;height:${(100 * (r.gone ? r.h : Math.max(r.h, 8))) / H}%"${r.gone ? ` title="${esc(t('changes.taken_out'))}"` : ''}></span>`,
      )
      .join('');
  }
  if (S.ins.placed !== f.seq) {
    S.ins.placed = f.seq;
    const view = $('insView');
    view.scrollTop = Math.max(0, (sy / H) * img.clientHeight - 12);
  }
  renderTacks();
}

function stopPlay() {
  if (S.ins?.timer) {
    clearInterval(S.ins.timer);
    S.ins.timer = null;
  }
}

function togglePlay() {
  const ins = S.ins;
  if (!ins) return;
  if (ins.timer) {
    stopPlay();
    return renderInspector();
  }
  const n = insFrames().length;
  if (n < 2) return;
  letGo();
  if (ins.live) setLive(false);
  if (ins.idx >= n - 1) ins.idx = 0;
  ins.timer = setInterval(() => {
    if (!S.ins) return;
    if (S.ins.idx >= insFrames().length - 1) {
      stopPlay();
      return renderInspector();
    }
    S.ins.idx += 1;
    renderInspector();
  }, 1000);
  renderInspector();
}

function goLiveOrEnd() {
  if (!S.ins) return;
  letGo();
  stopPlay();
  if (isRunning()) setLive(true);
  else S.ins.idx = Math.max(0, insFrames().length - 1);
  S.ins.fresh = 0;
  renderInspector();
}

$('insSteps').addEventListener('click', (e) => {
  const lost = e.target.closest('[data-origin]');
  if (lost) return void openOrigin(lost.dataset.origin);
  if (e.target.closest('[data-live]') && S.ins && isRunning()) {
    letGo();
    setLive(true);
    return renderInspector();
  }
  const b = e.target.closest('[data-i]');
  if (b) insGo(Number(b.dataset.i));
});
$('insStrip').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (b) insGo(Number(b.dataset.i));
});
$('pFirst').onclick = () => insGo(0);
$('pPrev').onclick = () => insGo(S.ins.live ? insFrames().length - 1 : S.ins.idx - 1);
$('pNext').onclick = () => insGo(S.ins.idx + 1);
$('pLast').onclick = () => insGo(insFrames().length - 1);
$('pPlay').onclick = togglePlay;
$('pLive').onclick = goLiveOrEnd;
$('insClose').onclick = () => dlg.close();
$('insImg').onclick = (e) => {
  if (S.ins?.placing) return addNote(pagePoint(e.clientX, e.clientY));
  S.ins.zoom = !S.ins.zoom;
  $('insSheet').classList.toggle('zoom', S.ins.zoom);
};
$('insPlayAs').onclick = () => playAs(S.ins.actor);
$('insDownload').onclick = () => {
  const f = insFrames()[S.ins.idx];
  if (!f) return;
  const a = document.createElement('a');
  a.href = frameUrl(f);
  a.download = `${S.ins.actor}-${frameLabel(f) || f.seq}${isAction(f) ? `-${actionNo(f)}` : ''}.jpg`;
  a.click();
};
$('insTrace').onclick = () => {
  const f = insFrames()[S.ins.idx];
  const trace = f && S.run?.tests?.[f.test]?.trace;
  if (trace) window.open(`/trace/index.html?trace=${encodeURIComponent(`${location.origin}/out/${trace}`)}`, '_blank', 'noopener');
};
// The box under the photo, as text: each line whole, though cut on screen,
// and every error the page said, not only its first two.
$('insCopyInfo').onclick = async () => {
  const f = insFrame();
  if (!f) return;
  const plain = (el) => {
    const c = el.cloneNode(true);
    for (const n of c.querySelectorAll('.n')) n.append(' ');
    for (const svg of c.querySelectorAll('svg')) svg.remove();
    return c.textContent.replace(/\s+/g, ' ').trim();
  };
  const errors = isAction(f) ? [] : (f.console ?? []);
  const lines = ['insCap', 'insWhere', 'insMarksList', 'insFindsList', 'insHandOff', 'insSettle', 'insReload', 'insTouch', 'insConsole', 'insChangesLine'].flatMap((id) =>
    id !== 'insConsole' ? [plain($(id))] : errors.length ? [`${t('ins.console', { n: errors.length })}:`, ...errors.map((c) => `- ${c.text}`)] : [],
  );
  const btn = $('insCopyInfo');
  try {
    await navigator.clipboard.writeText(lines.filter(Boolean).join('\n'));
  } catch (e) {
    return banner(e.message, 'err');
  }
  btn.classList.add('done');
  btn.innerHTML = icon('check', 'sm');
  btn.dataset.tip = t('ins.copied');
  clearTimeout(btn.timer);
  btn.timer = setTimeout(() => {
    btn.classList.remove('done');
    btn.innerHTML = icon('copy', 'sm');
    btn.dataset.tip = t('ins.copy_info');
  }, 2000);
};
$('insCopy').onclick = async () => {
  const f = insFrames()[S.ins.idx];
  if (!f) return;
  const trace = S.run?.tests?.[f.test]?.trace;
  const md = [
    `### ${t('copy.title', { suite: S.run?.suite ?? '' })}`,
    `- ${t('copy.where')}: ${cap(f.actor)} · ${frameLabel(f) || f.step}`,
    `- ${t('copy.run')}: \`${S.run?.id}\``,
    `- ${t('copy.test')}: ${f.test}`,
    `- ${t('copy.step')}: ${f.step}`,
    `- ${t('copy.who')}: ${f.actor}, \`${pathOf(f.url)}\``,
    f.location ? `- ${t('copy.line')}: \`${S.state.paths.project}/${f.location}\`` : null,
    `- ${t('copy.photo')}: \`${S.state.paths.out}/${f.file}\``,
    trace ? `- ${t('copy.trace')}: \`${S.state.paths.out}/${trace}\`` : null,
    `- ${t('copy.error')}:`,
    '```',
    f.error ?? '',
    '```',
  ]
    .filter((l) => l !== null)
    .join('\n');
  await navigator.clipboard.writeText(md);
  withIcon($('insCopy'), 'check', t('ins.copied'));
  setTimeout(() => withIcon($('insCopy'), 'copy', t('ins.copy')), 2000);
};

dlg.addEventListener('keydown', (e) => {
  // With a modifier a key is the browser's: Ctrl+C copies, it does not hide the clicks.
  if (!S.ins || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, select, textarea')) return;
  const n = insFrames().length;
  const keys = {
    ArrowLeft: () => insGo(S.ins.live ? n - 2 : S.ins.idx - 1),
    ArrowRight: () => insGo(S.ins.idx + 1),
    Home: () => insGo(0),
    End: () => insGo(n - 1),
    ' ': togglePlay,
    l: goLiveOrEnd,
    L: goLiveOrEnd,
    c: toggleMarks,
    C: toggleMarks,
    n: startPlacing,
    N: startPlacing,
    i: cycleLang,
    I: cycleLang,
  };
  const fn = keys[e.key];
  if (fn) {
    e.preventDefault();
    fn();
  }
});

// ---------------------------------------------------------------- notes on the photos
//
// A NOTE is a tack on a photo and what it says (notes.mjs has the why). The
// tack comes from the inspector's bar: dragged onto the photo and dropped
// where the note goes, or a click on the bar and then one on the photo. It
// opens a post-it to write in, saved as it is typed. A tack is dragged to
// move it and clicked to open it again; the post-it goes wherever its bar is
// dragged, so it never hides what the note is about. A note left empty is
// not one: it goes when its post-it closes. After every change the photo is
// drawn again with its tacks and sent to the server: the copy an agent
// looks at to know which thing each note means.

const NOTE_SAVE_MS = 600;
const PINNED_MS = 900;
const DRAG_PX = 4;
// The tack in the page's pixels, the same on the page and on the copy: its
// needle ends at the note's point, and its head sits above that point, so
// it never covers what it points at.
const TACK = { head: 12, needle: 12 };

let saveTimer = null;
const saving = new Map(); // note id -> the save on its way
// Note id (a report's: `report:<run>`) -> what is typed in its reply box and
// not sent yet. Apart from the note: the server's copy of a note that comes
// while it is sent (another run's, a new object) would keep the words, and
// they would come back as unsent when the post-it opens again.
const replies = new Map();
const replyKey = (v, n) => (v === REPORT ? `report:${v.run()}` : n.id);
const pinnedJobs = new Map(); // `${run} ${seq}` -> { run, seq, timer }

const newNoteId = () => `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const written = (n) => Boolean(n.text.trim());
const kept = (n) => !n.draft && written(n);
// A note's state (notes.mjs): open; fixed and waiting for a person to look
// (verify); closed, resolved or dismissed, and kept on its photo as a
// record. The badges count what is still to deal with: open and verify.
const CLOSED_STATES = new Set(['resolved', 'dismissed']);
const closed = (n) => CLOSED_STATES.has(n.state);
const pending = (n) => kept(n) && !closed(n);
// A note closed is done with: its tack leaves the photo, so the rest are
// what is left to look at. Not at once: its post-it stays open with the
// state chosen, to take it back (reopen), and the tack goes when the
// post-it closes. The bar's «closed» button shows them again.
const onPhoto = (n) => !closed(n) || S.showClosed || n.id === S.note;
const STATE_ICON = { verify: 'eye', resolved: 'check', dismissed: 'ban' };
const stateWord = (s) => t(`note.state_${s ?? 'open'}`);
const notesOn = (seq) => S.notes.filter((n) => n.seq === seq);
const openNote = () => (S.note ? (S.notes.find((n) => n.id === S.note) ?? carriedOf(S.note)?.note ?? null) : null);
const insFrame = () => (S.ins && !S.ins.live ? (insFrames()[S.ins.idx] ?? null) : null);
const runPath = (...parts) => `/api/runs/${[S.run.id, ...parts].map((p) => encodeURIComponent(String(p))).join('/')}`;
const clampNum = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const noteCount = (n) => (n ? tn('note.count', n) : '');
// A tack's tooltip: enough of the note to know what it is about without
// opening it, whole when short; longer, cut at a word and «…».
const TIP_CHARS = 50;
function noteExcerpt(text) {
  const s = text.trim().replace(/\s+/g, ' ');
  if (s.length <= TIP_CHARS) return s;
  const cut = s.slice(0, TIP_CHARS);
  const word = cut.lastIndexOf(' ');
  return `${(word > TIP_CHARS * 0.6 ? cut.slice(0, word) : cut).replace(/[\s,.;:]+$/, '')}…`;
}
const pinBadge = (n) => (n ? `<i class="nt">${icon('pin', 'sm')}${n}</i>` : '');

// NOTES FROM EARLIER RUNS (notes.mjs, carriedInto): a note still to deal
// with, pinned on an earlier run of the suite, shown on the same photo of
// this one. It is not this run's: its tack has a style of its own (dashed,
// with a clock), its post-it says where it comes from and opens it there
// («where it was pinned», openOrigin), and what is said or done about it
// goes to its own run. A note closed from here leaves the photo as one of
// this run does (onPhoto), and stays among «closed» until the run is
// opened again.
const carriedOn = (seq) => S.carried.filter((c) => c.seq === seq);
const carriedOf = (id) => S.carried.find((c) => c.note.id === id) ?? null;
/** The open post-it's note when it is one from an earlier run: its entry. */
const carriedOpen = () => (S.note && !S.notes.some((n) => n.id === S.note) ? carriedOf(S.note) : null);
const oldBadge = (n) => (n ? `<i class="nt old">${icon('history', 'sm')}${n}</i>` : '');

/** Each note's number on its photo: 1, 2, 3 in the order they were pinned
 *  (notes.mjs numbers them the same way for the report). */
function noteNumbers() {
  const k = new Map();
  const out = new Map();
  for (const n of [...S.notes].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    k.set(n.seq, (k.get(n.seq) ?? 0) + 1);
    out.set(n.id, k.get(n.seq));
  }
  return out;
}

/** The point of the page under the pointer, or null off the photo (or off
 *  the part of it the view shows). `clamp`: the nearest point on it. */
function pagePoint(cx, cy, clamp = false) {
  const img = $('insImg');
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  if (!W || !H || $('insSheet').hidden) return null;
  const r = img.getBoundingClientRect();
  const v = $('insView').getBoundingClientRect();
  const box = { left: Math.max(r.left, v.left), top: Math.max(r.top, v.top), right: Math.min(r.right, v.right), bottom: Math.min(r.bottom, v.bottom) };
  if (clamp) {
    cx = clampNum(cx, box.left, box.right - 1);
    cy = clampNum(cy, box.top, box.bottom - 1);
  } else if (cx < box.left || cx >= box.right || cy < box.top || cy >= box.bottom) return null;
  return { x: Math.round(((cx - r.left) / r.width) * W), y: Math.round(((cy - r.top) / r.height) * H) };
}

function renderTacks() {
  const layer = $('insTacks');
  const f = insFrame();
  const img = $('insImg');
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  if (!f || !W || !H || img.getAttribute('src') !== frameUrl(f)) {
    layer.innerHTML = '';
    return;
  }
  const num = noteNumbers();
  renderClosedTool();
  layer.innerHTML = notesOn(f.seq)
    .filter(onPhoto)
    .map((n) => {
      const k = num.get(n.id);
      const st = n.state && STATE_ICON[n.state] ? n.state : null;
      const cls = ['tack', n.id === S.note ? 'open' : '', written(n) ? '' : 'draft', n.id === S.dropped ? 'fresh' : '', st ? `st-${st}` : ''].join(' ');
      // No tooltip on the tack whose post-it is open: it would only cover
      // the same words, beside them.
      const excerpt = noteExcerpt(n.text);
      const tip = written(n) && n.id !== S.note ? (st ? t('note.tip_state', { n: k, state: stateWord(st), text: excerpt }) : `${k}. ${excerpt}`) : '';
      const label = t('note.tack', { n: k }) + (st ? ` (${stateWord(st)})` : '');
      return `<button class="${cls}" data-note="${esc(n.id)}" style="left:${(100 * n.x) / W}%;top:${(100 * n.y) / H}%" aria-label="${esc(label)}"${tip ? ` data-tip="${esc(tip)}"` : ''}><b>${k}</b>${st ? `<i>${icon(STATE_ICON[st])}</i>` : ''}</button>`;
    })
    .join('');
  // Those of earlier runs: a clock for a number, and never dragged (their
  // point is their own run's).
  layer.innerHTML += carriedOn(f.seq)
    .filter((c) => onPhoto(c.note))
    .map((c) => {
      const n = c.note;
      const st = n.state && STATE_ICON[n.state] ? n.state : null;
      const cls = ['tack', 'old', n.id === S.note ? 'open' : '', st ? `st-${st}` : ''].join(' ');
      const tip = n.id !== S.note ? t('note.tip_old', { when: when(c.from.startedAt), text: noteExcerpt(n.text) }) : '';
      const x = clampNum(c.x, 0, W - 1);
      const y = clampNum(c.y, 0, H - 1);
      return `<button class="${cls}" data-carried="${esc(n.id)}" style="left:${(100 * x) / W}%;top:${(100 * y) / H}%" aria-label="${esc(t('note.tack_old'))}"${tip ? ` data-tip="${esc(tip)}"` : ''}><b>${icon('history')}</b>${st ? `<i>${icon(STATE_ICON[st])}</i>` : ''}</button>`;
    })
    .join('');
  S.dropped = null;
}

/** The bar's «closed» button: there only when the run has notes closed,
 *  its own or of earlier runs closed from here; pressed, their tacks show. */
function renderClosedTool() {
  const btn = $('insClosed');
  const n = S.notes.filter((x) => kept(x) && closed(x)).length + S.carried.filter((c) => closed(c.note)).length;
  btn.hidden = !n;
  if (!n) return;
  btn.setAttribute('aria-pressed', String(S.showClosed));
  withIcon(btn, S.showClosed ? 'eye' : 'eyeOff', tn('note.closed_n', n));
  btn.dataset.tip = t(S.showClosed ? 'note.closed_hide' : 'note.closed_show');
}
$('insClosed').onclick = () => {
  S.showClosed = !S.showClosed;
  hideTip();
  renderTacks();
};

/** Everything that counts the notes: the inspector's steps and strip, the
 *  cards, the run picker. */
function renderNoteCounts() {
  if (S.ins) renderInspector();
  renderCast();
  if (S.runPick.open) renderRunPop();
}

function addNote(p) {
  const f = insFrame();
  stopPlacing();
  if (!f || !p) return;
  const n = { id: newNoteId(), seq: f.seq, actor: f.actor, x: p.x, y: p.y, text: '', createdAt: new Date().toISOString(), updatedAt: null, draft: true };
  S.notes.push(n);
  S.dropped = n.id;
  renderTacks();
  openPostit(n);
}

function startPlacing() {
  if (S.ins?.live) return void holdLive();
  // Not on another language's photo: a note belongs to the step's own.
  if (!insFrame() || $('insTack').disabled) return;
  closePostit();
  // The note is for the photo shown now, not the one playing would bring.
  if (S.ins.timer) {
    stopPlay();
    renderInspector();
  }
  S.ins.placing = true;
  renderPlacing();
}

/**
 * The tack on the live view: the picture on screen is held as a photo of
 * the run (server.mjs, holdLive), the inspector stops on it, and the note is
 * placed there, on exactly what was seen, with the step going then. The
 * live view is one click away again (L).
 */
async function holdLive() {
  const actor = S.ins?.actor;
  if (!actor || !isRunning()) return;
  const r = await api(`/api/live/${encodeURIComponent(actor)}/hold`, { method: 'POST' }).catch(() => null);
  if (!r?.ok) return banner(t('ins.hold_failed'), 'err');
  // Its photo comes as the answer does, before or after it.
  for (let i = 0; i < 30 && !S.frames.some((f) => f.seq === r.seq); i++) await new Promise((ok) => setTimeout(ok, 100));
  if (S.ins?.actor !== actor) return;
  const at = insFrames().findIndex((f) => f.seq === r.seq);
  if (at === -1) return;
  setLive(false);
  S.ins.idx = at;
  renderInspector();
  startPlacing();
}

function stopPlacing() {
  if (S.ins) S.ins.placing = false;
  renderPlacing();
}

function renderPlacing() {
  const on = Boolean(S.ins?.placing);
  $('insSheet').classList.toggle('placing', on);
  $('insTack').setAttribute('aria-pressed', String(on));
  $('insHint').hidden = !on;
  $('insHint').textContent = on ? t('note.placing') : '';
}

// The tack on the bar: dragged, a new note where it is dropped; clicked, the
// next click on the photo places it.
$('insTack').addEventListener('pointerdown', (e) => {
  const tool = $('insTack');
  // On the live view, a click: the picture is held first (holdLive).
  if (e.button !== 0 || tool.disabled || S.ins?.live) return;
  const start = { x: e.clientX, y: e.clientY };
  let ghost = null;
  tool.setPointerCapture(e.pointerId);
  const move = (ev) => {
    if (!ghost && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < DRAG_PX) return;
    if (!ghost) {
      hideTip();
      stopPlacing();
      closePostit();
      ghost = document.createElement('div');
      ghost.className = 'tack ghost';
      ghost.innerHTML = `<b>${notesOn(insFrame()?.seq).length + 1}</b>`;
      dlg.querySelector('.ins').append(ghost);
    }
    ghost.style.left = `${ev.clientX}px`;
    ghost.style.top = `${ev.clientY}px`;
    ghost.classList.toggle('off', !pagePoint(ev.clientX, ev.clientY));
  };
  const end = (ev) => {
    tool.removeEventListener('pointermove', move);
    tool.removeEventListener('pointerup', end);
    tool.removeEventListener('pointercancel', end);
    if (ghost) {
      ghost.remove();
      if (ev.type === 'pointerup') addNote(pagePoint(ev.clientX, ev.clientY));
    } else if (ev.type === 'pointerup') {
      if (S.ins?.placing) stopPlacing();
      else startPlacing();
    }
  };
  tool.addEventListener('pointermove', move);
  tool.addEventListener('pointerup', end);
  tool.addEventListener('pointercancel', end);
});
// From the keyboard: a click with no pointer behind it.
$('insTack').addEventListener('click', (e) => {
  if (e.detail !== 0 && !S.ins?.live) return;
  if (S.ins?.placing) stopPlacing();
  else startPlacing();
});

// A tack on the photo: dragged, it moves; clicked, its post-it opens.
$('insTacks').addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.tack');
  const n = el && S.notes.find((x) => x.id === el.dataset.note);
  if (!n || e.button !== 0) return;
  e.preventDefault();
  hideTip();
  const img = $('insImg');
  const start = { x: e.clientX, y: e.clientY };
  // Where it was taken from, as the offset from its point: the tack moves
  // with the hand, and its point does not jump to where the pointer is.
  const r = el.getBoundingClientRect();
  const grab = { x: e.clientX - (r.left + r.width / 2), y: e.clientY - r.bottom };
  let moved = false;
  el.setPointerCapture(e.pointerId);
  const move = (ev) => {
    if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < DRAG_PX) return;
    moved = true;
    el.classList.add('dragging');
    const p = pagePoint(ev.clientX - grab.x, ev.clientY - grab.y, true);
    if (!p) return;
    n.x = p.x;
    n.y = p.y;
    el.style.left = `${(100 * p.x) / img.naturalWidth}%`;
    el.style.top = `${(100 * p.y) / img.naturalHeight}%`;
  };
  const end = (ev) => {
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', end);
    el.removeEventListener('pointercancel', end);
    el.classList.remove('dragging');
    if (moved) {
      if (!n.draft) void saveNote(n, { moved: true });
      if (S.note === n.id) $('postitText').focus();
    } else if (ev.type === 'pointerup') openPostit(n);
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
});
$('insTacks').addEventListener('click', (e) => {
  const el = e.target.closest('.tack');
  // One of an earlier run: opened by any click (it is never dragged).
  const c = el?.dataset.carried ? carriedOf(el.dataset.carried) : null;
  if (c) return openPostit(c.note);
  const n = el && e.detail === 0 && S.notes.find((x) => x.id === el.dataset.note);
  if (n) openPostit(n);
});

// The two post-its: the inspector's, on the photo on screen (a note of this
// run, or one of an earlier run that follows into it), and the one docked
// in «where it was pinned» (openOrigin), on the note's own photo. The same
// parts, each with its own ids (`postit…`, `opost…`), and the same ways to
// answer and close a note.
const POSTIT = {
  pre: 'postit',
  note: () => openNote(),
  run: () => carriedOpen()?.from.run ?? S.run?.id ?? null,
  fresh: () => S.postitFresh,
};
const ORIGIN = {
  pre: 'opost',
  note: () => originNote(),
  run: () => S.origin?.run ?? null,
  fresh: () => false,
};
// A report from «Play as» (play.mjs): its note, on the run on screen when
// that run is the report, answered and closed as a pinned one is.
const REPORT = {
  pre: 'rpost',
  note: () => reportNoteOf(S.run),
  run: () => (S.run?.kind === 'play' ? S.run.id : null),
  fresh: () => false,
};
const part = (v, name) => $(`${v.pre}${name}`);

function openPostit(n) {
  if (S.note && S.note !== n.id) closePostit();
  S.note = n.id;
  hideTip();
  // One of an earlier run: read here, changed where it was pinned.
  const c = carriedOpen();
  const k = c ? null : noteNumbers().get(n.id);
  if (c) $('postitN').innerHTML = icon('history', 'sm');
  else $('postitN').textContent = k;
  $('postitTitle').textContent = c ? t('note.title_old', { who: cap(n.actor) }) : t('note.title', { n: k, who: cap(n.actor) });
  $('postit').classList.toggle('old', Boolean(c));
  $('postitFrom').hidden = !c;
  if (c) {
    $('postitFromText').textContent = t('note.from_run', { when: when(c.from.startedAt) });
    $('postitFromWhere').textContent = $('postitFromWhere').title = `${c.from.test} › ${c.from.step}`;
  }
  // Its step under another title here (notes.mjs, renamedStep): said, so
  // whoever reads it knows the photo was matched by the step's number.
  $('postitRenamed').hidden = !c?.renamed;
  $('postitRenamed').textContent = c?.renamed ? t('note.renamed', { was: c.renamed.was }) : '';
  $('postitText').value = n.text;
  $('postitText').readOnly = Boolean(c);
  $('postitDel').hidden = Boolean(c);
  $('postitReply').value = replies.get(n.id) ?? '';
  failedOn(POSTIT, '');
  // A note being written for the first time: nothing to answer or close.
  S.postitFresh = Boolean(n.draft);
  renderPostit(n);
  $('postit').hidden = false;
  renderTacks();
  placePostit(n);
  (c ? $('postitOrigin') : $('postitText')).focus();
}

/** What a post-it shows of its note besides the words being typed: its
 *  state, its thread, and what can be said next. Drawn again when the
 *  server's notes change (another page, an agent). */
function renderPostit(n, v = POSTIT) {
  const st = n.state ?? null;
  part(v, '').classList.toggle('closed', closed(n));
  const chip = part(v, 'Chip');
  chip.hidden = !st;
  chip.className = `postit-chip st-${st ?? 'open'}`;
  chip.textContent = st ? stateWord(st) : '';
  const said = n.thread ?? [];
  const list = part(v, 'Thread');
  const was = list.childElementCount;
  list.hidden = !said.length;
  part(v, '').classList.toggle('threaded', said.length > 0);
  list.innerHTML = said
    .map((s) => {
      const who = s.by === 'page' ? t('note.by_you') : s.by;
      const chg = s.state ? `<span class="st st-${esc(s.state)}">${esc(stateWord(s.state))}</span>` : '';
      return `<li${s.by === 'page' ? '' : ' class="agent"'}><span class="said-by"><b>${esc(who)}</b><span>${esc(when(s.at))}</span>${chg}</span>${s.text ? `<p>${esc(s.text)}</p>` : ''}</li>`;
    })
    .join('');
  // Something new said: the newest in view.
  if (said.length !== was) list.scrollTop = list.scrollHeight;
  renderSay(n, v);
}

/** What can be said under the note, and when. Nothing while it is being
 *  written for the first time: there is nothing to answer, nor to close
 *  yet (shown there, it only got in the way). Its state's buttons once
 *  it is opened again, or as soon as somebody says something under it, even
 *  while it is open. The reply box only in a conversation, once somebody
 *  (an agent) has said something: a person adds to their own note by
 *  writing in it. Each state, its ways on: open, resolved or dismissed; to
 *  verify, resolved or «not yet» (open again, for the agent, with what is
 *  missing); closed, reopened. */
function renderSay(n, v = POSTIT) {
  const talk = Boolean(n.thread?.length);
  const st = n.state ?? 'open';
  // One of an earlier run is read here, not written in: the reply box is
  // its only way to say something, and «still there» says what this run
  // shows of it in one click.
  const old = v === POSTIT && Boolean(carriedOpen());
  part(v, 'Say').hidden = !written(n) || (v.fresh() && !talk);
  part(v, 'ReplyRow').hidden = !talk && !old;
  part(v, 'Resolve').hidden = closed(n);
  part(v, 'NotYet').hidden = st !== 'verify';
  part(v, 'Dismiss').hidden = st !== 'open';
  part(v, 'Reopen').hidden = !closed(n);
  const still = part(v, 'Still');
  if (still) still.hidden = !old || st !== 'open';
  const busy = Boolean(S.saying);
  for (const name of ['Resolve', 'NotYet', 'Dismiss', 'Reopen']) part(v, name).disabled = busy;
  if (still) still.disabled = busy;
  part(v, 'Send').disabled = busy || !part(v, 'Reply').value.trim();
}

/** Where the person left the post-it, else beside its tack without covering
 *  it: to its right, its left, below or above, the first with room. Always
 *  inside the inspector. */
function placePostit(n) {
  const box = $('postit');
  const d = dlg.getBoundingClientRect();
  const w = box.offsetWidth;
  const h = box.offsetHeight;
  let at = S.ins?.postitAt;
  if (!at) {
    const tack = $('insTacks').querySelector(`[data-note="${CSS.escape(n.id)}"], [data-carried="${CSS.escape(n.id)}"]`);
    const r = (tack ?? $('insView')).getBoundingClientRect();
    const gap = 14;
    const sides = [
      { left: r.right + gap, top: r.top - 8 },
      { left: r.left - gap - w, top: r.top - 8 },
      { left: r.left + r.width / 2 - w / 2, top: r.bottom + gap },
      { left: r.left + r.width / 2 - w / 2, top: r.top - gap - h },
    ];
    const fits = (s) => s.left >= d.left + 8 && s.left + w <= d.right - 8 && s.top + h <= d.bottom - 8 && s.top >= d.top + 8;
    const roomy = (s) => ({ ...s, top: clampNum(s.top, d.top + 8, d.bottom - h - 8) });
    // Beside it, the post-it may slide up or down; below or above, sideways.
    at =
      sides.slice(0, 2).map(roomy).find(fits) ??
      sides.slice(2).map((s) => ({ ...s, left: clampNum(s.left, d.left + 8, d.right - w - 8) })).find(fits) ??
      sides[r.top - d.top > d.bottom - r.bottom ? 3 : 2];
  }
  box.style.left = `${clampNum(at.left, d.left + 8, d.right - w - 8)}px`;
  box.style.top = `${clampNum(at.top, d.top + 8, d.bottom - h - 8)}px`;
}

function closePostit() {
  if (!S.note) return;
  const n = openNote();
  S.note = null;
  $('postit').hidden = true;
  clearTimeout(saveTimer);
  if (n && !written(n)) void dropNote(n);
  else if (n?.dirty) void saveNote(n);
  renderTacks();
}

/** A post-it says nothing about saving while saving works: a strip on
 *  every note was noise. Only a save that failed shows, in red. */
function failedOn(v, error) {
  part(v, 'State').hidden = !error;
  part(v, 'State').textContent = error ? t('note.failed', { error }) : '';
}

/** `moved`: its tack changed place, so the copy with the pins is drawn again
 *  (as it is for a note that comes); what a note says is not on the copy. */
async function saveNote(n, { moved = false } = {}) {
  if (!S.run || !written(n)) return;
  const body = JSON.stringify({ seq: n.seq, x: n.x, y: n.y, text: n.text });
  const first = n.draft;
  // On its way to the server: from now on, deleting it must reach there too.
  n.draft = false;
  n.dirty = false;
  const run = S.run.id;
  const p = api(runPath('notes', n.id), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body })
    .then((r) => {
      const saved = r.notes.find((x) => x.id === n.id);
      if (saved) Object.assign(n, { createdAt: saved.createdAt, updatedAt: saved.updatedAt });
      if (S.note === n.id) failedOn(POSTIT, '');
      if (S.run?.id === run && (first || moved)) schedulePinned(n.seq);
      if (first) renderNoteCounts();
    })
    .catch((e) => {
      n.dirty = true;
      if (S.note === n.id) failedOn(POSTIT, e.message);
      else banner(t('note.failed', { error: e.message }), 'err');
    })
    .finally(() => {
      if (saving.get(n.id) === p) saving.delete(n.id);
    });
  saving.set(n.id, p);
  await p;
}

/** A note gone: an empty one without asking, one that says something after
 *  the question (the post-it's bin). */
async function dropNote(n) {
  S.notes = S.notes.filter((x) => x.id !== n.id);
  if (S.note === n.id) {
    S.note = null;
    $('postit').hidden = true;
    clearTimeout(saveTimer);
  }
  renderNoteCounts();
  if (n.draft || !S.run) return;
  await saving.get(n.id)?.catch(() => {});
  try {
    await api(runPath('notes', n.id), { method: 'DELETE' });
    schedulePinned(n.seq);
  } catch (e) {
    banner(t('note.failed', { error: e.message }), 'err');
  }
}

/** The notes of the run on screen, as the server has them now (this page
 *  or another one changed them). The note being written keeps what is typed
 *  and where its tack is: the server's copy may be a keystroke behind. */
function mergeNotes(runId, notes) {
  const row = S.state?.runs?.find((r) => r.id === runId);
  if (row) {
    row.notes = notes.filter((n) => n.text.trim() && !closed(n)).length;
    const review = reviewTallyOf(notes);
    if (JSON.stringify(review) !== JSON.stringify(row.review ?? null)) {
      row.review = review;
      reviewMoved(row);
    }
  }
  if (S.run?.id !== runId) return S.runPick.open && renderRunPop();
  const counted = () =>
    S.notes
      .filter(pending)
      .map((n) => `${n.id}@${n.seq}`)
      .sort()
      .join();
  // What the copy of each photo draws: its tacks and where they are.
  const drawing = () => {
    const bySeq = new Map();
    for (const n of S.notes.filter(kept)) bySeq.set(n.seq, [...(bySeq.get(n.seq) ?? []), `${n.id}:${n.x}:${n.y}`]);
    return new Map([...bySeq].map(([seq, list]) => [seq, list.sort().join()]));
  };
  const before = counted();
  const drew = drawing();
  const mine = new Map(S.notes.map((n) => [n.id, n]));
  const next = notes.map((n) => {
    const m = mine.get(n.id);
    // Its state and thread are the server's alone (the page sends them as
    // a thread, never with the words): always as it has them.
    if (m && (m.dirty || saving.has(m.id))) return Object.assign(m, { createdAt: n.createdAt, updatedAt: n.updatedAt, state: n.state, thread: n.thread, draft: false });
    // The open post-it with nothing of its own on the way shows the
    // server's words: another page (or the API) changed them.
    if (n.id === S.note && $('postitText').value !== n.text) $('postitText').value = n.text;
    // Object.assign keeps a key the server no longer has: a note opened
    // again has no `state`.
    if (m && !n.state) delete m.state;
    return m ? Object.assign(m, n, { draft: false }) : n;
  });
  const ids = new Set(next.map((n) => n.id));
  const drafts = S.notes.filter((n) => n.draft && !ids.has(n.id));
  S.notes = [...next, ...drafts];
  if (S.note && !openNote()) {
    S.note = null;
    $('postit').hidden = true;
  } else if (S.note) renderPostit(openNote());
  // A change made elsewhere (another page, the API) left the server without
  // the copy of that photo (server.mjs): this page draws it again.
  const now = drawing();
  for (const seq of new Set([...drew.keys(), ...now.keys()])) if (drew.get(seq) !== now.get(seq)) schedulePinned(seq);
  // A note typed on or moved changes only its tack; the counts, only when
  // a note comes or goes.
  if (counted() !== before) renderNoteCounts();
  else renderTacks();
}

$('postitText').addEventListener('input', () => {
  const n = openNote();
  if (!n) return;
  n.text = $('postitText').value;
  n.dirty = true;
  renderSay(n);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (written(n)) void saveNote(n);
  }, NOTE_SAVE_MS);
});
$('postitText').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) closePostit();
});
$('postitClose').onclick = () => closePostit();

/**
 * Said under a post-it's note (notes.mjs, said): the words in its reply
 * box, a change of its state, or both (a note resolved with why), sent to
 * the run the note lives in. A note of this run goes to the server first if
 * it is not there yet: its thread goes with it.
 * @param {string | null} state
 * @param {typeof POSTIT} v
 * @param {string} [lead] said first, before the words in the reply box
 */
async function sayOnNote(state = null, v = POSTIT, lead = '') {
  const n = v.note();
  const run = v.run();
  const text = [lead, part(v, 'Reply').value.trim()].filter(Boolean).join('\n');
  if (!n || !run || !written(n) || S.saying || (!text && !state)) return;
  const key = replyKey(v, n);
  const path = v === REPORT ? `/api/runs/${encodeURIComponent(run)}/report/thread` : `/api/runs/${encodeURIComponent(run)}/notes/${encodeURIComponent(n.id)}/thread`;
  const same = () => v.note()?.id === n.id;
  S.saying = true;
  renderSay(n, v);
  try {
    if (v === POSTIT && S.notes.includes(n) && (n.draft || n.dirty)) {
      clearTimeout(saveTimer);
      await saveNote(n);
    }
    if (v === ORIGIN && S.origin?.dirty) await saveOrigin();
    await saving.get(n.id)?.catch(() => {});
    // Its save failed: the post-it says so, and the words stay to send again.
    if (n.draft || n.dirty || (v === ORIGIN && S.origin?.dirty)) return;
    const r = await api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, ...(state ? { state } : {}) }) });
    replies.delete(key);
    if (same()) part(v, 'Reply').value = '';
    failedOn(v, '');
    if (v === REPORT) reportChanged(run, r.play);
    else notesChanged(run, r.notes);
  } catch (e) {
    if (same()) failedOn(v, e.message);
    else banner(t('note.failed', { error: e.message }), 'err');
  } finally {
    S.saying = false;
    // Both: the inspector's post-it may show the same note, from a later run.
    for (const w of [POSTIT, ORIGIN, REPORT]) if (w.note()) renderSay(w.note(), w);
  }
}
for (const v of [POSTIT, ORIGIN, REPORT]) {
  // What is typed there stays with its note while its post-it is closed.
  part(v, 'Reply').addEventListener('input', () => {
    const n = v.note();
    if (!n) return;
    const typed = part(v, 'Reply').value;
    if (typed) replies.set(replyKey(v, n), typed);
    else replies.delete(replyKey(v, n));
    renderSay(n, v);
  });
  // Ctrl+Enter sends; Enter alone is a new line, as in the note.
  part(v, 'Reply').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void sayOnNote(null, v);
    }
  });
  part(v, 'Send').onclick = () => void sayOnNote(null, v);
  part(v, 'Resolve').onclick = () => void sayOnNote('resolved', v);
  part(v, 'NotYet').onclick = () => void sayOnNote('open', v);
  part(v, 'Dismiss').onclick = () => void sayOnNote('dismissed', v);
  part(v, 'Reopen').onclick = () => void sayOnNote('open', v);
}
// «Still there»: the run on screen shows it again, said under the note.
$('postitStill').onclick = () => {
  if (S.run) void sayOnNote(null, POSTIT, t('note.still_said', { when: when(S.run.startedAt) }));
};

/** A run's notes as the server has them now (this page, another one, an
 *  agent): the run on screen's own, those that follow from it into the run
 *  on screen, and the one open where it was pinned. */
function notesChanged(runId, notes) {
  mergeNotes(runId, notes);
  mergeCarried(runId, notes);
  mergeOrigin(runId, notes);
}

/** The notes of an earlier run changed: those that follow from it take the
 *  server's words and state; one deleted goes; one pinned there just now is
 *  looked for here. */
function mergeCarried(runId, notes) {
  if (!S.run || runId === S.run.id) return;
  const byId = new Map(notes.map((n) => [n.id, n]));
  const mine = (c) => c.from.run === runId;
  const before = S.carried.length + S.carriedMissing.length;
  S.carried = S.carried.filter((c) => !mine(c) || byId.has(c.note.id));
  S.carriedMissing = S.carriedMissing.filter((c) => !mine(c) || byId.has(c.note.id));
  let changed = S.carried.length + S.carriedMissing.length !== before;
  for (const c of [...S.carried, ...S.carriedMissing]) {
    if (!mine(c)) continue;
    const n = byId.get(c.note.id);
    if (n === c.note) continue;
    c.note = n;
    changed = true;
  }
  const known = new Set([...S.carried, ...S.carriedMissing].map((c) => c.note.id));
  if (runId < S.run.id && notes.some((n) => written(n) && !closed(n) && !known.has(n.id))) void loadCarried();
  if (changed) renderCarried();
}

/** The notes of earlier runs that follow into the run on screen, asked
 *  again (another run's notes changed, the inspector opened). One closed
 *  from here stays, closed, until the run is opened again: the bar's
 *  «closed» shows what the person did. */
async function loadCarried() {
  const id = S.run?.id;
  if (!id) return;
  const r = await api(`/api/runs/${encodeURIComponent(id)}/carried`).catch(() => null);
  if (!r || S.run?.id !== id) return;
  const fresh = new Set([...r.carried, ...r.missing].map((c) => c.note.id));
  const keep = (list) => list.filter((c) => closed(c.note) && !fresh.has(c.note.id));
  S.carried = [...r.carried, ...keep(S.carried)];
  S.carriedMissing = [...r.missing, ...keep(S.carriedMissing)];
  renderCarried();
}

function renderCarried() {
  if (S.note && !openNote()) closePostit();
  else if (carriedOpen()) {
    // Its words too: they are changed where it was pinned, never here.
    $('postitText').value = openNote().text;
    renderPostit(openNote());
  }
  renderNoteCounts();
  renderTacks();
}

// WHERE IT WAS PINNED: a note that follows from an earlier run, on its own
// photo of its own run, as it was pinned there: its tack as it was, among
// that photo's, and its post-it open beside it, to read it in the context it
// was written in, and to change, answer or close it there. A modal over the
// inspector: closing it is back to the run on screen.
const originNote = () => (S.origin ? (S.origin.notes.find((n) => n.id === S.origin.note) ?? null) : null);

async function openOrigin(id) {
  const c = carriedOf(id) ?? S.carriedMissing.find((m) => m.note.id === id);
  if (!c) return;
  let r;
  try {
    r = await api(`/api/runs/${encodeURIComponent(c.from.run)}`);
  } catch (e) {
    return banner(t('note.failed', { error: e.message }), 'err');
  }
  const frame = r.frames.find((f) => f.seq === c.from.seq);
  if (!frame) return banner(t('note.origin_gone'), 'err');
  S.origin = { run: c.from.run, startedAt: r.startedAt, frame, notes: r.notes ?? [], note: id, dirty: false, timer: null };
  $('originTitle').textContent = t('note.origin_title', { who: cap(frame.actor) });
  $('originWhere').textContent = `${when(r.startedAt)} · ${frame.test} › ${isAction(frame) ? `${frame.step} · ${actionNo(frame)}` : frame.step}`;
  $('opostReply').value = replies.get(id) ?? '';
  fillOrigin();
  const img = $('originImg');
  img.onload = () => {
    renderOriginTacks();
    // The note in view: the photo scrolled to it.
    const n = originNote();
    const view = $('originView');
    if (n && img.naturalHeight) view.scrollTop = Math.max(0, (n.y / img.naturalHeight) * img.clientHeight - view.clientHeight / 2);
  };
  img.src = frameUrl(frame);
  $('origin').showModal();
  $('opostText').focus();
}

/** Each note's number on the origin's photo, as there. */
function originNumbers() {
  const k = new Map();
  const out = new Map();
  for (const n of [...S.origin.notes].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    k.set(n.seq, (k.get(n.seq) ?? 0) + 1);
    out.set(n.id, k.get(n.seq));
  }
  return out;
}

function renderOriginTacks() {
  const o = S.origin;
  const img = $('originImg');
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  if (!o || !W || !H) return;
  const num = originNumbers();
  $('originTacks').innerHTML = o.notes
    .filter((n) => n.seq === o.frame.seq && written(n) && (!closed(n) || S.showClosed || n.id === o.note))
    .map((n) => {
      const k = num.get(n.id);
      const st = n.state && STATE_ICON[n.state] ? n.state : null;
      const cls = ['tack', n.id === o.note ? 'open' : '', st ? `st-${st}` : ''].join(' ');
      const tip = n.id !== o.note ? `${k}. ${noteExcerpt(n.text)}` : '';
      return `<button class="${cls}" data-onote="${esc(n.id)}" style="left:${(100 * n.x) / W}%;top:${(100 * n.y) / H}%" aria-label="${esc(t('note.tack', { n: k }))}"${tip ? ` data-tip="${esc(tip)}"` : ''}><b>${k}</b>${st ? `<i>${icon(STATE_ICON[st])}</i>` : ''}</button>`;
    })
    .join('');
}

/** The docked post-it, on the origin's note. */
function fillOrigin() {
  const n = originNote();
  if (!n) return closeOrigin();
  const k = originNumbers().get(n.id);
  $('opostN').textContent = k;
  $('opostTitle').textContent = t('note.title', { n: k, who: cap(n.actor) });
  if (!S.origin.dirty) $('opostText').value = n.text;
  failedOn(ORIGIN, '');
  renderPostit(n, ORIGIN);
}

/** The origin's note as typed there, saved where it lives. */
async function saveOrigin() {
  const o = S.origin;
  const n = originNote();
  if (!o || !n) return;
  clearTimeout(o.timer);
  const text = $('opostText').value;
  if (!text.trim()) return;
  o.dirty = false;
  try {
    const r = await api(`/api/runs/${encodeURIComponent(o.run)}/notes/${encodeURIComponent(n.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seq: n.seq, x: n.x, y: n.y, text }),
    });
    failedOn(ORIGIN, '');
    notesChanged(o.run, r.notes);
  } catch (e) {
    if (S.origin === o) {
      o.dirty = true;
      failedOn(ORIGIN, e.message);
    }
  }
}

/** The origin run's notes changed (from here, another page, an agent). */
function mergeOrigin(runId, notes) {
  const o = S.origin;
  if (!o || o.run !== runId) return;
  o.notes = notes;
  if (!originNote()) return closeOrigin();
  fillOrigin();
  renderOriginTacks();
}

function closeOrigin() {
  if ($('origin').open) $('origin').close();
}
$('origin').addEventListener('close', () => {
  const o = S.origin;
  if (o?.dirty) void saveOrigin();
  S.origin = null;
  $('originImg').removeAttribute('src');
  $('originTacks').innerHTML = '';
});
$('originClose').onclick = () => closeOrigin();
$('opostText').addEventListener('input', () => {
  const o = S.origin;
  if (!o) return;
  o.dirty = true;
  clearTimeout(o.timer);
  o.timer = setTimeout(() => void saveOrigin(), NOTE_SAVE_MS);
});
// Another note of that photo: its post-it, in place of this one.
$('originTacks').addEventListener('click', (e) => {
  const el = e.target.closest('[data-onote]');
  if (!el || !S.origin || el.dataset.onote === S.origin.note) return;
  if (S.origin.dirty) void saveOrigin();
  S.origin.note = el.dataset.onote;
  $('opostReply').value = replies.get(S.origin.note) ?? '';
  fillOrigin();
  renderOriginTacks();
});
$('opostDel').onclick = async () => {
  const o = S.origin;
  const n = originNote();
  if (!o || !n) return;
  if (!(await ask(t('note.delete_q', { n: originNumbers().get(n.id) }), t('note.delete_yes')))) return $('opostText').focus();
  try {
    const r = await api(`/api/runs/${encodeURIComponent(o.run)}/notes/${encodeURIComponent(n.id)}`, { method: 'DELETE' });
    closeOrigin();
    notesChanged(o.run, r.notes);
  } catch (e) {
    failedOn(ORIGIN, e.message);
  }
};
$('postitOrigin').onclick = () => {
  if (S.note) void openOrigin(S.note);
};

// A REPORT'S NOTE (play.mjs, notes.mjs reportNote): on the run on screen when
// it is a report from «Play as», the person's words on what went wrong, as
// a post-it of its own, with its state and thread.
function reportNoteOf(run) {
  if (run?.kind !== 'play') return null;
  const p = run.play ?? {};
  return { id: 'report', text: p.note || t('report.no_note'), ...(p.state ? { state: p.state } : {}), ...(p.thread?.length ? { thread: p.thread } : {}) };
}

function renderReport() {
  const n = REPORT.note();
  $('reportNote').hidden = !n;
  if (!n) return;
  $('rpostN').innerHTML = icon('flag', 'sm');
  $('rpostTitle').textContent = [t('kind.play'), listOf((S.run.play?.people ?? []).map(cap))].filter(Boolean).join(' · ');
  $('rpostText').textContent = n.text;
  // Its own reply box: what was typed for another report stays with it.
  const typed = replies.get(replyKey(REPORT, n)) ?? '';
  if ($('rpostReply').value !== typed) $('rpostReply').value = typed;
  renderPostit(n, REPORT);
}

/** A run's notes to review changed: the lists that show them. */
function reviewMoved(row) {
  if (row.suite === S.suite) renderSuitePanel();
  if (S.picker.open) renderPicker();
}

/** A report's note changed (this page, another one, an agent). */
function reportChanged(runId, play) {
  if (!play) return;
  const row = S.state?.runs?.find((r) => r.id === runId);
  if (row) {
    const was = row.play?.state;
    row.play = play;
    if (was !== play.state) reviewMoved(row);
  }
  if (S.run?.id !== runId) return;
  S.run.play = play;
  renderReport();
}
$('postitDel').onclick = async () => {
  const n = openNote();
  if (!n) return;
  if (written(n) && !(await ask(t('note.delete_q', { n: noteNumbers().get(n.id) }), t('note.delete_yes')))) return $('postitText').focus();
  void dropNote(n);
};

// The post-it goes wherever its bar is dragged, and stays there for the
// next note until the inspector closes.
$('postitHead').addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || e.target.closest('button')) return;
  const head = $('postitHead');
  const box = $('postit');
  const r = box.getBoundingClientRect();
  const off = { x: e.clientX - r.left, y: e.clientY - r.top };
  head.setPointerCapture(e.pointerId);
  box.classList.add('moving');
  const move = (ev) => {
    const d = dlg.getBoundingClientRect();
    const left = clampNum(ev.clientX - off.x, d.left + 8, d.right - r.width - 8);
    const top = clampNum(ev.clientY - off.y, d.top + 8, d.bottom - r.height - 8);
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
    if (S.ins) S.ins.postitAt = { left, top };
  };
  const end = () => {
    head.removeEventListener('pointermove', move);
    head.removeEventListener('pointerup', end);
    head.removeEventListener('pointercancel', end);
    box.classList.remove('moving');
  };
  head.addEventListener('pointermove', move);
  head.addEventListener('pointerup', end);
  head.addEventListener('pointercancel', end);
});

/** A question with two answers over whatever is open: true on yes. The
 *  safe answer has the focus. */
function ask(text, yes) {
  return choose(text, [
    { value: 'no', label: t('ask.cancel') },
    { value: 'yes', label: yes, kind: 'danger' },
  ]).then((v) => v === 'yes');
}

/** A question with several answers: the value of the one taken, or '' for
 *  Esc. `focus`: the answer Enter takes (the first by default). */
function choose(text, answers, focus = answers[0].value) {
  const d = $('ask');
  $('askText').textContent = text;
  $('askButtons').innerHTML = answers
    .map((a) => `<button class="btn${a.kind ? ` ${a.kind}` : ''}" value="${esc(a.value)}">${esc(a.label)}</button>`)
    .join('');
  d.returnValue = '';
  d.showModal();
  $('askButtons').querySelector(`[value="${CSS.escape(focus)}"]`)?.focus();
  return new Promise((resolve) => d.addEventListener('close', () => resolve(d.returnValue), { once: true }));
}

// THE COPY WITH THE PINS: the photo at its own size, each tack drawn as on
// the page, numbered as in the report. Drawn a moment after the last change
// to a photo's notes, and removed when the photo has none left.
function schedulePinned(seq) {
  if (!S.run) return;
  const key = `${S.run.id} ${seq}`;
  clearTimeout(pinnedJobs.get(key)?.timer);
  pinnedJobs.set(key, { run: S.run.id, seq, timer: setTimeout(() => void sendPinned(key), PINNED_MS) });
}

async function sendPinned(key) {
  const job = pinnedJobs.get(key);
  if (!job) return;
  pinnedJobs.delete(key);
  clearTimeout(job.timer);
  const f = S.run?.id === job.run ? S.frames.find((x) => x.seq === job.seq) : null;
  if (!f) return;
  const url = runPath('pinned', job.seq);
  const notes = notesOn(job.seq).filter(kept);
  if (!notes.length) {
    await fetch(url, { method: 'DELETE' }).catch(() => {});
    return;
  }
  const img = new Image();
  img.src = frameUrl(f);
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const g = canvas.getContext('2d');
  g.drawImage(img, 0, 0);
  const num = noteNumbers();
  for (const n of notes) drawTack(g, n.x, n.y, num.get(n.id));
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob }).catch(() => {});
}

function drawTack(g, x, y, k) {
  const cy = y - TACK.needle - TACK.head;
  g.lineCap = 'round';
  g.strokeStyle = '#1b1c22';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, cy);
  g.stroke();
  g.fillStyle = '#1b1c22';
  g.beginPath();
  g.arc(x, y, 2.5, 0, 2 * Math.PI);
  g.fill();
  // A white ring, so a tack shows on a dark page too.
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(x, cy, TACK.head + 2, 0, 2 * Math.PI);
  g.fill();
  g.fillStyle = '#fbbf24';
  g.beginPath();
  g.arc(x, cy, TACK.head, 0, 2 * Math.PI);
  g.fill();
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = '#1b1c22';
  g.font = `800 13px ${getComputedStyle(document.body).fontFamily}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(k), x, cy + 0.5);
}

/** What is still on its way (a note being typed, a copy being drawn), done
 *  before the report is written. */
async function flushNotes() {
  const n = openNote();
  if (n?.dirty && written(n)) {
    clearTimeout(saveTimer);
    await saveNote(n);
  }
  await Promise.all([...saving.values()].map((p) => p.catch(() => {})));
  await Promise.all([...pinnedJobs.keys()].map((k) => sendPinned(k).catch(() => {})));
}

// ---------------------------------------------------------------- log

function logLine(entry) {
  const box = $('logBox');
  const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 24;
  const div = document.createElement('div');
  if (entry.isError) div.className = 'e';
  else if (entry.text.startsWith('[cockpit]') || entry.text.startsWith('$ ')) div.className = 'c';
  div.textContent = `${hhmmss(entry.time)}  ${entry.text}`;
  box.appendChild(div);
  while (box.childElementCount > 3000) box.firstElementChild.remove();
  if (atBottom) box.scrollTop = box.scrollHeight;
}

$('logToggle').onclick = () => {
  const open = $('logToggle').getAttribute('aria-expanded') !== 'true';
  $('logToggle').setAttribute('aria-expanded', String(open));
  $('logBox').hidden = !open;
  fitCast();
  fitLog();
};

/** The log reaches down to the window's bottom edge when the page leaves
 *  room for it, and keeps its 220 px when it does not. Measured again when
 *  a panel above it changes height and when the window does. */
function fitLog() {
  const box = $('logBox');
  if (box.hidden) return;
  const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 24;
  const top = box.getBoundingClientRect().top + window.scrollY;
  // Under the box: its own margin (12), the panel's border (1) and the
  // body's padding (16). Floored: a fraction too many is a scrollbar.
  const room = Math.floor(document.documentElement.clientHeight - top - 12 - 1 - 16);
  box.style.height = `${Math.max(LOG_MIN, room)}px`;
  if (atBottom) box.scrollTop = box.scrollHeight;
}
const fitBoth = () => {
  fitCast();
  fitLog();
};
window.addEventListener('resize', fitBoth);
window.visualViewport?.addEventListener('resize', fitBoth);
if (typeof ResizeObserver !== 'undefined') {
  const above = new ResizeObserver(() => fitLog());
  for (const el of document.querySelectorAll('body > header, body > section:not(#log)')) above.observe(el);
  // What lies over the cards moves them: the panels above the table, and
  // the table's own head. Not the table itself, which the cards size.
  const overCards = new ResizeObserver(() => fitCast());
  for (const el of document.querySelectorAll('body > header, body > section:not(#log):not(.table), .table > .table-head, #tableNever')) overCards.observe(el);
  // The table's width too, however it changed: only its width, which the
  // cards do not move (their height would call this again for nothing).
  let tableWidth = 0;
  new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width);
    if (w === tableWidth) return;
    tableWidth = w;
    fitCast();
  }).observe(document.querySelector('.table'));
}
$('logErrors').onchange = (e) => $('logBox').classList.toggle('errors-only', e.target.checked);
$('logDownload').onclick = () => {
  const blob = new Blob([$('logBox').innerText], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${S.state?.project ?? 'qa-cockpit'}-${S.run?.id ?? 'log'}.txt`;
  a.click();
  URL.revokeObjectURL(a.href);
};

// ---------------------------------------------------------------- live updates

function renderAll() {
  renderHeader();
  renderStatus();
  renderTableHead();
  renderCast();
  if (S.ins) renderInspector();
  if (S.picker.open) renderPicker();
}

function connect() {
  const es = new EventSource('/api/events');
  // The browser retries a stream that broke on its own; one that it gave up
  // on (CLOSED) is opened again here, every few seconds, until it answers.
  es.onerror = () => {
    serverLost();
    if (es.readyState === EventSource.CLOSED) setTimeout(connect, OFFLINE_AFTER_MS);
  };
  es.addEventListener('hello', async (e) => {
    serverBack();
    S.state = JSON.parse(e.data);
    // This page's code is the cockpit's that served it: one restarted on a
    // newer version since is answered by an older page, which asks to be
    // reloaded (CritKeep's said to restart a cockpit already restarted).
    const first = pageVersion === null;
    pageVersion ??= S.state.version;
    pageBuild ??= S.state.build ?? null;
    // Older by its version, or, the same version, by its files (PAGE_BUILD).
    const older = (S.state.version && S.state.version !== pageVersion) || (S.state.build && pageBuild && S.state.build !== pageBuild);
    S.pageOld = older ? S.state.version : null;
    if (S.pageOld) reloadWhenQuiet();
    // The project's own words and language (the person's choice wins).
    setGlobals({ cli: S.state.cli, skill: S.state.paths?.skill });
    preferLang(S.state.language);
    document.title = `${S.state.name} · QA Cockpit`;
    // Reloaded by itself (reloadWhenQuiet): the suite and the run it showed.
    const was = first ? takeReloaded() : null;
    if (was && suiteOf(was.suite)) {
      S.suite = was.suite;
      if (was.run && (S.state.runs ?? []).some((r) => r.id === was.run)) S.viewRunId = was.run;
    }
    if (!S.suite || !suiteOf(S.suite)) S.suite = defaultSuite();
    const id = S.viewRunId ?? runsOf(S.suite)[0]?.id ?? null;
    await viewRun(id);
  });
  // A run deleted by hand, here or in another window of the cockpit.
  es.addEventListener('deleted', async (e) => {
    const { id } = JSON.parse(e.data);
    S.state.runs = (S.state.runs ?? []).filter((x) => x.id !== id);
    if (S.state.run?.id === id) S.state.run = null;
    if (S.run?.id === id) {
      if (S.ins) closeInspector();
      S.viewRunId = null;
      await viewRun(runsOf(S.suite)[0]?.id ?? null);
    }
    renderStatus();
    renderSuitePanel();
    if (S.runPick.open) renderRunPop();
  });
  // Tags changed (tags.mjs), here or by an agent through the cockpit.
  es.addEventListener('tags', (e) => {
    const x = JSON.parse(e.data);
    Object.assign(S.state, { suites: x.suites, tags: x.tags, tagsProblems: x.tagsProblems });
    renderSuitePanel();
    if (S.picker.open) renderPicker();
  });
  es.addEventListener('stack', (e) => {
    S.state.stack = JSON.parse(e.data);
    renderHeader();
  });
  es.addEventListener('lock', (e) => {
    S.state.lock = JSON.parse(e.data);
    renderHeader();
  });
  es.addEventListener('outdated', (e) => {
    S.state.outdated = JSON.parse(e.data).outdated;
    renderHeader();
  });
  es.addEventListener('desktop', (e) => {
    S.state.desktopWarning = JSON.parse(e.data).desktopWarning;
    renderHeader();
  });
  es.addEventListener('task', async (e) => {
    S.state.task = JSON.parse(e.data);
    void waveFavicon(Boolean(S.state.task));
    if (!S.state.task) {
      S.acting.clear();
      S.chase = false;
      // The run it followed is over (a group's, all of it: its suites share
      // one task): its pill goes, and the next run followed comes back here.
      S.follow = null;
    }
    await refreshState();
  });
  es.addEventListener('run', async (e) => {
    const r = JSON.parse(e.data);
    const isNew = !S.state.run || S.state.run.id !== r.id;
    // The cards say what a run does before its recording (noPhotosWhy).
    const said = (x) => (x ? `${x.id}|${partOf(x)}|${x.status}` : '');
    const before = said(S.run);
    S.state.run = r;
    // The picker's copy of it, fresh too (a round of a search names itself
    // after it began).
    const listed = S.state.runs?.findIndex((x) => x.id === r.id) ?? -1;
    if (listed !== -1) S.state.runs[listed] = { ...S.state.runs[listed], ...r, tally: undefined };
    if (isNew) {
      S.state.runs = (await api('/api/state')).runs;
      // A new run of another suite, or of this one while an older run is on
      // screen, is followed while nobody is using the page; else it only
      // lights the «is running» pill.
      // A group launched from this page is followed too, unless an
      // inspector or a note is open.
      const chasing = S.chase && !S.ins && !S.note;
      if (r.status === 'running' && (idle() || chasing) && suiteOf(r.suite) && (r.suite !== S.suite || S.viewRunId !== null)) {
        const from = S.follow && S.follow.suite === S.suite ? S.follow.from : S.suite;
        const who = S.state.task?.who ?? r.who ?? null;
        await pickSuite(r.suite, { followed: r.suite === from ? null : { from, suite: r.suite, who } });
      } else if (S.viewRunId === null && r.suite === S.suite) {
        S.run = r;
        S.frames = [];
        S.steps = [];
        S.notes = [];
        S.carried = [];
        S.carriedMissing = [];
        buildMoments();
        S.acting.clear();
        if (S.ins) closeInspector();
        void loadRunLog(r.id);
      }
    } else if (S.run && S.run.id === r.id) {
      S.run = withExtras(r, S.run);
    }
    renderStatus();
    renderTableHead();
    renderSuitePanel();
    if (said(S.run) !== before) renderCast();
    if (S.ins) renderInspector();
  });
  es.addEventListener('frame', (e) => {
    const f = JSON.parse(e.data);
    if (!S.run || !S.state.run || S.run.id !== S.state.run.id) return;
    S.frames.push(f);
    buildMoments();
    renderTableHead();
    renderCast();
    if (S.ins && S.ins.actor === f.actor) {
      if (S.ins.live) S.ins.idx = insFrames().length - 1;
      else S.ins.fresh += 1;
      renderInspector();
    }
  });
  es.addEventListener('report', (e) => {
    const r = JSON.parse(e.data);
    if (!S.run || !S.state.run || S.run.id !== S.state.run.id) return;
    keepStep(r);
    if (r.type === 'step:begin') {
      S.acting = new Set(r.actors);
      renderCast();
    } else if (r.type === 'test:end' || r.type === 'run:end') {
      S.acting.clear();
      renderCast();
    }
    if (S.ins) {
      if (/^(step|test):/.test(r.type ?? '')) renderInspector();
      else renderInsState();
    }
  });
  es.addEventListener('changes', async (e) => {
    const d = JSON.parse(e.data);
    S.comparing = d.comparing ? d.run : S.comparing === d.run ? null : S.comparing;
    if (!d.comparing && S.run?.id === d.run) {
      const r = await api(`/api/runs/${encodeURIComponent(d.run)}`).catch(() => null);
      if (r && S.run?.id === d.run) Object.assign(S.run, { changes: r.changes, candidates: r.candidates });
      await refreshState().catch(() => {});
    }
    renderChanges();
    if (S.ins) renderInspector();
  });
  es.addEventListener('plays', (e) => {
    if (!S.state) return;
    S.state.plays = JSON.parse(e.data);
    renderPlays();
  });
  // The run options changed: by this page, another, or an agent (options.mjs).
  es.addEventListener('options', (e) => {
    S.state.options = JSON.parse(e.data);
    if ($('opts').open) seeOptions();
    renderHeader();
    updateButtons();
  });
  es.addEventListener('watch', (e) => {
    S.state.watched = JSON.parse(e.data).actors;
    renderCast();
  });
  es.addEventListener('log', (e) => onLogLine(JSON.parse(e.data)));
  es.addEventListener('notes', (e) => {
    const d = JSON.parse(e.data);
    notesChanged(d.run, d.notes);
  });
  es.addEventListener('report', (e) => {
    const d = JSON.parse(e.data);
    reportChanged(d.run, d.play);
  });
}

async function refreshState() {
  S.state = await api('/api/state');
  const newest = runsOf(S.suite)[0]?.id ?? null;
  if (S.viewRunId === null && newest && S.run?.id !== newest) await viewRun(newest);
  else {
    if (S.run && S.state.run && S.run.id === S.state.run.id) S.run = withExtras(S.state.run, S.run);
    renderAll();
  }
}

function localStorageGet(k) {
  try {
    // The key before the package had its own name, kept so a choice survives.
    return localStorage.getItem(`qa-cockpit-${k}`) ?? localStorage.getItem(`ck-cockpit-${k}`);
  } catch {
    return null;
  }
}
function localStorageSet(k, v) {
  try {
    localStorage.setItem(`qa-cockpit-${k}`, v);
  } catch {
    // Private windows may refuse; the page works without it.
  }
}

// ---------------------------------------------------------------- wiring

/** Every label that carries an icon, in the current language. */
function labelButtons() {
  withIcon($('btnStop'), 'stop', t('btn.stop'));
  $('runMoreBtn').innerHTML = icon('down', 'sm');
  updateButtons();
  withIcon($('insCopy'), 'copy', t('ins.copy'));
  $('insCopyInfo').innerHTML = icon('copy', 'sm');
  $('insCopyInfo').setAttribute('aria-label', t('ins.copy_info'));
  $('insCopyInfo').dataset.tip = t('ins.copy_info');
  withIcon($('logToggle'), 'chevron', t('log.toggle'));
  // A note's ways on, under its reply box (sayOnNote): an icon each, its
  // name and what it does in its tooltip; with words, they did not fit a
  // post-it in every language. The same in «where it was pinned», and in a
  // report's note.
  for (const pre of ['postit', 'opost', 'rpost']) {
    for (const [name, ic, key] of [
      ['Resolve', 'check', 'resolve'],
      ['NotYet', 'alert', 'not_yet'],
      ['Dismiss', 'ban', 'dismiss'],
      ['Reopen', 'rotate', 'reopen'],
      ['Still', 'alert', 'still'],
    ]) {
      const b = $(`${pre}${name}`);
      if (!b) continue;
      b.innerHTML = icon(ic);
      b.setAttribute('aria-label', t(`note.${key}`));
      b.dataset.tipKind = 'named';
      b.dataset.tip = t(`note.${key}_tip`);
    }
    $(`${pre}Send`).setAttribute('aria-label', t('note.send'));
    $(`${pre}Send`).dataset.tip = t('note.send');
  }
  renderReport();
  withIcon($('postitOrigin'), 'external', t('note.see_origin'));
  withIcon($('logDownload'), 'download', t('log.download'));
  withIcon($('runReport'), 'fileText');
  $('runReport').setAttribute('aria-label', t('run.report'));
  $('runReport').dataset.tip = t('run.report');
  foldLabel();
  renderOffline();
}

// ---------------------------------------------------------------- the suite panel, folded

/** The panel folds to its title line, to give the table the room. It
 *  starts folded (what a suite is about is read once, its table every
 *  time), and a choice to unfold it is remembered. */
function foldLabel() {
  const folded = $('suitePanel').classList.contains('folded');
  const label = t(folded ? 'suite.unfold' : 'suite.fold');
  $('suiteFold').setAttribute('aria-expanded', String(!folded));
  $('suiteFold').setAttribute('aria-label', label);
}
$('suiteFold').innerHTML = icon('down');
// A chip of notes to review: the first such note (openReview).
$('suiteStatus').addEventListener('click', (e) => {
  const b = e.target.closest('[data-review]');
  if (b) void openReview(b.dataset.review);
});
// A key of its own: the one before (`suiteFolded`) kept an unfolded panel
// of when that was the default.
$('suitePanel').classList.toggle('folded', localStorageGet('suiteOpen') !== '1');
$('suiteFold').onclick = () => {
  const folded = !$('suitePanel').classList.contains('folded');
  $('suitePanel').classList.toggle('folded', folded);
  localStorageSet('suiteOpen', folded ? '0' : '1');
  foldLabel();
  cutSummary();
};

/** The summary cut to two lines says so, and a click reads it whole. */
function cutSummary() {
  const el = $('suiteSummary');
  const open = el.classList.contains('open');
  const cut = open || el.scrollHeight > el.clientHeight + 1;
  el.classList.toggle('cut', cut);
  if (cut) el.dataset.tip = t(open ? 'suite.read_less' : 'suite.read_all');
  else delete el.dataset.tip;
}
$('suiteSummary').onclick = () => {
  const el = $('suiteSummary');
  if (!el.classList.contains('cut')) return;
  el.classList.toggle('open');
  cutSummary();
};
window.addEventListener('resize', cutSummary);

// ---------------------------------------------------------------- the server, gone

/** The cockpit's own server can stop under the page: an update of the app
 *  that started it ends it too. A page cannot start a program, so it says
 *  how, with the exact command, and goes away by itself when the server
 *  answers again. A blink (a restart) does not show it: only three seconds
 *  without the server. */
const OFFLINE_AFTER_MS = 3000;
let offlineTimer = null;
function renderOffline() {
  const dir = S.state?.projectDir;
  const cmd = `${S.state?.cli ?? 'npx qa-cockpit'} cockpit --no-open`;
  $('offlineIcon').innerHTML = icon('alert', 'lg');
  $('offlineTitle').textContent = t('offline.title');
  $('offlineLead').textContent = t('offline.lead');
  $('offlineCmd').textContent = dir ? `cd "${dir}"; ${cmd}` : cmd;
  $('offlineAfter').textContent = t('offline.after');
  if (!$('offlineCopy').dataset.copied) withIcon($('offlineCopy'), 'copy', t('todo.copy'));
  $('offlineClose').innerHTML = icon('x');
  $('offlineClose').setAttribute('aria-label', t('banner.hide'));
}
function serverLost() {
  if (offlineTimer || !$('offline').hidden || $('offline').dataset.dismissed) return;
  offlineTimer = setTimeout(() => {
    offlineTimer = null;
    renderOffline();
    $('offline').hidden = false;
  }, OFFLINE_AFTER_MS);
}
function serverBack() {
  clearTimeout(offlineTimer);
  offlineTimer = null;
  $('offline').hidden = true;
  delete $('offline').dataset.dismissed;
}
$('offlineClose').onclick = () => {
  $('offline').hidden = true;
  $('offline').dataset.dismissed = '1';
};
$('offlineCopy').onclick = async () => {
  const btn = $('offlineCopy');
  await navigator.clipboard.writeText($('offlineCmd').textContent);
  btn.dataset.copied = '1';
  withIcon(btn, 'check', t('todo.copied'));
  setTimeout(() => {
    delete btn.dataset.copied;
    withIcon(btn, 'copy', t('todo.copy'));
  }, 2000);
};

$('opts').querySelector('summary').innerHTML = icon('sliders');
// A MENU AS TALL AS THE ROOM UNDER IT, its options scrolled inside when
// they are more: the run's options grow with each look.
function fitMenu(details) {
  const menu = details.querySelector('.menu');
  if (!details.open || !menu) return;
  menu.style.maxHeight = `${Math.max(160, Math.floor(innerHeight - menu.getBoundingClientRect().top - 12))}px`;
}
for (const id of ['opts', 'lang', 'runMore']) $(id).addEventListener('toggle', () => fitMenu($(id)));
addEventListener('resize', () => ['opts', 'lang', 'runMore'].forEach((id) => fitMenu($(id))));
$('pickerChev').innerHTML = icon('down', 'sm');
for (const [id, name] of [
  ['tFirst', 'first'],
  ['tPrev', 'prev'],
  ['tNext', 'next'],
  ['tLast', 'last'],
  ['pFirst', 'first'],
  ['pPrev', 'prev'],
  ['pNext', 'next'],
  ['pLast', 'last'],
  ['insTack', 'pin'],
  ['postitDel', 'trash'],
  ['postitSend', 'send'],
  ['opostSend', 'send'],
  ['rpostSend', 'send'],
  ['opostDel', 'trash'],
  ['originClose', 'x'],
  ['postitClose', 'x'],
  ['insTrace', 'route'],
  ['insDownload', 'download'],
  ['insClose', 'x'],
]) {
  withIcon($(id), name);
}
applyI18n();
labelButtons();

renderLang();

// A RUN WHILE SOMEBODY PLAYS BY HAND: a window of «Play as» is that
// person's saved session, the one the run would sign them in with, and a
// reset or a setup clears it under the window. Asked first (the other way
// round, «Play as» is off while a run plays the person).
async function playersAgree(action) {
  const cast = action === 'reset' ? null : (suiteOf(S.suite)?.cast ?? []);
  const names = (S.state?.plays ?? []).filter((p) => p.open && (!cast || cast.includes(p.actor))).map((p) => cap(p.actor));
  return !names.length || ask(t('play.busy_run', { names: listOf(names) }), t('play.run_anyway'));
}

/** A run of the suite, the main button's or one under its arrow. */
async function startRun(action) {
  if (action === 'replay') return replayAsked();
  if (await playersAgree(action)) void act(action);
}
$('btnRun').onclick = () => {
  if (S.plan) void startRun(S.plan.action);
};
$('runMenu').addEventListener('click', (e) => {
  const item = e.target.closest('[data-way]');
  if (!item || item.disabled) return;
  $('runMore').open = false;
  void startRun(item.dataset.way);
});

// A REPLAY NEEDS ITS SUITE'S SETUP just before it (stackdata.mjs). When the
// stack's data is something else, the page asks, and a Full run (reset,
// setup, recording) is the answer Enter takes.
async function replayAsked() {
  // What the data is now: somebody may have played by hand since.
  await refreshState().catch(() => {});
  if (!(await playersAgree('replay'))) return;
  const s = suiteOf(S.suite);
  // A search for races starts each round from fresh data by itself.
  const why = s?.setup && !$('optChaos').checked ? staleWhy(s.name) : null;
  if (why) {
    const pick = await choose(
      t('replay.stale', { suite: s.title, why }),
      [
        { value: 'cancel', label: t('ask.cancel') },
        { value: 'replay', label: t('replay.anyway') },
        { value: 'full', label: t('btn.full'), kind: 'primary' },
      ],
      'full',
    );
    if (pick === 'full') return void act('full');
    if (pick !== 'replay') return;
  }
  void act('replay');
}

/** Why a replay of the suite would not find its setup's data, in words; null
 *  when it would, or when nothing is known. The rules of stackdata.mjs's
 *  staleFor. */
function staleWhy(suite) {
  const d = S.state?.data;
  if (!d?.state || (d.state === 'setup' && d.suite === suite)) return null;
  const code = d.state === 'spent' || d.state === 'played' ? d.state : d.state === 'setup' ? 'other_setup' : d.state === 'setting-up' ? 'setup_unfinished' : 'reset';
  return t(`data.${code}`, { suite: suiteOf(d.suite)?.title ?? d.suite ?? '', who: cap(d.who ?? ''), when: when(d.at) });
}
$('btnStop').onclick = () => act('stop');
$('elsewhere').onclick = () => S.state?.task?.suite && pickSuite(S.state.task.suite);

// A RUN THAT BEGINS ELSEWHERE (an agent's from a terminal, a group's next
// suite) is followed by itself while nobody is using the page: a minute
// without a hand on it, and nothing open over it (an inspector, a note, a
// menu, a dialog). Followed, the page says so and offers the way back.
const IDLE_MS = 60_000;
let lastHand = 0;
for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) {
  addEventListener(type, () => (lastHand = Date.now()), { capture: true, passive: true });
}
function idle(ms = IDLE_MS) {
  const open = S.ins || S.note || S.picker.open || S.runPick.open || S.cmpPick.open || document.querySelector('dialog[open], details[open]');
  return !open && (document.hidden || Date.now() - lastHand >= ms);
}

// A PAGE OLDER THAN THE COCKPIT THAT ANSWERS IT (restarted on a newer
// version, or on other page files): it reloads by itself as soon as nobody
// is using it (a few seconds without a hand, nothing open), at the same
// suite and run; its banner says so, with a button to do it now. A page
// from before 0.10.0 keeps its banner until F5.
const QUIET_MS = 10_000;
const RELOADED = 'qa-cockpit-reloaded';
function reloadNow() {
  clearInterval(reloadWhenQuiet.timer);
  try {
    sessionStorage.setItem(RELOADED, JSON.stringify({ suite: S.suite, run: S.viewRunId }));
  } catch {
    // Without it, the page comes back at the suite kept and its newest run.
  }
  location.reload();
}
function reloadWhenQuiet() {
  if (reloadWhenQuiet.timer) return;
  const now = () => {
    if (S.pageOld && idle(QUIET_MS)) reloadNow();
  };
  reloadWhenQuiet.timer = setInterval(now, 2_000);
  now();
}
function takeReloaded() {
  try {
    const was = JSON.parse(sessionStorage.getItem(RELOADED) ?? 'null');
    sessionStorage.removeItem(RELOADED);
    return was;
  } catch {
    return null;
  }
}

/** The pill of a run followed by itself: who ran it, and the way back. Not
 *  the suite it shows: the page is on it, its title right above. */
function renderFollow() {
  const f = S.follow;
  const pill = $('followBack');
  const from = f && f.suite === S.suite && f.from !== S.suite ? suiteOf(f.from) : null;
  pill.hidden = !from;
  if (!from) return;
  // «terminal»: a shell with no agent known above it (lock.mjs, whoAmI), nobody to name.
  const who = f.who && f.who !== 'terminal' ? f.who : null;
  withIcon(pill, 'radio', who ? `${t('follow.by', { who })} · ${t('follow.back', { suite: from.title })}` : t('follow.back_to', { suite: from.title }));
  pill.dataset.tip = t('follow.tip');
}
$('followBack').onclick = () => S.follow && pickSuite(S.follow.from);

function toggleMarks() {
  $('optMarks').checked = !$('optMarks').checked;
  $('optMarks').onchange();
}
$('optMarks').checked = localStorageGet('optMarks') !== '0';
$('optMarks').onchange = () => {
  localStorageSet('optMarks', $('optMarks').checked ? '1' : '0');
  $('insMarks').classList.toggle('off', !$('optMarks').checked);
};
for (const [key, id] of Object.entries(OPTION_BOXES)) $(id).onchange = () => void setOptions({ [key]: $(id).checked });
$('optChaos').addEventListener('change', renderChaosPicks);
$('optChanges').addEventListener('change', () => renderChanges());
$('optChaosN').addEventListener('change', () => void setOptions({ chaosRounds: Number($('optChaosN').value) }));
renderChaosPicks();
$('optLangs').addEventListener('change', renderLangPicks);
$('optLangsList').addEventListener('click', (e) => {
  if (e.target.closest('#optLangsBtn')) foldLangPicks();
});
$('optLangsList').addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !S.langsOpen) return;
  e.preventDefault();
  e.stopPropagation();
  foldLangPicks(false);
  $('optLangsBtn').focus();
});
// The options closed, the languages fold with them. Opened, what somebody
// else changed in them is seen: said at their top, its options marked.
$('opts').addEventListener('toggle', () => {
  if (!$('opts').open && S.langsOpen) foldLangPicks(false);
  if ($('opts').open) seeOptions();
  else S.optionsNews = null;
  renderOptionsNews();
});
$('optLangsList').addEventListener('change', () => {
  void setOptions({ languageList: [...$('optLangsList').querySelectorAll('input:checked:not(:disabled)')].map((i) => i.value) });
});
$('optFinds').checked = localStorageGet('optFinds') !== '0';
$('optFinds').onchange = () => {
  localStorageSet('optFinds', $('optFinds').checked ? '1' : '0');
  $('insFinds').classList.toggle('off', !$('optFinds').checked);
};
// A language's tab over the photo shows the step's screen in it.
$('insLangs').addEventListener('click', (e) => {
  const code = e.target.closest('[data-code]')?.dataset.code;
  if (!code || !S.ins) return;
  S.ins.lang = code === ownLang(insFrame()) ? null : code;
  renderInspector();
});
// A finding named under the photo lights its box on it.
for (const [type, on] of [['mouseover', true], ['mouseout', false]]) {
  $('insFindsList').addEventListener(type, (e) => {
    const i = e.target.closest('[data-f]')?.dataset.f;
    if (i !== undefined) $('insFinds').querySelector(`[data-f="${i}"]`)?.classList.toggle('hl', on);
  });
}
$('tRange').oninput = (e) => tableGo(Number(e.target.value));
$('tFirst').onclick = () => tableGo(0);
$('tPrev').onclick = () => tableGo(S.table.idx - 1);
$('tNext').onclick = () => tableGo(S.table.idx + 1);
$('tLast').onclick = () => {
  S.table.live = true;
  renderTableHead();
  renderCast();
};
$('tLive').onclick = $('tLast').onclick;
document.addEventListener('keydown', (e) => {
  if (dlg.open || S.picker.open || S.runPick.open || S.cmpPick.open || e.target.closest('input, select, textarea, button, summary')) return;
  if (e.key === 'ArrowLeft') tableGo(S.table.idx - 1);
  else if (e.key === 'ArrowRight') tableGo(S.table.idx + 1);
});

setInterval(tickElapsed, 1000);
void inlineLogo().catch(() => {});
connect();
