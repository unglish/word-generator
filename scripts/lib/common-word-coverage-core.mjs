/** The words that the demo's common words race looks for, read from the source of its worker. */
export function loadCommonWordsFromDemoWorker(workerSource) {
  const [, list] = workerSource.match(/const commonWords = \[([\s\S]*?)\];/);
  return [...list.matchAll(/'([^']+)'/g)].map(([, word]) => word);
}
