// Milliseconds to build the trigram writer once in a fresh process (the tables are already imported), and the
// median of 20 more builds. REPO=<checkout> bun build-time.ts
const R = process.env.REPO!;
const { englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage } = await import(`${R}/src/core/writers/registry.ts`);
const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
const config = { ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling };
let t = performance.now(); createWriterFromLanguage(config); const first = performance.now() - t;
const more: number[] = [];
for (let r = 0; r < 20; r++) { t = performance.now(); createWriterFromLanguage(config); more.push(performance.now() - t); }
console.log(JSON.stringify({ first: Number(first.toFixed(2)), median: Number(more.sort((a, b) => a - b)[10].toFixed(2)) }));
