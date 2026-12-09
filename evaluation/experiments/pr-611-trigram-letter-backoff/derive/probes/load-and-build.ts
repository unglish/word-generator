// Milliseconds from a fresh process's first import of the package (every table parsed) to a built trigram writer.
//   REPO=<checkout> bun load-and-build.ts
const R = process.env.REPO!;
const t = performance.now();
const { englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage } = await import(`${R}/src/core/writers/registry.ts`);
const loaded = performance.now() - t;
const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
createWriterFromLanguage({ ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling });
console.log(JSON.stringify({ importMs: Number(loaded.toFixed(1)), importAndBuildMs: Number((performance.now() - t).toFixed(1)) }));
