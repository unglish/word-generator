/**
 * Loads the new version of a page that a release broke while somebody was visiting.
 *
 * A release deletes the hashed files of the one before it. A browser may reuse its copy of a page's
 * entry script (main.js, vocal.js, review.js) for 10 minutes, and an old copy still asks for the
 * deleted files. Pressing reload in Chrome or Safari does not help: it runs the same old copy again.
 *
 * So when a script fails to load, compare the browser's copy of the entry script with the server's.
 * Only if they differ, replace the old copy and reload, at most once per visit.
 *
 * vite.config.js puts this function in every built page, ahead of the page's own scripts. It is
 * copied as text, so it cannot use anything outside itself.
 */
export function repairAfterRelease() {
  const entryScript = async cache => {
    const response = await fetch(document.querySelector('script[type=module]').src, { cache });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  };

  const repair = async () => {
    // Reloading while the visitor is leaving the page would cancel their click.
    let leaving = false;
    addEventListener('beforeunload', () => { leaving = true; });
    // 'no-store' keeps the browser's copy, which still works offline or while the server has a fault.
    if (await entryScript('force-cache') === await entryScript('no-store')) return;
    await entryScript('reload'); // Replaces the browser's copy, for the next visit too.
    if (leaving || history.state === 'repaired') return;
    history.replaceState('repaired', '');
    location.reload();
  };
  const tryRepair = () => repair().catch(() => {}); // Without the server's copy, leave the page as it is.

  addEventListener('error', ({ target }) => { if (target.type === 'module') tryRepair(); }, true);
  addEventListener('vite:preloadError', tryRepair, { once: true }); // A file imported after the page started.
}
