/**
 * Loads a page again that a release or a lost connection broke while somebody was visiting.
 *
 * Every page names its own scripts, by a hash of what is in them. But a browser may reuse its copy of
 * the page for 10 minutes, and a release deletes the scripts of the one before it.
 *
 * So when a script does not load, ask the server for the page. Only if it is from another release,
 * reload, at most once for each release. An error inside a script does not count, because a reload
 * would lose what the visitor has typed.
 *
 * If it is from the same release, the connection was probably lost. Chrome and Safari never import a failed file
 * again, Safari sometimes not even after a reload. So wait for the connection, fetch all the page's
 * files, and open the page again if it is no use without them.
 *
 * vite.config.js puts this function in every built page, ahead of the page's own scripts, with a name
 * for the release. It is copied as text, so it cannot use anything outside itself. That is why it is
 * given untilConnected.
 */
export function repairPage(untilConnected, release) {
  const read = async (url, cache) => {
    const response = await fetch(url, { cache });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.text();
  };

  // Reloading while the visitor is leaving the page would cancel their click. But without a connection
  // they stay here. So this error, which makes untilConnected try again, stops after ten seconds.
  const address = location.pathname + location.search;
  const mark = `repair:${address}`;
  let left = 0;
  let loaded = false;
  let failed = false;
  addEventListener('beforeunload', () => { left = Date.now(); });
  addEventListener('click', ({ target }) => { if (target.closest?.('a[href]')) left = Date.now(); }, true);
  addEventListener('load', () => {
    loaded = true;
    if (window.name?.startsWith('repair:') && window.name !== mark) window.name = '';
  });
  addEventListener('pagehide', () => {
    if (loaded && !failed && window.name === mark) window.name = '';
  });
  const letGo = () => { if (Date.now() - left < 10_000) throw new TypeError('The visitor is leaving'); };

  // broken: the page is no use without the file. lost: an earlier try found no connection.
  const repair = async (broken, lost) => {
    // 'no-store' keeps the browser's copy, which still works offline or while the server has a fault.
    if ((await read(location.pathname, 'no-store')).includes(release)) {
      if (!broken) return;
      const files = document.querySelectorAll('script[src], link[rel=modulepreload]');
      await Promise.all(Array.from(files, file => read(file.src ?? file.href)));
      // The tab keeps this name. It stops a page with a lasting fault from opening itself forever.
      letGo();
      if (window.name === mark && !lost) return;
      window.name = mark;
      location.replace(address); // In Safari, reload() would download it all again.
      return;
    }
    letGo();
    if (history.state === release) return;
    history.replaceState(release, '');
    location.reload(); // This asks the server for the page itself.
  };
  const tryRepair = () => repair().catch(() => {}); // Without the server's copy, leave the page as it is.
  const waitAndRepair = () => untilConnected(lost => repair(true, lost)).catch(() => {});

  addEventListener('error', ({ target }) => {
    if (target.type === 'module') {
      failed = true;
      waitAndRepair();
    }
  }, true);
  addEventListener('vite:preloadError', tryRepair, { once: true }); // A file imported after the page started.
}
