// A front served by a development server (Vite, Next.js, webpack) sends its
// code as hundreds of modules, each a request of its own. A look at the
// network (network/report.mjs) and a search for races (chaos.mjs) both say
// so: there, a page waits on its code arriving, which a built front, served
// at the same address, does not.

/** The development server a request's address says the front comes from, or null. */
export function devServerOfUrl(url) {
  const u = String(url ?? '');
  if (/\/@vite\/client|\/@react-refresh/.test(u)) return 'Vite';
  if (/\/_next\/webpack-hmr|\/_next\/static\/development\//.test(u)) return 'Next.js';
  if (/\/__webpack_hmr|\/webpack-dev-server|\/sockjs-node\//.test(u)) return 'webpack';
  return null;
}
