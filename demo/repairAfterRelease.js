/**
 * Loads the new version of a page that a release broke while somebody was visiting.
 *
 * Every page names its own scripts, by a hash of what is in them. But a browser may reuse its copy of
 * the page for 10 minutes, and a release deletes the scripts of the one before it.
 *
 * So when a script does not load, ask the server for the page. Only if it is from another release,
 * reload, at most once for each release. An error inside a script does not count, because a reload
 * would lose what the visitor has typed.
 *
 * vite.config.js puts this function in every built page, ahead of the page's own scripts, with a name
 * for the release. It is copied as text, so it cannot use anything outside itself.
 */
export function repairAfterRelease(release) {
  // Reloading while the visitor is leaving the page would cancel their click.
  let leaving = false;
  addEventListener('beforeunload', () => { leaving = true; });
  addEventListener('click', ({ target }) => { if (target.closest?.('a[href]')) leaving = true; }, true);

  const repair = async () => {
    // 'no-store' keeps the browser's copy, which still works offline or while the server has a fault.
    const response = await fetch(location.pathname, { cache: 'no-store' });
    if (!response.ok || (await response.text()).includes(release)) return;
    if (leaving || history.state === release) return;
    history.replaceState(release, '');
    location.reload(); // This asks the server for the page itself.
  };
  const tryRepair = () => repair().catch(() => {}); // Without the server's copy, leave the page as it is.

  addEventListener('error', ({ target }) => { if (target.type === 'module') tryRepair(); }, true);
  addEventListener('vite:preloadError', tryRepair, { once: true }); // A file imported after the page started.
}
