/**
 * Loads the new version of a page that a release broke while somebody was visiting.
 *
 * A browser may reuse its copy of a page and of the page's entry script (main.js, vocal.js, review.js)
 * for 10 minutes. After a release, an old entry script still asks for hashed files that are gone, and an
 * old page can meet a new entry script, or the other way round. Pressing reload in Chrome or Safari does
 * not help: it runs the same old copy again.
 *
 * So when a script fails to load or throws an error, compare the browser's copies with the server's.
 * Only if they differ, replace the old copies and reload, at most once for each release.
 *
 * vite.config.js puts this function in every built page, ahead of the page's own scripts, with a name
 * for the release. It is copied as text, so it cannot use anything outside itself.
 */
export function repairAfterRelease(release) {
  const read = async (url, cache) => {
    const response = await fetch(url, { cache });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  };

  // Reloading while the visitor is leaving the page would cancel their click.
  let leaving = false;
  addEventListener('beforeunload', () => { leaving = true; });
  addEventListener('click', ({ target }) => { if (target.closest?.('a[href]')) leaving = true; }, true);

  const repair = async () => {
    const script = document.querySelector('script[type=module]').src;
    // 'no-store' keeps the browser's copy, which still works offline or while the server has a fault.
    const oldScript = await read(script, 'force-cache') !== await read(script, 'no-store');
    if (!oldScript && (await read(location.pathname, 'no-store')).includes(release)) return;
    await read(script, 'reload'); // Replaces the browser's copy, for the next visit too.
    if (leaving || history.state === release) return;
    history.replaceState(release, '');
    location.reload(); // This asks the server for the page itself.
  };
  const tryRepair = () => repair().catch(() => {}); // Without the server's copies, leave the page as it is.

  let threw = false;
  addEventListener('error', ({ target }) => {
    if (target.type === 'module') tryRepair();
    if (target !== window || threw) return;
    threw = true; // One look at the server is enough for a page with an error of its own.
    tryRepair();
  }, true);
  addEventListener('vite:preloadError', tryRepair, { once: true }); // A file imported after the page started.
}
